import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {simulation} from './native-harness.mjs';
import {runStrategy} from './strategy-scenario.mjs';
const manifest=JSON.parse(fs.readFileSync(new URL('./fixtures/reference-baseline.json',import.meta.url),'utf8'));
const root=path.resolve(process.env.REFERENCE_ROOT||'.qa-baseline');
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),manifest.sourceCommit,'Wrong reference checkout');
assert.equal(git('status','--porcelain','--untracked-files=no'),'','Reference checkout must be clean');
const {simulation:referenceSimulation}=await import(pathToFileURL(path.join(root,'tests/native-harness.mjs')).href);
function canonical(v){
 if(Array.isArray(v))return v.map(canonical);
 if(v!==null&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));
 return v;
}
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
for(const scenario of manifest.scenarios){
 const started=Date.now();
 console.log('REFERENCE_START '+JSON.stringify(scenario));
 const expected=runStrategy(referenceSimulation,scenario);
 console.log('REFERENCE_BASELINE_COMPLETE '+JSON.stringify({days:scenario.horizon,elapsedMs:Date.now()-started}));
 const actual=runStrategy(simulation,scenario);
 // Entire persisted native workshop, career, ledger, jobs, XP, personnel, stock,
 // management and incident state: no tolerances or removed business fields.
 assert.deepEqual(actual.summary,expected.summary,'Reference metrics changed: '+JSON.stringify(scenario));
 const expectedHash=digest(expected.state),actualHash=digest(actual.state);
 assert.equal(actualHash,expectedHash,'Full saved state differs: '+JSON.stringify(scenario));
 assert.deepEqual(actual.state,expected.state,'Reference saved state changed');
 console.log('REFERENCE_STATE '+JSON.stringify({scenario,days:actual.summary.days,paid:actual.summary.paid,hash:actualHash}));
}
console.log('PASS '+manifest.scenarios.length+' complete reference-state comparisons against '+manifest.sourceCommit);
