import {execFileSync} from 'node:child_process';
test('curated catalog works using the real Node ES module runtime',()=>{
 const output=execFileSync(process.execPath,['--experimental-strip-types','--test','scripts/curated-catalog.test.mjs'],{encoding:'utf8',cwd:process.cwd(),timeout:30000});
 expect(output).toContain('# fail 0');
},35000);
