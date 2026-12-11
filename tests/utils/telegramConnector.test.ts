import {isManagedTelegram} from '../../frontend/src/utils/telegramConnector.js';
import {validTelegramCredentials,isTelegramServer} from '../../src/services/telegramSetup.js';
test('only the selected upstream opens managed setup',()=>{
 expect(isManagedTelegram({id:'github:https://github.com/chigwell/telegram-mcp'})).toBe(true);
 expect(isManagedTelegram({id:'x',repo:'https://github.com/CHIGWELL/telegram-mcp.git'})).toBe(true);
 expect(isManagedTelegram({id:'github:https://github.com/other/telegram-mcp'})).toBe(false);
 expect(isManagedTelegram({id:'https://evil.test/chigwell/telegram-mcp'})).toBe(false);
});
test('explicit consent and developer credentials required',()=>{
 const input={apiId:'12345',apiHash:'a'.repeat(32),write:false,consent:true};
 expect(validTelegramCredentials(input)).toBe(true);
 expect(validTelegramCredentials({...input,consent:false})).toBe(false);
 expect(validTelegramCredentials({...input,apiHash:'bad'})).toBe(false);
 expect(isTelegramServer({name:'telegram'})).toBe(true);
 expect(isTelegramServer({name:'other',repositoryUrl:'https://github.com/chigwell/telegram-mcp.git'})).toBe(true);
});

import {parseTelegramApplication,validTelegramPairConsent} from '../../src/services/telegramApplicationConfig.js';
test('normal login sends only consent and write permission',()=>{
 expect(validTelegramPairConsent({consent:true,write:false})).toBe(true);
 expect(validTelegramPairConsent({consent:true,write:true,apiId:'123',apiHash:'a'.repeat(32)})).toBe(false);
 expect(validTelegramPairConsent({consent:false,write:false})).toBe(false);
 expect(validTelegramPairConsent(null)).toBe(false);
});
test('developer application registration validates without a fabricated default',()=>{
 expect(parseTelegramApplication(undefined)).toBeUndefined();
 expect(parseTelegramApplication({apiId:'0',apiHash:'a'.repeat(32)})).toBeUndefined();
 expect(parseTelegramApplication({apiId:12345,apiHash:'a'.repeat(32)})).toEqual({apiId:'12345',apiHash:'a'.repeat(32)});
 expect(parseTelegramApplication({apiId:12345,apiHash:'invalid'})).toBeUndefined();
});

import {parseWirecatTelegramEvent,validWirecatAnswer,wirecatNodeSupported} from '../../src/services/wirecatTelegramProtocol.js';
test('automatic registration accepts only expected local prompts and fresh QR events',()=>{
 expect(parseWirecatTelegramEvent('{"event":"needs","field":"phone"}')).toEqual({kind:'prompt',field:'phone'});
 expect(parseWirecatTelegramEvent('{"event":"needs","field":"code"}')).toEqual({kind:'prompt',field:'code'});
 expect(parseWirecatTelegramEvent('{"event":"needs","field":"api_hash"}')).toEqual({kind:'unsupported'});
 expect(parseWirecatTelegramEvent('{"event":"open_url","url":"https://example.com"}')).toEqual({kind:'unsupported'});
 const expiresAt=Date.now()+60000;
 expect(parseWirecatTelegramEvent(JSON.stringify({event:'qr',qr:{text:'██\n██',expires_at:new Date(expiresAt).toISOString()}}))).toEqual({kind:'qr',text:'██\n██',expiresAt});
 expect(parseWirecatTelegramEvent(JSON.stringify({event:'qr',qr:{text:'██',expires_at:'2000-01-01T00:00:00Z'}}))).toBeUndefined();
 expect(validWirecatAnswer('phone','+919876543210')).toBe(true);
 expect(validWirecatAnswer('code','12345\n123')).toBe(false);
 expect(wirecatNodeSupported('v22.19.0')).toBe(true);
 expect(wirecatNodeSupported('v22.18.0')).toBe(false);
 expect(isManagedTelegram({id:'github:https://github.com/wirecatlabs/tg-cli'})).toBe(true);
});

import {wirecatErrorCategory} from '../../src/services/wirecatTelegramProtocol.js';
test('provider diagnostics contain only fixed categories, never login secrets',()=>{
 expect(wirecatErrorCategory(JSON.stringify({error:{code:'authentication_error',message:'private data'}}))).toBe('authentication_error');
 expect(wirecatErrorCategory(JSON.stringify({error:{code:'rate_limited',message:'private data'}}))).toBe('rate_limited');
 expect(wirecatErrorCategory(JSON.stringify({error:{code:'unexpected secret',message:'private data'}}))).toBe('provider_error');
 expect(wirecatErrorCategory('arbitrary terminal output')).toBeUndefined();
});

import {wirecatRegistrationHint,wirecatRegistrationGuidance} from '../../src/services/wirecatTelegramProtocol.js';
test('registration response diagnostics are specific but never expose raw provider data',()=>{
 const error=(message:string,code='provider_error')=>JSON.stringify({error:{code,message}});
 expect(wirecatRegistrationHint(error('my.telegram.org: (empty answer)'))).toBe('REGISTRATION_EMPTY_RESPONSE');
 expect(wirecatRegistrationHint(error('my.telegram.org: Invalid phone number +919999999999'))).toBe('REGISTRATION_PHONE_REJECTED');
 expect(wirecatRegistrationHint(error('my.telegram.org: it answered with the page "private title"'))).toBe('REGISTRATION_UNEXPECTED_PAGE');
 expect(wirecatRegistrationHint(error('my.telegram.org: Access denied'))).toBe('REGISTRATION_ACCESS_RESTRICTED');
 expect(wirecatRegistrationHint(error('my.telegram.org: Too many attempts','rate_limited'))).toBe('REGISTRATION_RATE_LIMIT');
 expect(wirecatRegistrationHint(error('my.telegram.org: private token abcdef'))).toBe('REGISTRATION_UNRECOGNIZED_RESPONSE');
 expect(wirecatRegistrationHint(error('unrelated private message'))).toBeUndefined();
 expect(wirecatRegistrationGuidance('REGISTRATION_UNRECOGNIZED_RESPONSE')).not.toContain('abcdef');
});

test('registration rejects ambiguous national numbers locally before sending to Telegram',()=>{
 expect(validWirecatAnswer('phone','+919876543210')).toBe(true);
 for(const number of ['9876543210','919876543210','+09876543210','+1234567890123456','+12345'])expect(validWirecatAnswer('phone',number)).toBe(false);
});

import {telegramApplicationEnv} from '../../src/services/telegramApplicationConfig.js';
import {wrapperSource} from '../../src/services/wirecatTelegramWrapper.js';
test('developer-provisioned QR uses only the documented local credential environment',()=>{
 expect(telegramApplicationEnv(undefined)).toEqual({});
 expect(telegramApplicationEnv({apiId:'12345',apiHash:'a'.repeat(32)})).toEqual({TG_API_ID:'12345',TG_API_HASH:'a'.repeat(32)});
 expect(wrapperSource()).not.toContain('telegram-application.json');
 const source=wrapperSource(true);
 expect(source).toContain('telegram-application.json');
 expect(source).toContain('env.TG_API_ID=id');
 expect(source).toContain('env.TG_API_HASH=app.apiHash');
 expect(source).not.toContain('a'.repeat(32));
 expect(()=>new Function(source)).not.toThrow();
});

import {checkWirecatPrompt,normalizeWirecatAnswer} from '../../src/services/wirecatTelegramProtocol.js';
test('opaque registration code is forwarded exactly apart from surrounding whitespace',()=>{
 expect(normalizeWirecatAnswer('code','  AbC-01_X  ')).toBe('AbC-01_X');
 expect(normalizeWirecatAnswer('code','\r\nAbC01\r\n')).toBe('AbC01');
 expect(normalizeWirecatAnswer('code','abc\nsecond')).toBeUndefined();
 expect(normalizeWirecatAnswer('code','   ')).toBeUndefined();
 expect(normalizeWirecatAnswer('code','abc\x00def')).toBeUndefined();
 expect(normalizeWirecatAnswer('password','  secret  ')).toBe('  secret  ');
});
test('submission is bound to the exact pending prompt and rejects stale or duplicate attempts',()=>{
 const pending={field:'code' as const,promptId:'prompt-2'};
 expect(checkWirecatPrompt(pending,'code','prompt-1','AbC-01')).toEqual({status:'stale_prompt'});
 expect(checkWirecatPrompt(pending,'phone','prompt-2','AbC-01')).toEqual({status:'stale_prompt'});
 expect(checkWirecatPrompt(pending,'code','prompt-2','  ')).toEqual({status:'invalid_answer'});
 expect(checkWirecatPrompt(pending,'code','prompt-2',' AbC-01 ')).toEqual({status:'accepted',answer:'AbC-01'});
 expect(checkWirecatPrompt(undefined,'code','prompt-2','AbC-01')).toEqual({status:'no_prompt'});
});
