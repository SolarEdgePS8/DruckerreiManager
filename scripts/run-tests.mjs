import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {REGISTRY,validateRegistry} from './test-registry.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=fs.readdirSync(new URL('../tests/',import.meta.url),{withFileTypes:true}).filter(x=>x.isFile()).map(x=>x.name);
const counts=validateRegistry(files);
const mode=process.argv[2]||'--run';
if(process.argv.length>3||!['--check','--list','--run'].includes(mode))throw Error('Usage: node scripts/run-tests.mjs [--check|--list|--run]');
console.log('Registered tests: '+JSON.stringify(counts));
if(mode==='--list')console.log(JSON.stringify(REGISTRY,null,2));
if(mode!=='--run')process.exit(0);
const started=Date.now(),failed=[];
for(const name of REGISTRY.standard){
 const before=Date.now();
 console.log('\n=== '+name+' ===');
 // Reference parity executes both the frozen and candidate 365-day simulations.
 const timeout=name==='reference-state.mjs'?900000:180000;
 const result=spawnSync(process.execPath,['tests/'+name],{cwd:root,stdio:'inherit',env:process.env,timeout});
 if(result.error||result.status!==0){failed.push(name);console.error('FAIL '+name+' '+(result.error?.message||result.signal||result.status))}
 else console.log('PASS '+name+' ('+(Date.now()-before)+' ms)');
}
console.log('\nStandard suite: '+(REGISTRY.standard.length-failed.length)+'/'+REGISTRY.standard.length+' passed in '+(Date.now()-started)+' ms');
if(failed.length){console.error('Failed: '+failed.join(', '));process.exitCode=1;}
