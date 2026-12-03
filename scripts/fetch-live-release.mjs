import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import policy from './live-release-policy.cjs';
const repo='SolarEdgePS8/DruckereiManager-Play';
const get=async url=>{
 const r=await fetch(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('HTTP '+r.status+' fetching published release');
 return r;
};
const head=await (await get('https://api.github.com/repos/'+repo+'/commits/main')).json();
assert(/^[a-f0-9]{40}$/.test(head.sha),'Invalid public commit');
const source=process.env.EXPECTED_SOURCE||'';
if(source){assert(/^[a-f0-9]{40}$/.test(source),'Invalid expected source SHA');assert.equal(head.commit.message,'Publish encrypted game '+source.slice(0,12),'Wrong public source release')}
const dir=path.join(process.env.RUNNER_TEMP,'live-expected');
await fs.mkdir(dir,{recursive:true});
await Promise.all(policy.PUBLIC_FILES.map(async file=>{
 const data=Buffer.from(await (await get('https://raw.githubusercontent.com/'+repo+'/'+head.sha+'/'+file)).arrayBuffer());
 await fs.writeFile(path.join(dir,file),data);
}));
await fs.appendFile(process.env.GITHUB_ENV,'QA_PUBLIC_DIR='+dir+'\nQA_PUBLIC_COMMIT='+head.sha+'\n');
// GITHUB_ENV only takes effect on the next step; current shell uses a separate output file.
console.log('Pinned public release '+head.sha);
