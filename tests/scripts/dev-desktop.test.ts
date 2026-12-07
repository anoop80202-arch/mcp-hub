import { execFileSync } from 'node:child_process';
import path from 'node:path';

describe('ELIX desktop launcher', () => {
  it('uses local mode even when invoked with a conflicting inherited host', () => {
    const root = path.resolve(__dirname, '../..');
    const output = execFileSync(process.execPath, [path.join(root, 'scripts/dev-desktop.js'), '--print-mode'], {
      cwd: root,
      encoding: 'utf8',
      env: { ...process.env, MCPHUB_HOST: '0.0.0.0', ELIX_LOCAL_DESKTOP: 'false', PORT: '9000' },
    });
    expect(JSON.parse(output)).toEqual({ localDesktop: true, host: '127.0.0.1', backendPort: 3000, frontendPort: 5173 });
  });
});
