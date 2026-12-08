package main

import (
	"context"
	"encoding/base64"
	"encoding/json"
	"os"
	"fmt"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"go.mau.fi/whatsmeow"
	waProto "go.mau.fi/whatsmeow/binary/proto"
	"go.mau.fi/whatsmeow/types"
	"go.mau.fi/whatsmeow/types/events"
	"google.golang.org/protobuf/proto"
)

type elixActionRequest struct {
	Action string `json:"action"`
	JID string `json:"jid"`
	ChatJID string `json:"chat_jid"`
	SenderJID string `json:"sender_jid"`
	MessageID string `json:"message_id"`
	MessageIDs []string `json:"message_ids"`
	Message string `json:"message"`
	Reaction string `json:"reaction"`
	Name string `json:"name"`
	Description string `json:"description"`
	Participants []string `json:"participants"`
	PhotoBase64 string `json:"photo_base64"`
	InviteLink string `json:"invite_link"`
	DurationSeconds int64 `json:"duration_seconds"`
	Enabled bool `json:"enabled"`
	Phones []string `json:"phones"`
	StatusText string `json:"status_text"`
	Emoji string `json:"emoji"`
	Presence string `json:"presence"`
	Media string `json:"media"`
	SettingName string `json:"setting_name"`
	SettingValue string `json:"setting_value"`
	PhotoPath string `json:"photo_path"`
}

func writeELIXJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func registerELIXMCPHandlers(client *whatsmeow.Client, messageStore *MessageStore) {
	http.HandleFunc("/api/elix", func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			writeELIXJSON(w, http.StatusMethodNotAllowed, map[string]any{"success": false, "error": "POST required"})
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, 8<<20)
		var req elixActionRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			writeELIXJSON(w, http.StatusBadRequest, map[string]any{"success": false, "error": "Invalid request body"})
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 45*time.Second)
		defer cancel()
		result, err := executeELIXAction(ctx, client, messageStore, req)
		if err != nil {
			writeELIXJSON(w, http.StatusBadRequest, map[string]any{"success": false, "error": err.Error()})
			return
		}
		writeELIXJSON(w, http.StatusOK, map[string]any{"success": true, "data": result})
	})
}

func normalizeELIXPhone(raw string) (string, error) {
	raw = strings.TrimSpace(raw)
	raw = strings.NewReplacer("+", "", " ", "", "-", "", "(", "", ")", "", ".", "").Replace(raw)
	if len(raw) < 5 || len(raw) > 20 {
		return "", fmt.Errorf("phone number must contain 5 to 20 digits")
	}
	for _, char := range raw {
		if char < '0' || char > '9' {
			return "", fmt.Errorf("phone number may contain digits only, with optional formatting")
		}
	}
	return raw, nil
}

func parseELIXJID(raw string) (types.JID, error) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return types.EmptyJID, fmt.Errorf("JID or phone number is required")
	}
	if strings.Contains(raw, "@") {
		jid, err := types.ParseJID(raw)
		if err != nil {
			return types.EmptyJID, fmt.Errorf("invalid JID")
		}
		return jid, nil
	}
	phone, err := normalizeELIXPhone(raw)
	if err != nil {
		return types.EmptyJID, err
	}
	return types.JID{User: phone, Server: "s.whatsapp.net"}, nil
}

func parseELIXGroupJID(raw string) (types.JID, error) {
	jid, err := parseELIXJID(raw)
	if err != nil {
		return types.EmptyJID, err
	}
	if jid.Server != "g.us" {
		return types.EmptyJID, fmt.Errorf("a WhatsApp group JID ending in @g.us is required")
	}
	return jid, nil
}

func parseELIXParticipants(raw []string) ([]types.JID, error) {
	if len(raw) == 0 || len(raw) > 256 {
		return nil, fmt.Errorf("provide between 1 and 256 participants")
	}
	seen := make(map[string]bool, len(raw))
	result := make([]types.JID, 0, len(raw))
	for _, value := range raw {
		jid, err := parseELIXJID(value)
		if err != nil {
			return nil, fmt.Errorf("invalid participant: %w", err)
		}
		key := jid.String()
		if !seen[key] {
			seen[key] = true
			result = append(result, jid)
		}
	}
	return result, nil
}

func elixParticipantSummary(participant types.GroupParticipant) map[string]any {
	return map[string]any{
		"jid": participant.JID.String(),
		"phone_number": participant.PhoneNumber.String(),
		"lid": participant.LID.String(),
		"is_admin": participant.IsAdmin,
		"is_super_admin": participant.IsSuperAdmin,
		"display_name": participant.DisplayName,
		"error": participant.Error,
	}
}

func elixGroupSummary(info *types.GroupInfo) map[string]any {
	if info == nil {
		return map[string]any{"available": false}
	}
	participants := make([]map[string]any, 0, len(info.Participants))
	for _, participant := range info.Participants {
		participants = append(participants, elixParticipantSummary(participant))
	}
	count := info.ParticipantCount
	if count == 0 {
		count = len(participants)
	}
	return map[string]any{
		"jid": info.JID.String(),
		"name": info.Name,
		"description": info.Topic,
		"participant_count": count,
		"participants": participants,
		"is_locked": info.IsLocked,
		"is_announcement": info.IsAnnounce,
		"join_approval_required": info.IsJoinApprovalRequired,
		"is_parent_community": info.IsParent,
		"linked_parent_jid": info.LinkedParentJID.String(),
		"created_at": info.GroupCreated,
		"member_add_mode": string(info.MemberAddMode),
	}
}


func decodeELIXJPEG(encoded, photoPath string) ([]byte, error) {
	var photo []byte
	var err error
	if strings.TrimSpace(photoPath) != "" {
		info, statErr := os.Stat(photoPath)
		if statErr != nil { return nil, fmt.Errorf("could not read the selected profile photo: %w", statErr) }
		if !info.Mode().IsRegular() || info.Size() < 3 || info.Size() > 5<<20 {
			return nil, fmt.Errorf("profile photo must be a regular JPEG file no larger than 5 MB")
		}
		photo, err = os.ReadFile(photoPath)
	} else {
		if encoded == "" || len(encoded) > 7<<20 {
			return nil, fmt.Errorf("provide a JPEG file path or base64-encoded JPEG (maximum 5 MB)")
		}
		photo, err = base64.StdEncoding.DecodeString(encoded)
	}
	if err != nil || len(photo) < 3 || len(photo) > 5<<20 || photo[0] != 0xff || photo[1] != 0xd8 || photo[2] != 0xff {
		return nil, fmt.Errorf("photo must be a valid JPEG image no larger than 5 MB")
	}
	return photo, nil
}


func storeELIXOutgoingText(store *MessageStore, id, chatJID, sender, content string, sentAt time.Time) error {
	if store == nil {
		return fmt.Errorf("local WhatsApp message store is unavailable")
	}
	tx, err := store.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	// Preserve an existing friendly chat name while advancing its latest-message time.
	_, err = tx.Exec(`INSERT INTO chats (jid, name, last_message_time) VALUES (?, ?, ?)
		ON CONFLICT(jid) DO UPDATE SET last_message_time=excluded.last_message_time`,
		chatJID, chatJID, sentAt)
	if err != nil {
		return err
	}
	_, err = tx.Exec(`INSERT OR REPLACE INTO messages
		(id, chat_jid, sender, content, timestamp, is_from_me, media_type, filename, url, media_key, file_sha256, file_enc_sha256, file_length)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		id, chatJID, sender, content, sentAt, true, "", "", "", nil, nil, nil, 0)
	if err != nil {
		return err
	}
	return tx.Commit()
}

func validELIXPrivacySetting(name types.PrivacySettingType, value types.PrivacySetting) bool {
	switch name {
	case types.PrivacySettingTypeGroupAdd, types.PrivacySettingTypeLastSeen,
		types.PrivacySettingTypeStatus, types.PrivacySettingTypeProfile:
		return value == types.PrivacySettingAll || value == types.PrivacySettingContacts ||
			value == types.PrivacySettingContactBlacklist || value == types.PrivacySettingNone
	case types.PrivacySettingTypeReadReceipts:
		return value == types.PrivacySettingAll || value == types.PrivacySettingNone
	case types.PrivacySettingTypeOnline:
		return value == types.PrivacySettingAll || value == types.PrivacySettingMatchLastSeen
	case types.PrivacySettingTypeCallAdd:
		return value == types.PrivacySettingAll || value == types.PrivacySettingKnown
	default:
		return false
	}
}

func elixPrivacySummary(settings types.PrivacySettings) map[string]any {
	return map[string]any{
		"group_add": settings.GroupAdd,
		"last_seen": settings.LastSeen,
		"status": settings.Status,
		"profile_photo": settings.Profile,
		"read_receipts": settings.ReadReceipts,
		"online": settings.Online,
		"call_add": settings.CallAdd,
	}
}

func executeELIXAction(ctx context.Context, client *whatsmeow.Client, messageStore *MessageStore, req elixActionRequest) (any, error) {
	if client == nil || !client.IsConnected() {
		return nil, fmt.Errorf("WhatsApp bridge is not connected")
	}
	switch req.Action {
	case "send_message":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		if strings.TrimSpace(req.Message) == "" || utf8.RuneCountInString(req.Message) > 4000 {
			return nil, fmt.Errorf("message must contain 1 to 4000 characters")
		}
		senderJID := client.Store.GetJID()
		if senderJID.IsEmpty() { return nil, fmt.Errorf("the linked WhatsApp account has no sender JID") }
		response, err := client.SendMessage(ctx, chat, &waProto.Message{Conversation: proto.String(req.Message)})
		if err != nil { return nil, err }
		if response.ID == "" { return nil, fmt.Errorf("WhatsApp accepted the send but did not return a message ID") }
		sentAt := time.Now()
		storedLocally := false
		storageWarning := ""
		if err := storeELIXOutgoingText(messageStore, string(response.ID), chat.String(), senderJID.User, req.Message, sentAt); err != nil {
			// Do not report a failed send after WhatsApp has already accepted it:
			// return the ID so the user can still act on the sent message.
			storageWarning = "Message was sent, but local history could not be updated."
		} else {
			storedLocally = true
		}
		result := map[string]any{
			"sent": true,
			"message_id": string(response.ID),
			"chat_jid": chat.String(),
			"sender_jid": senderJID.String(),
			"stored_locally": storedLocally,
		}
		if storageWarning != "" { result["storage_warning"] = storageWarning }
		return result, nil

	case "react_to_message":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		if req.MessageID == "" || req.Reaction == "" { return nil, fmt.Errorf("message_id and reaction are required") }
		sender := chat
		if req.SenderJID != "" {
			sender, err = parseELIXJID(req.SenderJID)
			if err != nil { return nil, err }
		} else if chat.Server == "g.us" {
			return nil, fmt.Errorf("sender_jid is required when reacting to a group message")
		}
		response, err := client.SendMessage(ctx, chat, client.BuildReaction(chat, sender, types.MessageID(req.MessageID), req.Reaction))
		if err != nil { return nil, err }
		return map[string]any{"sent": true, "message_id": response.ID}, nil

	case "edit_message":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		if req.MessageID == "" || strings.TrimSpace(req.Message) == "" { return nil, fmt.Errorf("message_id and replacement message are required") }
		if utf8.RuneCountInString(req.Message) > 4000 { return nil, fmt.Errorf("message exceeds 4000 characters") }
		response, err := client.SendMessage(ctx, chat, client.BuildEdit(chat, types.MessageID(req.MessageID), &waProto.Message{Conversation: proto.String(req.Message)}))
		if err != nil { return nil, err }
		return map[string]any{"edited": true, "message_id": response.ID}, nil

	case "delete_message":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		if req.MessageID == "" { return nil, fmt.Errorf("message_id is required") }
		_, err = client.RevokeMessage(ctx, chat, types.MessageID(req.MessageID))
		if err != nil { return nil, err }
		return map[string]any{"deleted_for_everyone": true, "message_id": req.MessageID}, nil

	case "mark_chat_read":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		if len(req.MessageIDs) == 0 || len(req.MessageIDs) > 100 { return nil, fmt.Errorf("provide between 1 and 100 message_ids") }
		sender := chat
		if req.SenderJID != "" {
			sender, err = parseELIXJID(req.SenderJID)
			if err != nil { return nil, err }
		} else if chat.Server == "g.us" {
			return nil, fmt.Errorf("sender_jid is required when marking group messages read")
		}
		ids := make([]types.MessageID, 0, len(req.MessageIDs))
		for _, id := range req.MessageIDs {
			if strings.TrimSpace(id) == "" { return nil, fmt.Errorf("message_ids cannot contain empty values") }
			ids = append(ids, types.MessageID(id))
		}
		if err := client.MarkRead(ctx, ids, time.Now(), chat, sender); err != nil { return nil, err }
		return map[string]any{"marked_read": len(ids)}, nil

	case "set_disappearing_timer":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		allowed := map[int64]bool{0: true, 86400: true, 604800: true, 7776000: true}
		if !allowed[req.DurationSeconds] { return nil, fmt.Errorf("duration_seconds must be 0, 86400, 604800 or 7776000") }
		if err := client.SetDisappearingTimer(ctx, chat, time.Duration(req.DurationSeconds)*time.Second, time.Now()); err != nil { return nil, err }
		return map[string]any{"updated": true, "duration_seconds": req.DurationSeconds}, nil

	case "get_contact_info":
		jid, err := parseELIXJID(req.JID)
		if err != nil { return nil, err }
		infos, err := client.GetUserInfo(ctx, []types.JID{jid})
		if err != nil { return nil, err }
		info, ok := infos[jid]
		if !ok { return nil, fmt.Errorf("WhatsApp returned no information for this contact") }
		devices := make([]string, 0, len(info.Devices))
		for _, device := range info.Devices { devices = append(devices, device.String()) }
		return map[string]any{"jid": jid.String(), "status": info.Status, "picture_id": info.PictureID, "devices": devices, "lid": info.LID.String()}, nil

	case "check_numbers_on_whatsapp":
		if len(req.Phones) == 0 || len(req.Phones) > 100 { return nil, fmt.Errorf("provide between 1 and 100 phone numbers") }
		phones := make([]string, 0, len(req.Phones))
		for _, raw := range req.Phones {
			phone, err := normalizeELIXPhone(raw)
			if err != nil { return nil, err }
			phones = append(phones, phone)
		}
		results, err := client.IsOnWhatsApp(ctx, phones)
		if err != nil { return nil, err }
		output := make([]map[string]any, 0, len(results))
		for _, item := range results {
			output = append(output, map[string]any{"query": item.Query, "is_on_whatsapp": item.IsIn, "jid": item.JID.String(), "phone_number": item.PhoneNumber.String()})
		}
		return output, nil

	case "get_profile_picture":
		jid, err := parseELIXJID(req.JID)
		if err != nil { return nil, err }
		info, err := client.GetProfilePictureInfo(ctx, jid, nil)
		if err != nil { return nil, err }
		if info == nil { return map[string]any{"available": false}, nil }
		return map[string]any{"available": true, "url": info.URL, "id": info.ID, "type": info.Type}, nil


	case "get_my_profile":
		jid := client.Store.GetJID()
		if jid.IsEmpty() { return nil, fmt.Errorf("the WhatsApp account is not paired") }
		infos, err := client.GetUserInfo(ctx, []types.JID{jid})
		if err != nil { return nil, err }
		info, ok := infos[jid]
		if !ok { return nil, fmt.Errorf("WhatsApp returned no profile information for the linked account") }
		pictureURL := ""
		if picture, pictureErr := client.GetProfilePictureInfo(ctx, jid, nil); pictureErr == nil && picture != nil {
			pictureURL = picture.URL
		}
		return map[string]any{
			"jid": jid.String(), "push_name": client.Store.PushName,
			"about": info.Status, "profile_picture_id": info.PictureID,
			"profile_picture_url": pictureURL,
		}, nil

	case "set_my_profile_picture":
		photo, err := decodeELIXJPEG(req.PhotoBase64, req.PhotoPath)
		if err != nil { return nil, err }
		// An empty target omits the IQ target attribute and updates the account's own DP.
		id, err := client.SetGroupPhoto(ctx, types.EmptyJID, photo)
		if err != nil { return nil, err }
		return map[string]any{"updated": true, "profile_picture_id": id}, nil

	case "remove_my_profile_picture":
		_, err := client.SetGroupPhoto(ctx, types.EmptyJID, nil)
		if err != nil { return nil, err }
		return map[string]any{"removed": true}, nil

	case "update_my_about":
		if utf8.RuneCountInString(req.StatusText) > 139 { return nil, fmt.Errorf("About text cannot exceed 139 characters") }
		status := req.StatusText
		input := types.SetStatusInput{Text: &status}
		if req.Emoji != "" {
			if utf8.RuneCountInString(req.Emoji) > 8 { return nil, fmt.Errorf("emoji value is too long") }
			input.Emoji = &types.SetStatusEmoji{Content: req.Emoji}
		}
		if err := client.SetStatusMessage(ctx, input); err != nil { return nil, err }
		return map[string]any{"updated": true, "about": status, "emoji": req.Emoji}, nil

	case "post_text_status":
		message := strings.TrimSpace(req.Message)
		if message == "" || utf8.RuneCountInString(message) > 700 { return nil, fmt.Errorf("text status must contain 1 to 700 characters") }
		response, err := client.SendMessage(ctx, types.StatusBroadcastJID, &waProto.Message{Conversation: proto.String(message)})
		if err != nil { return nil, err }
		return map[string]any{"posted": true, "message_id": response.ID}, nil

	case "set_presence":
		var state types.Presence
		switch strings.ToLower(strings.TrimSpace(req.Presence)) {
		case "online", "available":
			state = types.PresenceAvailable
		case "offline", "unavailable":
			state = types.PresenceUnavailable
		default:
			return nil, fmt.Errorf("presence must be online or offline")
		}
		if err := client.SendPresence(ctx, state); err != nil { return nil, err }
		return map[string]any{"updated": true, "presence": state}, nil

	case "send_typing_indicator":
		chat, err := parseELIXJID(req.ChatJID)
		if err != nil { return nil, err }
		state := types.ChatPresencePaused
		if req.Enabled { state = types.ChatPresenceComposing }
		media := types.ChatPresenceMediaText
		switch strings.ToLower(strings.TrimSpace(req.Media)) {
		case "", "text":
		case "audio":
			media = types.ChatPresenceMediaAudio
		default:
			return nil, fmt.Errorf("media must be text or audio")
		}
		if err := client.SendChatPresence(ctx, chat, state, media); err != nil { return nil, err }
		return map[string]any{"updated": true, "typing": req.Enabled, "chat_jid": chat.String()}, nil

	case "block_contact", "unblock_contact":
		jid, err := parseELIXJID(req.JID)
		if err != nil { return nil, err }
		if jid.Server == types.GroupServer || jid.Server == types.BroadcastServer { return nil, fmt.Errorf("a direct WhatsApp contact is required") }
		action := events.BlocklistChangeActionBlock
		if req.Action == "unblock_contact" { action = events.BlocklistChangeActionUnblock }
		_, err = client.UpdateBlocklist(ctx, jid, action, "")
		if err != nil { return nil, err }
		return map[string]any{"updated": true, "jid": jid.String(), "blocked": action == events.BlocklistChangeActionBlock}, nil

	case "list_blocked_contacts":
		blocklist, err := client.GetBlocklist(ctx, "")
		if err != nil { return nil, err }
		output := make([]map[string]any, 0)
		if blocklist != nil {
			for _, item := range blocklist.Items {
				if item.Active {
					jid := item.PN
					if jid.IsEmpty() { jid = item.LID }
					output = append(output, map[string]any{"jid": jid.String(), "lid": item.LID.String(), "phone_number": item.PN.String(), "blocked": true})
				}
			}
		}
		return output, nil

	case "get_privacy_settings":
		return elixPrivacySummary(client.GetPrivacySettings(ctx)), nil

	case "set_privacy_setting":
		name := types.PrivacySettingType(strings.ToLower(strings.TrimSpace(req.SettingName)))
		value := types.PrivacySetting(strings.ToLower(strings.TrimSpace(req.SettingValue)))
		if !validELIXPrivacySetting(name, value) {
			return nil, fmt.Errorf("unsupported privacy setting or value; supported names: groupadd, last, status, profile, readreceipts, online, calladd")
		}
		settings, err := client.SetPrivacySetting(ctx, name, value)
		if err != nil { return nil, err }
		return map[string]any{"updated": true, "setting": name, "value": value, "settings": elixPrivacySummary(settings)}, nil

	case "get_group_info":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		info, err := client.GetGroupInfo(ctx, jid)
		if err != nil { return nil, err }
		return elixGroupSummary(info), nil

	case "list_groups":
		groups, err := client.GetJoinedGroups(ctx)
		if err != nil { return nil, err }
		output := make([]map[string]any, 0, len(groups))
		for _, group := range groups { output = append(output, elixGroupSummary(group)) }
		return output, nil

	case "create_group":
		if strings.TrimSpace(req.Name) == "" || utf8.RuneCountInString(req.Name) > 25 { return nil, fmt.Errorf("group name must contain 1 to 25 characters") }
		participants, err := parseELIXParticipants(req.Participants)
		if err != nil { return nil, err }
		info, err := client.CreateGroup(ctx, whatsmeow.ReqCreateGroup{Name: req.Name, Participants: participants})
		if err != nil { return nil, err }
		return elixGroupSummary(info), nil

	case "update_group_name":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		if strings.TrimSpace(req.Name) == "" || utf8.RuneCountInString(req.Name) > 25 { return nil, fmt.Errorf("group name must contain 1 to 25 characters") }
		if err := client.SetGroupName(ctx, jid, req.Name); err != nil { return nil, err }
		return map[string]any{"updated": true, "jid": jid.String(), "name": req.Name}, nil

	case "update_group_description":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		if utf8.RuneCountInString(req.Description) > 512 { return nil, fmt.Errorf("group description exceeds 512 characters") }
		if err := client.SetGroupDescription(ctx, jid, req.Description); err != nil { return nil, err }
		return map[string]any{"updated": true, "jid": jid.String()}, nil

	case "update_group_photo":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		photo, err := decodeELIXJPEG(req.PhotoBase64, "")
		if err != nil { return nil, err }
		id, err := client.SetGroupPhoto(ctx, jid, photo)
		if err != nil { return nil, err }
		return map[string]any{"updated": true, "picture_id": id}, nil

	case "add_group_participants", "remove_group_participants", "promote_group_admin", "demote_group_admin":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		participants, err := parseELIXParticipants(req.Participants)
		if err != nil { return nil, err }
		action := whatsmeow.ParticipantChangeAdd
		switch req.Action {
		case "remove_group_participants": action = whatsmeow.ParticipantChangeRemove
		case "promote_group_admin": action = whatsmeow.ParticipantChangePromote
		case "demote_group_admin": action = whatsmeow.ParticipantChangeDemote
		}
		updated, err := client.UpdateGroupParticipants(ctx, jid, participants, action)
		if err != nil { return nil, err }
		output := make([]map[string]any, 0, len(updated))
		for _, participant := range updated { output = append(output, elixParticipantSummary(participant)) }
		return output, nil

	case "get_group_invite_link", "revoke_group_invite_link":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		link, err := client.GetGroupInviteLink(ctx, jid, req.Action == "revoke_group_invite_link")
		if err != nil { return nil, err }
		return map[string]any{"invite_link": link, "revoked_previous_link": req.Action == "revoke_group_invite_link"}, nil

	case "join_group_via_invite":
		link := strings.TrimSpace(req.InviteLink)
		if !strings.HasPrefix(link, whatsmeow.InviteLinkPrefix) { return nil, fmt.Errorf("a valid https://chat.whatsapp.com/ invite link is required") }
		jid, err := client.JoinGroupWithLink(ctx, link)
		if err != nil { return nil, err }
		return map[string]any{"joined": true, "jid": jid.String()}, nil

	case "leave_group":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		if err := client.LeaveGroup(ctx, jid); err != nil { return nil, err }
		return map[string]any{"left": true, "jid": jid.String()}, nil

	case "set_group_announcement":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		if err := client.SetGroupAnnounce(ctx, jid, req.Enabled); err != nil { return nil, err }
		return map[string]any{"updated": true, "announcement_only": req.Enabled}, nil

	case "set_group_locked":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		if err := client.SetGroupLocked(ctx, jid, req.Enabled); err != nil { return nil, err }
		return map[string]any{"updated": true, "locked": req.Enabled}, nil

	case "set_group_join_approval":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		if err := client.SetGroupJoinApprovalMode(ctx, jid, req.Enabled); err != nil { return nil, err }
		return map[string]any{"updated": true, "join_approval_required": req.Enabled}, nil

	case "get_group_join_requests":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		requests, err := client.GetGroupRequestParticipants(ctx, jid)
		if err != nil { return nil, err }
		output := make([]map[string]any, 0, len(requests))
		for _, item := range requests {
			output = append(output, map[string]any{"jid": item.JID.String(), "requested_at": item.RequestedAt})
		}
		return output, nil

	case "approve_group_join_request", "reject_group_join_request":
		jid, err := parseELIXGroupJID(req.JID)
		if err != nil { return nil, err }
		participants, err := parseELIXParticipants(req.Participants)
		if err != nil { return nil, err }
		action := whatsmeow.ParticipantChangeApprove
		if req.Action == "reject_group_join_request" { action = whatsmeow.ParticipantChangeReject }
		updated, err := client.UpdateGroupRequestParticipants(ctx, jid, participants, action)
		if err != nil { return nil, err }
		output := make([]map[string]any, 0, len(updated))
		for _, participant := range updated { output = append(output, elixParticipantSummary(participant)) }
		return output, nil

	default:
		return nil, fmt.Errorf("unsupported WhatsApp action")
	}
}
