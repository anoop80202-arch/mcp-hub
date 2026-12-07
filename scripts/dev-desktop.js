import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
// Both supported entry points share the same explicit, loopback-only environment.
const env = {
  ...process.env,
  ELIX_LOCAL_DESKTOP: 'true',
  MCPHUB_HOST: '127.0.0.1',
  PORT: '3000',
  NODE_ENV: 'development',
  MCPHUB_SETTING_PATH: path.join(root, 'data', 'mcp_settings.dev.json'),
};
if (process.argv.includes('--print-mode')) {
  console.log(JSON.stringify({ localDesktop: true, host: env.MCPHUB_HOST, backendPort: 3000, frontendPort: 5173 }));
} else {
  const packageRoot = path.join(root, 'node_modules', 'concurrently');
  const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
  const bin = typeof manifest.bin === 'string' ? manifest.bin : manifest.bin.concurrently;
  if (!bin) throw new Error('concurrently CLI missing; install locked dependencies first.');
  console.log('[ELIX] Local desktop mode. Open http://127.0.0.1:5173/ after backend startup.');
  const child = spawn(process.execPath, [
    path.resolve(packageRoot, bin), '--kill-others', '--names', 'backend,frontend',
    'node scripts/dev-backend.js',
    'node node_modules/vite/bin/vite.js frontend --host 127.0.0.1 --port 5173 --strictPort',
  ], { cwd: root, env, stdio: 'inherit' });
  child.once('error', (err) => {
    console.error('[ELIX] Launcher failed:', err.message);
    process.exitCode = 1;
  });
  child.once('exit', (code, signal) => {
    process.exitCode = code ?? (signal === 'SIGINT' ? 130 : 1);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => { if (!child.killed) child.kill(signal); });
  }
}
