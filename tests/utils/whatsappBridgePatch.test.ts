import { patchWhatsAppBridge } from '../../src/services/whatsappBridgePatch.js';
const fixture=[
  '"github.com/mdp/qrterminal"',
  '"net/http"',
  'func startRESTServer(client *whatsmeow.Client, messageStore *MessageStore, port int) {',
  `// Run server in a goroutine so it doesn't block
	go func() {
		if err := http.ListenAndServe(serverAddr, nil); err != nil {
			fmt.Printf("REST API server error: %v\\n", err)
		}
	}()`,
  'startRESTServer(client, messageStore, 8080)',
  'serverAddr := fmt.Sprintf(":%d", port)',
  'qrterminal.GenerateHalfBlock(evt.Code, qrterminal.L, os.Stdout)',
  'case *events.LoggedOut:',
  'fmt.Println("REST server is running. Press Ctrl+C to disconnect and exit.")',
].join('\n');
test('bridge is restricted to localhost and emits machine-readable QR',()=>{
  const patched=patchWhatsAppBridge(fixture);
  expect(patched).toContain('127.0.0.1:%d');
  expect(patched).toContain('ELIX_QR:');
  expect(patched).toContain('ELIX_UNLINKED');
  expect(patched).toContain('ELIX_PAIRED');
  expect(patched).toContain('net.Listen');
  expect(patched).toContain('Sec-Fetch-Site');
  expect(patched).not.toContain('qrterminal.GenerateHalfBlock');
});
test('unreviewed or already-patched source fails closed',()=>{
  expect(()=>patchWhatsAppBridge('different upstream')).toThrow();
  expect(()=>patchWhatsAppBridge(patchWhatsAppBridge(fixture))).toThrow();
});
