import {StdioServerTransport} from '@modelcontextprotocol/server/stdio';
import {Server} from '@modelcontextprotocol/server';
const server=new Server({name:'elix-verification-fixture',version:'1.0.0'},{capabilities:{tools:{}}});
server.setRequestHandler('tools/list',async()=>({tools:[{name:'echo',description:'Return the supplied test text without side effects',inputSchema:{type:'object',properties:{text:{type:'string'}},required:['text']}}]}));
server.setRequestHandler('tools/call',async request=>({content:[{type:'text',text:String(request.params.arguments?.text||'')}]}));
await server.connect(new StdioServerTransport());
