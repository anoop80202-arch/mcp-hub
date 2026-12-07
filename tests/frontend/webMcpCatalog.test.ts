import {githubEntry,registryEntry,mergeWebCatalog,searchWebCatalog,selectPublishedIcon,githubRepoKey} from '../../frontend/src/utils/webMcpCatalog';
import {githubManifestUrl} from '../../frontend/src/utils/repositoryIcon';
const github=githubEntry({title:'example/app',url:'https://github.com/example/app',category:'Productivity'});
const registry=registryEntry({server:{name:'io.github.example/app',title:'App',description:'A server',version:'1',repository:{url:'https://github.com/example/app.git'},icons:[{src:'https://example.com/icon.png',mimeType:'image/png'}]}});
test('repository listing merges into installable registry entry with category and exact icon',()=>{
 const rows=mergeWebCatalog([[registry],[github]]);
 expect(rows).toHaveLength(1);expect(rows[0].sources).toEqual(['registry','github']);
 expect(rows[0].categories).toContain('Productivity');expect(rows[0].icon).toBe('https://example.com/icon.png');
 expect(searchWebCatalog(rows,'app','Productivity','all','github')).toHaveLength(1);
});
test('monorepo server identities are not incorrectly collapsed',()=>{
 const other={...registry,id:'registry:other',identity:'other'};
 expect(mergeWebCatalog([[registry,other],[github]])).toHaveLength(3);
});
test('only known GitHub repository paths produce fixed-origin metadata requests',()=>{
 expect(githubManifestUrl('https://github.com/example/app')).toBe('https://raw.githubusercontent.com/example/app/HEAD/server.json');
 expect(githubManifestUrl('https://github.com.evil.test/example/app')).toBeUndefined();
 expect(githubManifestUrl('https://github.com/example/app/tree/main/sub')).toBeUndefined();
 expect(githubRepoKey('https://github.com/example/app.git')).toBe('/example/app');
 expect(selectPublishedIcon([{src:'dark',theme:'dark'},{src:'light',theme:'light'}])).toBe('light');
});
