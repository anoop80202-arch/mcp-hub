import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const data = path.join(root, 'data');
const lock = path.join(data, 'elix-auto-update.lock');
const stopFile = path.join(data, 'elix-auto-update.stop');
const pendingInstall = path.join(data, 'elix-auto-update.install-pending');
const logFile = path.join(data, 'elix-auto-update.log');
const remoteRef = 'refs/elix-auto-update/remote';
const trustedRemotes = new Set([
  'https://github.com/anoop80202-arch/mcp-hub.git',
  'https://github.com/anoop80202-arch/mcp-hub',
  'https://anoop80202-arch@github.com/anoop80202-arch/mcp-hub.git',
  'https://anoop80202-arch@github.com/anoop80202-arch/mcp-hub',
]);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function classifyChanges(paths) {
  const dependencies = paths.some((p) => p === 'package.json' || p === 'pnpm-lock.yaml' ||
    p === 'pnpm-workspace.yaml' || p.startsWith('patches/') || p === '.pnpmfile.cjs');
  const restart = dependencies || paths.some((p) => !(
    p.startsWith('frontend/src/') || p.startsWith('locales/') ||
    p.startsWith('docs/') || p.startsWith('tests/') || p.startsWith('.github/') ||
    p.endsWith('.md')
  ));
  return { dependencies, restart };
}

export function isWhatsAppRuntimeReady(data) {
  return data?.runtimeMode === 'portable-windows-v1' &&
    data?.runtimePackage === 'whatsapp-runtime-v4';
}

function log(message) {
  fs.appendFileSync(logFile, `[${new Date().toISOString()}] ${message}\n`);
}

function run(command, args, timeout = 60000) {
  const result = spawnSync(command, args, {
    cwd: root, encoding: 'utf8', windowsHide: true, timeout,
    env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'Never' },
    maxBuffer: 4 * 1024 * 1024,
  });
  return { ok: result.status === 0, out: (result.stdout || '').trim(), error: (result.stderr || result.error?.message || '').trim() };
}
const git = (...args) => run('git', args);

function requireGit(...args) {
  const result = git(...args);
  if (!result.ok) throw new Error(`git ${args[0]} failed: ${result.error || 'unknown error'}`);
  return result.out;
}

function acquireLock() {
  fs.mkdirSync(data, { recursive: true });
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = fs.openSync(lock, 'wx');
      fs.writeFileSync(fd, String(process.pid));
      fs.closeSync(fd);
      return true;
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      const pid = Number(fs.readFileSync(lock, 'utf8'));
      // An empty/incomplete lock can be a concurrent launcher. Leave it alone.
      if (!Number.isInteger(pid) || pid <= 0) return false;
      try { process.kill(pid, 0); return false; } catch (error) {
        if (error.code !== 'ESRCH') return false;
      }
      fs.unlinkSync(lock);
    }
  }
  return false;
}

let child;
let stopping = false;
let lastMessage = '';
let lastStart = 0;
let lastHealthy = 0;
let retryAfter = 0;
const STARTUP_GRACE_MS = 240000;
function status(message) {
  if (message !== lastMessage) { log(message); lastMessage = message; }
}

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host: '127.0.0.1', port });
    const done = (value) => { socket.destroy(); resolve(value); };
    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.setTimeout(1000, () => done(true));
  });
}

async function startApp() {
  if (child || stopping || Date.now() < retryAfter || Date.now() - lastStart < 15000) return;
  if (await portOpen(3000) || await portOpen(5173)) {
    status('Ports 3000 or 5173 are already in use. Close the previous ELIX launcher once.');
    return;
  }
  lastStart = Date.now();
  lastHealthy = 0;
  const fd = fs.openSync(logFile, 'a');
  try {
    const launched = spawn(process.execPath, [path.join(root, 'scripts', 'dev-desktop.js')], {
      cwd: root, windowsHide: true, stdio: ['ignore', fd, fd],
    });
    child = launched;
    launched.once('error', (error) => {
      log(`Application launch failed: ${error.message}`);
      if (child === launched) child = undefined;
    });
    launched.once('exit', (code, signal) => {
      log(`Application exited: ${code ?? signal}`);
      if (child === launched) child = undefined;
    });
    status('Started ELIX MCP Hub in the background.');
  } finally { fs.closeSync(fd); }
}

async function checkAppHealth() {
  if (!child) return;
  try {
    const result = await fetch('http://127.0.0.1:3000/public-config', {
      signal: AbortSignal.timeout(3000),
    });
    const body = await result.json();
    if (!result.ok || body.success !== true || body.data?.localDesktopMode !== true ||
        body.data?.skipAuth !== true) throw new Error('Local desktop policy not ready');
    // A successful public-config response alone does not prove that the new
    // integration backend is actually running. Check the managed API version.
    const integration=await fetch('http://127.0.0.1:3000/api/integrations/whatsapp',{
      signal:AbortSignal.timeout(3000),
    });
    const integrationBody=await integration.json();
    if(!integration.ok||!isWhatsAppRuntimeReady(integrationBody.data)){
      const found=integrationBody.data?.runtimePackage||'unknown';
      status('Backend version mismatch: expected whatsapp-runtime-v4, found '+found+'.');
      throw new Error('Backend version mismatch');
    }
    if (!lastHealthy) log('Backend ready: verified login-free public configuration and portable WhatsApp API.');
    lastHealthy = Date.now();
  } catch {
    const elapsed = Date.now() - (lastHealthy || lastStart);
    if (elapsed < STARTUP_GRACE_MS) {
      status('Waiting for the backend to become ready; see startup logs above.');
      return;
    }
    log('Backend readiness failed after startup grace period. Restarting managed processes.');
    await stopApp();
    retryAfter = Date.now() + 30000;
  }
}

async function stopApp() {
  const current = child;
  if (!current) return;
  if (current.exitCode !== null || current.signalCode !== null) { child = undefined; return; }
  // Only terminate the process tree launched by this supervisor, never a
  // different Node process or an unrelated program occupying one of the ports.
  const result = run('taskkill.exe', ['/PID', String(current.pid), '/T', '/F'], 15000);
  if (!result.ok && current.exitCode === null && current.signalCode === null) {
    throw new Error('Could not stop the managed application process tree.');
  }
  for (let n = 0; n < 30 && child === current; n++) await pause(100);
  if (child === current) throw new Error('Managed application did not exit.');
}

function installDependencies() {
  log('Installing updated locked dependencies.');
  const result = run('cmd.exe', ['/d', '/c', 'npx --yes pnpm@10.34.9 install --frozen-lockfile'], 300000);
  if (!result.ok) throw new Error('Locked dependency installation failed: ' + result.error);
  fs.rmSync(pendingInstall, { force: true });
  log('Dependency installation complete.');
}

async function synchronize() {
  if (!trustedRemotes.has(requireGit('remote', 'get-url', 'origin'))) {
    status('Auto-update paused: origin is not the approved ELIX repository.');
    return false;
  }
  if (requireGit('branch', '--show-current') !== 'elix-dev') {
    status('Auto-update paused: not on elix-dev.');
    return false;
  }
  if (requireGit('status', '--porcelain', '--untracked-files=normal')) {
    status('Auto-update paused: local source changes exist. Nothing overwritten.');
    return false;
  }
  const fetch = git('fetch', '--no-tags', 'origin', 'refs/heads/elix-dev:' + remoteRef);
  if (!fetch.ok) { status('GitHub unavailable or branch history changed: ' + fetch.error); return true; }
  const oldHead = requireGit('rev-parse', 'HEAD');
  const newHead = requireGit('rev-parse', remoteRef);
  if (oldHead === newHead) return true;
  if (!git('merge-base', '--is-ancestor', oldHead, newHead).ok) {
    status('Auto-update paused: history diverged. No reset or force merge performed.');
    return false;
  }
  const files = requireGit('diff', '--name-only', oldHead, newHead).split(/\r?\n/).filter(Boolean);
  const { dependencies, restart } = classifyChanges(files);
  if (restart) await stopApp();
  // A dependency marker survives a failed update or a machine restart.
  if (dependencies) fs.writeFileSync(pendingInstall, newHead);
  // Recheck clean branch immediately before the fast-forward.
  if (requireGit('branch', '--show-current') !== 'elix-dev' || requireGit('status', '--porcelain')) {
    throw new Error('Local source changed during synchronization; merge cancelled.');
  }
  requireGit('merge', '--ff-only', newHead);
  log(`Applied GitHub update ${newHead.slice(0, 7)}${restart ? ' (application restart)' : ' (hot reload)'}.`);
  if (files.includes('scripts/windows-auto-update.js')) {
    // The currently loaded supervisor must not continue with stale updater code.
    await stopApp();
    return 'reload-supervisor';
  }
  return true;
}

async function main() {
  if (process.platform !== 'win32') throw new Error('This supervisor is for Windows.');
  if (!acquireLock()) return;
  let reload = false;
  try {
    fs.rmSync(stopFile, { force: true });
    if (fs.existsSync(logFile) && fs.statSync(logFile).size > 10 * 1024 * 1024) {
      fs.rmSync(logFile + '.old', { force: true });
      fs.renameSync(logFile, logFile + '.old');
    }
    log('ELIX automatic updates enabled (local Git checkout, elix-dev only).');
    while (!stopping && !fs.existsSync(stopFile)) {
      try {
        const sync = await synchronize();
        if (sync === 'reload-supervisor') { reload = true; break; }
        if (sync && (fs.existsSync(pendingInstall) || !fs.existsSync(path.join(root, 'node_modules', 'concurrently')))) {
          await stopApp();
          installDependencies();
        }
        if (sync && !fs.existsSync(stopFile)) {
          await checkAppHealth();
          await startApp();
        }
      } catch (err) {
        status('Update/startup error: ' + err.message);
      }
      for (let n = 0; n < 10 && !stopping && !fs.existsSync(stopFile); n++) await pause(1000);
    }
  } finally {
    try { await stopApp(); } catch (error) { log(error.message); reload = false; }
    try { if (fs.readFileSync(lock, 'utf8') === String(process.pid)) fs.unlinkSync(lock); } catch {}
    log('ELIX background supervisor stopped.');
  }
  if (reload && !fs.existsSync(stopFile)) {
    spawn(process.execPath, [fileURLToPath(import.meta.url)], {
      cwd: root, windowsHide: true, detached: true, stdio: 'ignore',
    }).unref();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { stopping = true; });
  main().catch((error) => {
    try { log('Fatal supervisor error: ' + error.message); } catch {}
    process.exitCode = 1;
  });
}
