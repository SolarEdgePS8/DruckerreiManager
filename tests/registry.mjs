import {REGISTRY,validateRegistry} from '../scripts/test-registry.mjs';
let n=0;
const files=Object.values(REGISTRY).flat(),clone=()=>JSON.parse(JSON.stringify(REGISTRY));
function pass(name,fn){fn();n++;console.log('PASS '+name)}
function rejects(name,fn){let failed=false;try{fn()}catch{failed=true}if(!failed)throw Error('Expected rejection: '+name);n++;console.log('PASS reject '+name)}
pass('complete inventory',()=>{const r=validateRegistry(files);if(r.total!==files.length||r.standard!==REGISTRY.standard.length)throw Error('Wrong count')});
pass('order independent',()=>validateRegistry([...files].reverse()));
pass('non-test file ignored',()=>validateRegistry([...files,'README.md']));
rejects('new test omitted',()=>validateRegistry([...files,'new-test.mjs']));
rejects('deleted test still registered',()=>validateRegistry(files.slice(1)));
rejects('duplicate classification',()=>{const r=clone();r.helpers.push(r.standard[0]);validateRegistry(files,r)});
rejects('invalid path',()=>{const r=clone();r.standard[0]='../secret.mjs';validateRegistry(files,r)});
rejects('unknown group',()=>{const r=clone();r.extra=[];validateRegistry(files,r)});
console.log(n+' registry checks passed');
