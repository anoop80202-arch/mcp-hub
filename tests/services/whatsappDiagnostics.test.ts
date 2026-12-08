import {bridgeStartupDiagnostic,bridgeExitDiagnostic} from '../../src/services/whatsappDiagnostics.js';

describe('WhatsApp startup diagnostics',()=>{
  test('recognizes colored upstream startup errors without disclosing details',()=>{
    expect(bridgeStartupDiagnostic('\x1b[31m12:00:01.123 [Client ERROR] Failed to connect: lookup private.example: no such host\x1b[0m')).toBe('WhatsApp connection failed DNS resolution.');
    expect(bridgeStartupDiagnostic('12:00:01 [Client ERROR] Failed to connect to database: database is locked')).toBe('Local session database is locked by another process.');
  });
  test('does not expose QR codes or private message logs',()=>{
    expect(bridgeStartupDiagnostic('ELIX_QR:60000:private')).toBeUndefined();
    expect(bridgeStartupDiagnostic('12:00:00 [Client INFO] Message content: private text')).toBeUndefined();
    expect(bridgeStartupDiagnostic('unknown secret output')).toBeUndefined();
  });
  test('interprets Windows DLL load errors and ordinary exits',()=>{
    expect(bridgeExitDiagnostic(0xc0000135,null)).toContain('required Windows runtime DLL');
    expect(bridgeExitDiagnostic(-1073741515,null)).toContain('C0000135');
    expect(bridgeExitDiagnostic(0,null)).toBe('Bridge exited (code 0).');
  });
});

test('structured portable checkpoints are recognized without arbitrary payloads',()=>{
  expect(bridgeStartupDiagnostic('ELIX_STAGE:databases-ready')).toBe('Local databases initialized.');
  expect(bridgeStartupDiagnostic('ELIX_FAILURE:client-outdated')).toContain('outdated');
  expect(bridgeStartupDiagnostic('ELIX_STAGE:private token')).toBeUndefined();
});
