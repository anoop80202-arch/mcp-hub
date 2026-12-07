import {parseGithubMcpCatalog} from '../../src/services/githubMcpCatalog.js';
test('imports categorized GitHub repositories, not tutorial links or badges',()=>{
 const input=['## Tutorials','- [Tutorial](https://github.com/test/tutorial)','## Server Implementations','### <a name="file"></a>Files','- [owner/app](https://github.com/owner/app) [![badge](https://example.com/badge.svg)](https://example.com)','- [duplicate](https://github.com/owner/app/)','- [subfolder](https://github.com/owner/app/tree/main/sub)','- [external](https://example.com/app)','## Frameworks','- [Framework](https://github.com/test/framework)'].join('\n');
 expect(parseGithubMcpCatalog(input)).toEqual([{title:'owner/app',url:'https://github.com/owner/app',category:'Files'},{title:'subfolder',url:'https://github.com/owner/app/tree/main/sub',category:'Files'}]);
});
