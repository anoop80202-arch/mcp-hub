from typing import Any, Dict, List, Optional
from mcp.server.fastmcp import FastMCP
from whatsapp import (
    search_contacts as whatsapp_search_contacts,
    list_messages as whatsapp_list_messages,
    list_chats as whatsapp_list_chats,
    get_chat as whatsapp_get_chat,
    get_direct_chat_by_contact as whatsapp_get_direct_chat_by_contact,
    get_contact_chats as whatsapp_get_contact_chats,
    get_last_interaction as whatsapp_get_last_interaction,
    get_message_context as whatsapp_get_message_context,
    send_message as whatsapp_send_message,
    send_file as whatsapp_send_file,
    send_audio_message as whatsapp_send_audio_message,
    download_media as whatsapp_download_media,
)
from elix_whatsapp import call as bridge_call

mcp = FastMCP("whatsapp")

EXPECTED_TOOL_NAMES = (
    "search_contacts", "list_chats", "get_chat", "get_direct_chat_by_contact",
    "get_contact_chats", "get_last_interaction", "list_messages", "get_message_context",
    "send_message", "send_media", "send_audio_message", "download_media",
    "react_to_message", "edit_message", "delete_message", "mark_chat_read",
    "set_disappearing_timer", "get_contact_info", "check_numbers_on_whatsapp",
    "get_profile_picture", "get_group_info", "list_groups", "create_group",
    "update_group_name", "update_group_description", "update_group_photo",
    "add_group_participants", "remove_group_participants", "promote_group_admin",
    "demote_group_admin", "get_group_invite_link", "revoke_group_invite_link",
    "join_group_via_invite", "leave_group", "set_group_announcement", "set_group_locked",
    "set_group_join_approval", "get_group_join_requests", "approve_group_join_request",
    "reject_group_join_request",
    "get_my_profile", "set_my_profile_picture", "remove_my_profile_picture",
    "update_my_about", "post_text_status", "set_presence", "send_typing_indicator",
    "block_contact", "unblock_contact", "list_blocked_contacts",
    "get_privacy_settings", "set_privacy_setting",
)


def verify_tool_registration() -> int:
    manager = getattr(mcp, "_tool_manager", None)
    registered = getattr(manager, "_tools", None)
    if not isinstance(registered, dict):
        raise RuntimeError("FastMCP tool registry is unavailable for verification")
    actual = set(registered)
    expected = set(EXPECTED_TOOL_NAMES)
    if actual != expected or len(registered) != 52:
        raise RuntimeError(
            f"WhatsApp tool registration mismatch: {len(registered)} registered; "
            f"missing={sorted(expected - actual)}; unexpected={sorted(actual - expected)}"
        )
    for name, tool in registered.items():
        schema = getattr(tool, "parameters", None)
        if schema is not None and (not isinstance(schema, dict) or schema.get("type") != "object"):
            raise RuntimeError(f"Invalid input schema for {name}")
    return len(registered)


@mcp.tool()
def search_contacts(query: str) -> List[Dict[str, Any]]:
    """Search WhatsApp contacts by display name or phone number."""
    return whatsapp_search_contacts(query)


@mcp.tool()
def list_chats(query: Optional[str] = None, limit: int = 20, page: int = 0,
               include_last_message: bool = True, sort_by: str = "last_active") -> List[Dict[str, Any]]:
    """List WhatsApp chats with optional search, pagination and sorting."""
    return whatsapp_list_chats(query=query, limit=limit, page=page,
        include_last_message=include_last_message, sort_by=sort_by)


@mcp.tool()
def get_chat(chat_jid: str, include_last_message: bool = True) -> Dict[str, Any]:
    """Get chat metadata by its WhatsApp JID."""
    return whatsapp_get_chat(chat_jid, include_last_message)


@mcp.tool()
def get_direct_chat_by_contact(sender_phone_number: str) -> Dict[str, Any]:
    """Find a direct chat by the contact phone number."""
    return whatsapp_get_direct_chat_by_contact(sender_phone_number)


@mcp.tool()
def get_contact_chats(jid: str, limit: int = 20, page: int = 0) -> List[Dict[str, Any]]:
    """List chats involving a contact JID."""
    return whatsapp_get_contact_chats(jid, limit, page)


@mcp.tool()
def get_last_interaction(jid: str) -> str:
    """Get the most recent stored message involving a contact JID."""
    return whatsapp_get_last_interaction(jid)


@mcp.tool()
def list_messages(after: Optional[str] = None, before: Optional[str] = None,
                  sender_phone_number: Optional[str] = None, chat_jid: Optional[str] = None,
                  query: Optional[str] = None, limit: int = 20, page: int = 0,
                  include_context: bool = True, context_before: int = 1,
                  context_after: int = 1) -> List[Dict[str, Any]]:
    """Search stored WhatsApp messages with date filters and surrounding context."""
    return whatsapp_list_messages(after=after, before=before, sender_phone_number=sender_phone_number,
        chat_jid=chat_jid, query=query, limit=limit, page=page, include_context=include_context,
        context_before=context_before, context_after=context_after)


@mcp.tool()
def get_message_context(message_id: str, before: int = 5, after: int = 5) -> Dict[str, Any]:
    """Get messages surrounding a specific message ID."""
    return whatsapp_get_message_context(message_id, before, after)


@mcp.tool()
def send_message(recipient: str, message: str) -> Dict[str, Any]:
    """Send text to a contact or group; message text may include Unicode emoji. Returns message_id, chat_jid and sender_jid for follow-up reactions. Call only after user approval."""
    result = bridge_call("send_message", chat_jid=recipient, message=message)
    if not isinstance(result, dict) or not result.get("message_id"):
        raise RuntimeError("WhatsApp sent the message but did not return a usable message ID")
    response = {
        "success": True,
        "message": f"Message sent to {result['chat_jid']}",
        "message_id": result["message_id"],
        "chat_jid": result["chat_jid"],
        "sender_jid": result["sender_jid"],
        "stored_locally": bool(result.get("stored_locally", False)),
    }
    if result.get("storage_warning"):
        response["storage_warning"] = result["storage_warning"]
    return response


@mcp.tool()
def send_media(recipient: str, media_path: str) -> Dict[str, Any]:
    """Send an image, video, audio file or document. Call only after user approval."""
    success, status = whatsapp_send_file(recipient, media_path)
    return {"success": success, "message": status}


@mcp.tool()
def send_audio_message(recipient: str, media_path: str) -> Dict[str, Any]:
    """Send an audio file as a WhatsApp voice message. Call only after user approval."""
    success, status = whatsapp_send_audio_message(recipient, media_path)
    return {"success": success, "message": status}


@mcp.tool()
def download_media(message_id: str, chat_jid: str) -> Dict[str, Any]:
    """Download media attached to a message from the linked WhatsApp account."""
    file_path = whatsapp_download_media(message_id, chat_jid)
    if file_path:
        return {"success": True, "message": "Media downloaded successfully", "file_path": file_path}
    return {"success": False, "message": "Failed to download media"}


@mcp.tool()
def react_to_message(chat_jid: str, message_id: str, reaction: str,
                     sender_jid: Optional[str] = None) -> Dict[str, Any]:
    """React with Unicode emoji such as 👍, ❤️, 😂 or 🙏. For a message sent by this account, pass sender_jid returned by send_message; for group messages provide sender_jid. Call only after user approval."""
    return bridge_call("react_to_message", chat_jid=chat_jid, message_id=message_id,
        reaction=reaction, sender_jid=sender_jid or "")


@mcp.tool()
def edit_message(chat_jid: str, message_id: str, message: str) -> Dict[str, Any]:
    """Edit a message previously sent by this account. Call only after user approval."""
    return bridge_call("edit_message", chat_jid=chat_jid, message_id=message_id, message=message)


@mcp.tool()
def delete_message(chat_jid: str, message_id: str) -> Dict[str, Any]:
    """Revoke a message sent by this account for everyone. Call only after user approval."""
    return bridge_call("delete_message", chat_jid=chat_jid, message_id=message_id)


@mcp.tool()
def mark_chat_read(chat_jid: str, message_ids: List[str],
                   sender_jid: Optional[str] = None) -> Dict[str, Any]:
    """Mark up to 100 messages as read. For group messages provide the sender_jid."""
    return bridge_call("mark_chat_read", chat_jid=chat_jid, message_ids=message_ids,
        sender_jid=sender_jid or "")


@mcp.tool()
def set_disappearing_timer(chat_jid: str, duration_seconds: int) -> Dict[str, Any]:
    """Set disappearing messages to off, 24 hours, 7 days or 90 days. Call only after user approval."""
    return bridge_call("set_disappearing_timer", chat_jid=chat_jid, duration_seconds=duration_seconds)


@mcp.tool()
def get_contact_info(jid: str) -> Dict[str, Any]:
    """Get WhatsApp profile status, photo ID, linked devices and LID for a contact."""
    return bridge_call("get_contact_info", jid=jid)


@mcp.tool()
def check_numbers_on_whatsapp(phones: List[str]) -> List[Dict[str, Any]]:
    """Check which supplied phone numbers are registered on WhatsApp."""
    return bridge_call("check_numbers_on_whatsapp", phones=phones)


@mcp.tool()
def get_profile_picture(jid: str) -> Dict[str, Any]:
    """Get the profile picture URL and metadata for a contact or group."""
    return bridge_call("get_profile_picture", jid=jid)


@mcp.tool()
def get_group_info(jid: str) -> Dict[str, Any]:
    """Get group name, description, participants, admins and settings."""
    return bridge_call("get_group_info", jid=jid)


@mcp.tool()
def list_groups() -> List[Dict[str, Any]]:
    """List WhatsApp groups joined by the linked account."""
    return bridge_call("list_groups")


@mcp.tool()
def create_group(name: str, participants: List[str]) -> Dict[str, Any]:
    """Create a WhatsApp group with the supplied name and participants. Call only after user approval."""
    return bridge_call("create_group", name=name, participants=participants)


@mcp.tool()
def update_group_name(jid: str, name: str) -> Dict[str, Any]:
    """Change a WhatsApp group name. Call only after user approval."""
    return bridge_call("update_group_name", jid=jid, name=name)


@mcp.tool()
def update_group_description(jid: str, description: str) -> Dict[str, Any]:
    """Change or clear a WhatsApp group description. Call only after user approval."""
    return bridge_call("update_group_description", jid=jid, description=description)


@mcp.tool()
def update_group_photo(jid: str, photo_base64: str) -> Dict[str, Any]:
    """Set a group photo using base64-encoded JPEG bytes, maximum 5 MB. Call only after user approval."""
    return bridge_call("update_group_photo", jid=jid, photo_base64=photo_base64)


@mcp.tool()
def add_group_participants(jid: str, participants: List[str]) -> List[Dict[str, Any]]:
    """Add participants to a WhatsApp group. Call only after user approval."""
    return bridge_call("add_group_participants", jid=jid, participants=participants)


@mcp.tool()
def remove_group_participants(jid: str, participants: List[str]) -> List[Dict[str, Any]]:
    """Remove participants from a WhatsApp group. Call only after user approval."""
    return bridge_call("remove_group_participants", jid=jid, participants=participants)


@mcp.tool()
def promote_group_admin(jid: str, participants: List[str]) -> List[Dict[str, Any]]:
    """Promote group participants to admin. Call only after user approval."""
    return bridge_call("promote_group_admin", jid=jid, participants=participants)


@mcp.tool()
def demote_group_admin(jid: str, participants: List[str]) -> List[Dict[str, Any]]:
    """Demote group admins to regular participants. Call only after user approval."""
    return bridge_call("demote_group_admin", jid=jid, participants=participants)


@mcp.tool()
def get_group_invite_link(jid: str) -> Dict[str, Any]:
    """Retrieve the current WhatsApp group invite link."""
    return bridge_call("get_group_invite_link", jid=jid)


@mcp.tool()
def revoke_group_invite_link(jid: str) -> Dict[str, Any]:
    """Revoke the current group invite link and create a replacement. Call only after user approval."""
    return bridge_call("revoke_group_invite_link", jid=jid)


@mcp.tool()
def join_group_via_invite(invite_link: str) -> Dict[str, Any]:
    """Join a WhatsApp group using an invite link. Call only after user approval."""
    return bridge_call("join_group_via_invite", invite_link=invite_link)


@mcp.tool()
def leave_group(jid: str) -> Dict[str, Any]:
    """Leave a WhatsApp group. Call only after user approval."""
    return bridge_call("leave_group", jid=jid)


@mcp.tool()
def set_group_announcement(jid: str, enabled: bool) -> Dict[str, Any]:
    """Enable or disable admin-only group messaging. Call only after user approval."""
    return bridge_call("set_group_announcement", jid=jid, enabled=enabled)


@mcp.tool()
def set_group_locked(jid: str, enabled: bool) -> Dict[str, Any]:
    """Restrict or allow group information changes to admins. Call only after user approval."""
    return bridge_call("set_group_locked", jid=jid, enabled=enabled)


@mcp.tool()
def set_group_join_approval(jid: str, enabled: bool) -> Dict[str, Any]:
    """Require or stop requiring admin approval for new group join requests. Call only after user approval."""
    return bridge_call("set_group_join_approval", jid=jid, enabled=enabled)


@mcp.tool()
def get_group_join_requests(jid: str) -> List[Dict[str, Any]]:
    """List pending requests to join a WhatsApp group."""
    return bridge_call("get_group_join_requests", jid=jid)


@mcp.tool()
def approve_group_join_request(jid: str, participants: List[str]) -> List[Dict[str, Any]]:
    """Approve pending group join requests. Call only after user approval."""
    return bridge_call("approve_group_join_request", jid=jid, participants=participants)


@mcp.tool()
def reject_group_join_request(jid: str, participants: List[str]) -> List[Dict[str, Any]]:
    """Reject pending group join requests. Call only after user approval."""
    return bridge_call("reject_group_join_request", jid=jid, participants=participants)



@mcp.tool()
def get_my_profile() -> Dict[str, Any]:
    """Get the linked account's WhatsApp name, About text and own profile photo."""
    return bridge_call("get_my_profile")


@mcp.tool()
def set_my_profile_picture(photo_path: Optional[str] = None,
                           photo_base64: Optional[str] = None) -> Dict[str, Any]:
    """Change your WhatsApp DP using a local JPEG path or base64-encoded JPEG (maximum 5 MB)."""
    return bridge_call("set_my_profile_picture", photo_path=photo_path or "",
                       photo_base64=photo_base64 or "")


@mcp.tool()
def remove_my_profile_picture() -> Dict[str, Any]:
    """Remove your current WhatsApp profile photo. Call only after user approval."""
    return bridge_call("remove_my_profile_picture")


@mcp.tool()
def update_my_about(status_text: str, emoji: Optional[str] = None) -> Dict[str, Any]:
    """Update the About text and optional emoji on your WhatsApp profile."""
    return bridge_call("update_my_about", status_text=status_text, emoji=emoji or "")


@mcp.tool()
def post_text_status(message: str) -> Dict[str, Any]:
    """Post a text-only WhatsApp Status update visible according to account privacy settings."""
    return bridge_call("post_text_status", message=message)


@mcp.tool()
def set_presence(presence: str) -> Dict[str, Any]:
    """Set your WhatsApp presence to online or offline."""
    return bridge_call("set_presence", presence=presence)


@mcp.tool()
def send_typing_indicator(chat_jid: str, enabled: bool = True, media: str = "text") -> Dict[str, Any]:
    """Show or stop the typing indicator in a chat; media may be text or audio."""
    return bridge_call("send_typing_indicator", chat_jid=chat_jid, enabled=enabled, media=media)


@mcp.tool()
def block_contact(jid: str) -> Dict[str, Any]:
    """Block a WhatsApp contact. Call only after user approval."""
    return bridge_call("block_contact", jid=jid)


@mcp.tool()
def unblock_contact(jid: str) -> Dict[str, Any]:
    """Unblock a WhatsApp contact. Call only after user approval."""
    return bridge_call("unblock_contact", jid=jid)


@mcp.tool()
def list_blocked_contacts() -> List[Dict[str, Any]]:
    """List contacts currently blocked by the linked WhatsApp account."""
    return bridge_call("list_blocked_contacts")


@mcp.tool()
def get_privacy_settings() -> Dict[str, Any]:
    """Read the linked account's WhatsApp privacy settings."""
    return bridge_call("get_privacy_settings")


@mcp.tool()
def set_privacy_setting(setting_name: str, setting_value: str) -> Dict[str, Any]:
    """Change one WhatsApp privacy setting. Use supported setting names and values."""
    return bridge_call("set_privacy_setting", setting_name=setting_name, setting_value=setting_value)


if __name__ == "__main__":
    verify_tool_registration()
    mcp.run(transport="stdio")
