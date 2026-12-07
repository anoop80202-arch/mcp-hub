// Only applied to the reviewed upstream commit. Never expose the unauthenticated
// upstream WhatsApp bridge REST API to the LAN, or write QR codes to application logs.
export const WHATSAPP_REVISION = '7d6a06dcdce1f01dfb24f60e1030d5efba9f3b88';
export const WHATSAPP_REPOSITORY = 'https://github.com/lharries/whatsapp-mcp.git';

export function patchWhatsAppBridge(source: string): string {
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
