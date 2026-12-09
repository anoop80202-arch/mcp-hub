import type { Request } from 'express';
import { isLocalDesktopModeEnabled, isLocalDesktopRequest, isLocalDesktopTransport, isLocalTelegramStatusPoll } from '../../src/utils/localDesktop.js';

const env = { ELIX_LOCAL_DESKTOP: 'true', MCPHUB_HOST: '127.0.0.1', PORT: '3000', NODE_ENV: 'development' };
const request = (headers: Request['headers'] = {}, remoteAddress = '127.0.0.1', localAddress = '127.0.0.1') => ({
  socket: { remoteAddress, localAddress } as Request['socket'],
  headers: { host: '127.0.0.1:3000', ...headers },
});

describe('ELIX local desktop request policy', () => {
  it('requires explicit opt-in and loopback binding, not hosted or replica mode', () => {
    expect(isLocalDesktopModeEnabled(env)).toBe(true);
    for (const override of [
      { ELIX_LOCAL_DESKTOP: 'false' }, { MCPHUB_HOST: '0.0.0.0' },
      { MCPHUB_HOST: '' }, { HUB_MODE: 'hosted' }, { MCPHUB_REPLICA_MODE: 'true' },
    ]) expect(isLocalDesktopModeEnabled({ ...env, ...override })).toBe(false);
  });
  it('accepts loopback and the intended Vite origin in development', () => {
    expect(isLocalDesktopRequest(request(), env)).toBe(true);
    expect(isLocalDesktopRequest(request({ origin: 'http://127.0.0.1:5173' }), env)).toBe(true);
    expect(isLocalDesktopRequest(request({ origin: 'http://localhost:5173' }), env)).toBe(true);
    expect(isLocalDesktopRequest(request({ origin: 'http://127.0.0.1:5173' }), { ...env, NODE_ENV: 'production' })).toBe(false);
  });
  it('rejects DNS rebinding, foreign origins, proxy headers, and nonlocal sockets', () => {
    for (const headers of [
      { host: 'evil.example:3000' }, { origin: 'https://evil.example' },
      { origin: 'null' }, { origin: 'http://127.0.0.1:9999' },
      { 'x-forwarded-for': '10.0.0.1' }, { 'x-forwarded-host': 'evil.example' },
    ]) expect(isLocalDesktopTransport(request(headers), env)).toBe(false);
    expect(isLocalDesktopRequest(request({}, '192.168.1.10'), env)).toBe(false);
    expect(isLocalDesktopRequest(request({}, '127.0.0.1', '192.168.1.10'), env)).toBe(false);
  });
  it('allows transport for top-level OAuth navigation but never implicit admin for cross-site requests', () => {
    const crossSite = request({ 'sec-fetch-site': 'cross-site' });
    expect(isLocalDesktopTransport(crossSite, env)).toBe(true);
    expect(isLocalDesktopRequest(crossSite, env)).toBe(false);
  });
});

test('only local read-only Telegram status gets a separate bounded budget',()=>{
 const poll={...request(),method:'GET',path:'/integrations/telegram'};
 expect(isLocalTelegramStatusPoll(poll,env)).toBe(true);
 expect(isLocalTelegramStatusPoll({...poll,method:'POST'},env)).toBe(false);
 expect(isLocalTelegramStatusPoll({...poll,path:'/integrations/telegram/password'},env)).toBe(false);
 expect(isLocalTelegramStatusPoll({...poll,...request({origin:'https://evil.example'})},env)).toBe(false);
 expect(isLocalTelegramStatusPoll({...poll,...request({'sec-fetch-site':'cross-site'})},env)).toBe(false);
 expect(isLocalTelegramStatusPoll(poll,{...env,ELIX_LOCAL_DESKTOP:'false'})).toBe(false);
});
