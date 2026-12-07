import { patchWhatsAppBridge } from '../../src/services/whatsappBridgePatch.js';
const fixture=[
  '"github.com/mdp/qrterminal"',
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
  expect(patched).not.toContain('qrterminal.GenerateHalfBlock');
});
test('unreviewed or already-patched source fails closed',()=>{
  expect(()=>patchWhatsAppBridge('different upstream')).toThrow();
  expect(()=>patchWhatsAppBridge(patchWhatsAppBridge(fixture))).toThrow();
});
