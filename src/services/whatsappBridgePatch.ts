// Only applied to the reviewed upstream commit. Never expose the unauthenticated
// upstream WhatsApp bridge REST API to the LAN, or write QR codes to application logs.
export const WHATSAPP_REVISION = '7d6a06dcdce1f01dfb24f60e1030d5efba9f3b88';
export const WHATSAPP_REPOSITORY = 'https://github.com/lharries/whatsapp-mcp.git';

export function patchWhatsAppBridgeV1(source: string): string {
  const replacements: [string,string][] = [
    ['"github.com/mdp/qrterminal"', '"rsc.io/qr"\n\t"encoding/base64"'],
    ['serverAddr := fmt.Sprintf(":%d", port)', 'serverAddr := fmt.Sprintf("127.0.0.1:%d", port)'],
    ['qrterminal.GenerateHalfBlock(evt.Code, qrterminal.L, os.Stdout)', 'if code, err := qr.Encode(evt.Code, qr.L); err == nil { fmt.Println("ELIX_QR:" + base64.StdEncoding.EncodeToString(code.PNG())) }'],
    ['case *events.LoggedOut:', 'case *events.LoggedOut:\n\t\t\tfmt.Println("ELIX_UNLINKED")'],
    ['fmt.Println("REST server is running. Press Ctrl+C to disconnect and exit.")', 'fmt.Println("ELIX_PAIRED")'],
  ];
  let output = source.replace(/\r\n/g,'\n');
  for (const [before,after] of replacements) {
    if (output.split(before).length !== 2) throw new Error('WhatsApp bridge source does not match reviewed revision');
    output=output.replace(before,after);
  }
  return output;
}

export function patchWhatsAppBridgeV2(source: string): string {
  const legacy=patchWhatsAppBridgeV1(source);
  const replacements: [string,string][]=[
    ['"net/http"', '"net/http"\n\t"net"'],
    ['func startRESTServer(client *whatsmeow.Client, messageStore *MessageStore, port int) {','func startRESTServer(client *whatsmeow.Client, messageStore *MessageStore, port int) bool {'],
    ['// Run server in a goroutine so it doesn\'t block\n\tgo func() {\n\t\tif err := http.ListenAndServe(serverAddr, nil); err != nil {\n\t\t\tfmt.Printf("REST API server error: %v\\n", err)\n\t\t}\n\t}()', `listener, err := net.Listen("tcp", serverAddr)
	if err != nil { fmt.Println("ELIX_PORT_ERROR"); return false }
	// Reject browser-originating requests and DNS rebinding. Local processes
	// remain within the trusted desktop boundary.
	guard := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if (r.Host != serverAddr && r.Host != fmt.Sprintf("localhost:%d", port)) || r.Header.Get("Origin") != "" || r.Header.Get("Sec-Fetch-Site") != "" {
			http.Error(w, "Local bridge requests only", http.StatusForbidden); return
		}
		http.DefaultServeMux.ServeHTTP(w, r)
	})
	go func() {
		if err := http.Serve(listener, guard); err != nil { fmt.Println("ELIX_PORT_ERROR") }
	}()
	return true`],
    ['startRESTServer(client, messageStore, 8080)', 'if !startRESTServer(client, messageStore, 8080) { client.Disconnect(); return }'],
  ];
  let output=legacy;
  for(const [before,after] of replacements){
    if(output.split(before).length!==2)throw new Error('WhatsApp listener source does not match reviewed revision');
    output=output.replace(before,after);
  }
  return output;
}

/** V3 forwards the actual QR channel lifetime (60 seconds initially, then 20). */
export function patchWhatsAppBridge(source: string): string {
  const previous = patchWhatsAppBridgeV2(source);
  const before = 'fmt.Println("ELIX_QR:" + base64.StdEncoding.EncodeToString(code.PNG()))';
  if (previous.split(before).length !== 2) throw new Error('WhatsApp QR source does not match reviewed revision');
  return previous.replace(before, 'fmt.Printf("ELIX_QR:%d:%s\\n", evt.Timeout.Milliseconds(), base64.StdEncoding.EncodeToString(code.PNG()))');
}

export function parseWhatsAppQR(line: string, now = Date.now()): {qr:string;qrExpiresAt:number}|undefined {
  const match = /^ELIX_QR:(\d{1,6}):(iVBORw0KGgo[A-Za-z0-9+/]*={0,2})$/.exec(line.trim());
  if (!match) return undefined;
  const ttl = Number(match[1]);
  const png = match[2];
  if (ttl < 1000 || ttl > 120000 || png.length < 60 || png.length > 150000 || png.length % 4 !== 0) return undefined;
  return {qr:png,qrExpiresAt:now+ttl};
}

/** Portable V2: safe stage markers, explicit QR errors and an offline SQLite smoke test. */
export function patchPortableWhatsAppBridge(source:string):string {
  let output=patchWhatsAppBridge(source);
  const replacements:[string,string][]=[
    ['container, err := sqlstore.New(', 'fmt.Println("ELIX_STAGE:session-db")\n\tcontainer, err := sqlstore.New('],
    ['deviceStore, err := container.GetFirstDevice()', 'fmt.Println("ELIX_STAGE:device")\n\tdeviceStore, err := container.GetFirstDevice()'],
    ['client := whatsmeow.NewClient(deviceStore, logger)', 'fmt.Println("ELIX_STAGE:client")\n\tclient := whatsmeow.NewClient(deviceStore, logger)'],
    ['messageStore, err := NewMessageStore()', 'fmt.Println("ELIX_STAGE:message-db")\n\tmessageStore, err := NewMessageStore()'],
    ['defer messageStore.Close()', 'defer messageStore.Close()\n\tfmt.Println("ELIX_STAGE:databases-ready")\n\tif len(os.Args) == 2 && os.Args[1] == "--elix-smoke" { fmt.Println("ELIX_SMOKE_OK"); return }'],
    ['qrChan, _ := client.GetQRChannel(context.Background())', 'fmt.Println("ELIX_STAGE:qr-channel")\n\t\tqrChan, qrErr := client.GetQRChannel(context.Background())\n\t\tif qrErr != nil { fmt.Println("ELIX_FAILURE:qr-channel"); return }'],
    ['// Connect to WhatsApp\n\tif client.Store.ID == nil', 'fmt.Println("ELIX_STAGE:connecting")\n\t// Connect to WhatsApp\n\tif client.Store.ID == nil'],
    ['// Print QR code for pairing with phone', 'fmt.Println("ELIX_STAGE:waiting-qr")\n\t\t// Print QR code for pairing with phone'],
    ['connected <- true\n\t\t\t\tbreak\n\t\t\t}', 'connected <- true\n\t\t\t\tbreak\n\t\t\t} else {\n\t\t\t\tswitch evt.Event {\n\t\t\t\tcase "timeout": fmt.Println("ELIX_FAILURE:qr-timeout")\n\t\t\t\tcase "err-client-outdated": fmt.Println("ELIX_FAILURE:client-outdated")\n\t\t\t\tcase "err-scanned-without-multidevice": fmt.Println("ELIX_FAILURE:multidevice")\n\t\t\t\tdefault: fmt.Println("ELIX_FAILURE:qr-event")\n\t\t\t\t}\n\t\t\t\treturn\n\t\t\t}'],
  ];
  for(const [before,after] of replacements){
    if(output.split(before).length!==2)throw Error('Portable bridge checkpoint source does not match pinned revision: '+before.slice(0,40));
    output=output.replace(before,()=>after);
  }
  return output;
}

// Pin a maintained upstream library revision; do not override or spoof its
// advertised client version. Updating this pin requires a new package release.
export const WHATSAPP_CLIENT_REVISION='f9f3b1a41006e943fb35f90a72958c2415ec9a9c';
export function patchCurrentWhatsAppBridge(source:string):string{
  let output=patchPortableWhatsAppBridge(source);
  const replacements:[string,string][]=[
    ['client.Download(downloader)','client.Download(context.Background(), downloader)'],
    ['sqlstore.New("sqlite3",','sqlstore.New(context.Background(), "sqlite3",'],
    ['container.GetFirstDevice()','container.GetFirstDevice(context.Background())'],
    ['client.GetGroupInfo(jid)','client.GetGroupInfo(context.Background(), jid)'],
    ['client.Store.Contacts.GetContact(jid)','client.Store.Contacts.GetContact(context.Background(), jid)'],
  ];
  for(const [before,after] of replacements){
    if(output.split(before).length!==2)throw Error('Unexpected source during Whatsmeow API migration: '+before);
    output=output.replace(before,()=>after);
  }
  const start = 'if !startRESTServer(client, messageStore, 8080) { client.Disconnect(); return }';
  if (output.split(start).length !== 2) throw new Error('WhatsApp bridge startup marker missing for ELIX MCP handlers');
  output = output.replace(start, 'registerELIXMCPHandlers(client, messageStore)\n\t' + start);
  return output;
}
