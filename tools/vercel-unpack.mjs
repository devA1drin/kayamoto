// Uploaded bootstrap: unpack this commit's tracked-source ZIP after npm ci.
// The ZIP is not in public/ and is never served by Next.js.
import fs from 'node:fs';import path from 'node:path';import {unzipSync} from 'fflate';
if(!fs.existsSync('project-source.zip')){console.log('Tracked source tree already present; no archive to restore.');process.exit(0);}
const archive=fs.readFileSync('project-source.zip');if(archive.length>5_000_000)throw new Error('Source archive too large');
const files=unzipSync(archive);let total=0,count=0;
for(const [name,bytes] of Object.entries(files)){
 if(name.startsWith('/')||name.includes('\\')||name.split('/').includes('..'))throw new Error('Unsafe source path');
 total+=bytes.length;if(total>25_000_000)throw new Error('Expanded source archive too large');
 if(name.endsWith('/'))continue;
 const resolved=path.resolve(name);if(!resolved.startsWith(process.cwd()+path.sep))throw new Error('Path outside project');
 fs.mkdirSync(path.dirname(resolved),{recursive:true});fs.writeFileSync(resolved,bytes);count++;
}
console.log(`Restored ${count} tracked source files (${total} bytes) for the production build.`);
