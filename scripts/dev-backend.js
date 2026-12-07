import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const DEFAULT_DEV_SETTINGS_PATH = path.join(projectRoot, 'data', 'mcp_settings.dev.json');

function resolvePathFromProjectRoot(value) {
  return path.isAbsolute(value) ? value : path.resolve(projectRoot, value);
}

function resolveDevConfiguration(env = process.env) {
  const settingsPath = env.MCPHUB_SETTING_PATH
    ? resolvePathFromProjectRoot(env.MCPHUB_SETTING_PATH)
    : DEFAULT_DEV_SETTINGS_PATH;

  return {
    childEnvironment: {
      ...env,
      NODE_ENV: env.NODE_ENV || 'development',
      MCPHUB_SETTING_PATH: settingsPath,
    },
    settingsPath,
  };
}

function prepareDevSettingsFile(settingsPath) {
  if (fs.existsSync(settingsPath)) {
    return false;
  }

  const sourcePath = path.join(projectRoot, 'mcp_settings.json');
  fs.mkdirSync(path.dirname(settingsPath), { recursive: true });
  fs.copyFileSync(sourcePath, settingsPath);
  return true;
}

function printEnvironment() {
  console.log(
    JSON.stringify({
      environment: 'sanitized',
    }),
  );
}

function printPrepareResult(created) {
  console.log(
    JSON.stringify({
      created,
    }),
  );
}

function runStep(label, args, env) {
  console.log('[dev] ' + label);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: projectRoot, env, windowsHide: true, stdio: 'inherit',
    });
    const interrupt = () => child.kill();
    process.once('SIGINT', interrupt);
    process.once('SIGTERM', interrupt);
    const cleanup = () => {
      process.removeListener('SIGINT', interrupt);
      process.removeListener('SIGTERM', interrupt);
    };
    child.once('error', (error) => { cleanup(); reject(error); });
    child.once('exit', (code, signal) => {
      cleanup();
      if (code === 0) resolve();
      else reject(new Error(label + ' exited: ' + (code ?? signal)));
    });
  });
}

async function startBackend(extraArgs) {
  const configuration = resolveDevConfiguration();
  prepareDevSettingsFile(configuration.settingsPath);

  console.log('[dev] Starting backend dev server');
  console.log('[dev] Using isolated development settings');

  if (configuration.childEnvironment.ELIX_LOCAL_DESKTOP === 'true') {
    // Compile with TypeScript's actual decorator metadata and use the production
    // entry point. Avoid tsx watch's nested process/TTY behavior in a hidden
    // Windows supervisor. Backend changes are restarted by the updater.
    try {
      await runStep('Compiling ELIX backend', [
        path.join(projectRoot, 'node_modules', 'typescript', 'bin', 'tsc'),
        '--project', path.join(projectRoot, 'tsconfig.json'),
      ], configuration.childEnvironment);
      await runStep('Building MCP client', [
        path.join(projectRoot, 'scripts', 'build-mcp-client.js'),
      ], configuration.childEnvironment);
      await runStep('Launching compiled backend (127.0.0.1:3000)', [
        '--trace-uncaught', '--trace-warnings',
        path.join(projectRoot, 'dist', 'index.js'), ...extraArgs,
      ], configuration.childEnvironment);
    } catch (error) {
      console.error('[dev] ELIX backend failed:', error.message);
      process.exitCode = 1;
    }
    return;
  }

  const isWindows = process.platform === 'win32';
  const executable = isWindows ? process.execPath : 'pnpm';
  const args = isWindows
    ? [path.join(projectRoot, 'node_modules', 'tsx', 'dist', 'cli.mjs'), 'watch', 'src/index.ts', ...extraArgs]
    : ['exec', 'tsx', 'watch', 'src/index.ts', ...extraArgs];
  const child = spawn(executable, args, {
    cwd: projectRoot,
    env: configuration.childEnvironment,
    stdio: 'inherit',
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      child.kill(signal);
    });
  }

  child.once('error', (error) => {
    console.error('[dev] Backend spawn failed:', error.message);
    process.exitCode = 1;
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      const signalExitCodes = {
        SIGINT: 130,
        SIGTERM: 143,
      };
      process.exit(signalExitCodes[signal] ?? 1);
      return;
    }

    process.exit(code ?? 0);
  });
}

const args = process.argv.slice(2);
const printEnv = args.includes('--print-env');
const prepareOnly = args.includes('--prepare-only');
const backendArgs = args.filter((arg) => arg !== '--print-env' && arg !== '--prepare-only');
const configuration = resolveDevConfiguration();

if (printEnv) {
  printEnvironment();
} else if (prepareOnly) {
  const created = prepareDevSettingsFile(configuration.settingsPath);
  printPrepareResult(created);
} else {
  void startBackend(backendArgs).catch((error) => {
    console.error('[dev] Backend startup failed:', error.message);
    process.exitCode = 1;
  });
}
