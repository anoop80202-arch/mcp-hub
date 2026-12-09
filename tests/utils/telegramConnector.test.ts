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
