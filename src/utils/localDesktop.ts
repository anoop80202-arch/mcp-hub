import type { Request, RequestHandler } from 'express';

// The launcher opts in for this process only. Never persist a dashboard auth bypass.
export const isLocalDesktopModeEnabled = (env = process.env): boolean =>
  env.ELIX_LOCAL_DESKTOP === 'true' &&
  env.MCPHUB_HOST === '127.0.0.1' &&
  env.HUB_MODE !== 'hosted' &&
  env.MCPHUB_REPLICA_MODE !== 'true';

export const assertLocalDesktopConfiguration = (host: string | undefined): void => {
  if (process.env.ELIX_LOCAL_DESKTOP === 'true' &&
      (!isLocalDesktopModeEnabled() || host !== '127.0.0.1')) {
    throw new Error('ELIX local desktop mode requires a loopback-only, non-hosted listener.');
  }
};

type LocalRequest = Pick<Request, 'socket' | 'headers'>;
const isLoopback = (address: string | undefined): boolean =>
  address === '127.0.0.1' || address === '::ffff:127.0.0.1';

export const isLocalDesktopTransport = (req: LocalRequest, env = process.env): boolean => {
  if (!isLocalDesktopModeEnabled(env)) return false;
  if (!isLoopback(req.socket?.localAddress) || !isLoopback(req.socket?.remoteAddress)) return false;
  const port = env.PORT || '3000';
  const backendHosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
  if (!req.headers.host || !backendHosts.has(req.headers.host.toLowerCase())) return false;
  // Do not trust a reverse proxy's claim that an external request is local.
  if (req.headers.forwarded || req.headers['x-forwarded-host'] ||
      req.headers['x-forwarded-for'] || req.headers['x-forwarded-proto']) return false;
  const origin = req.headers.origin;
  if (origin === undefined) return true;
  const origins = new Set([...backendHosts].map((host) => `http://${host}`));
  if (env.NODE_ENV === 'development') {
    origins.add('http://127.0.0.1:5173');
    origins.add('http://localhost:5173');
  }
  return origins.has(origin);
};

export const isLocalDesktopRequest = (req: LocalRequest, env = process.env): boolean =>
  isLocalDesktopTransport(req, env) && req.headers['sec-fetch-site'] !== 'cross-site';

// Reject foreign Host/Origin before any route, including MCP and OAuth routes.
// Cross-site top-level GET navigation without an Origin may still reach ordinary
// OAuth callbacks, but cannot acquire the implicit dashboard administrator.
export const localDesktopGuard: RequestHandler = (req, res, next) => {
  if (!isLocalDesktopModeEnabled() || isLocalDesktopTransport(req)) {
    next();
    return;
  }
  res.status(403).json({ success: false, message: 'ELIX MCP Hub accepts local desktop requests only' });
};

// Only this bounded, read-only, loopback status endpoint gets a separate request budget.
// Authentication and the local desktop guard still apply; POSTs never qualify.
export const isLocalTelegramStatusPoll = (req: LocalRequest & Pick<Request, 'method'|'path'>, env = process.env): boolean =>
  req.method === 'GET' && req.path === '/integrations/telegram' && isLocalDesktopRequest(req, env);
