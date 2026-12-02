import {REPO,validateReleaseSource} from '../scripts/release-policy.mjs';
const sha='a'.repeat(40),other='b'.repeat(40);
const fixture=()=>({repo:REPO,ref:'refs/heads/main',source:sha,currentMain:sha,event:'push'});
let count=0;
function pass(name,mutate=()=>{}){const f=fixture();mutate(f);validateReleaseSource(f);count++;console.log('PASS '+name)}
function fail(name,mutate){const f=fixture();mutate(f);let rejected=false;try{validateReleaseSource(f)}catch{rejected=true}if(!rejected)throw Error('Unexpected authorization '+name);count++;console.log('PASS reject '+name)}
const comment=f=>Object.assign(f,{event:'issue_comment',commentAuthor:'SolarEdgePS8',commentBody:'/publish '+sha,isPullRequest:true});
pass('main merge push');
pass('manual dispatch current main',f=>{f.event='workflow_dispatch'});
pass('manual dispatch exact SHA',f=>{f.event='workflow_dispatch';f.requestedSource=sha});
pass('authenticated owner PR comment',comment);
fail('wrong repository',f=>f.repo='other/repo');
fail('non-main branch',f=>f.ref='refs/heads/feature');
fail('stale source',f=>f.currentMain=other);
fail('invalid source',f=>f.source=f.currentMain='invalid');
fail('unsupported event',f=>f.event='pull_request');
fail('stale requested SHA',f=>{f.event='workflow_dispatch';f.requestedSource=other});
fail('other commenter',f=>{comment(f);f.commentAuthor='epitonius-coder'});
fail('ordinary issue comment',f=>{comment(f);f.isPullRequest=false});
fail('old command',f=>{comment(f);f.commentBody='/publish '+other});
fail('command with shell input',f=>{comment(f);f.commentBody+='; echo hi'});
console.log(count+' simplified release policy cases passed');

// Exact-tree proof and fail-closed workflow evidence checks.
import assert from 'node:assert/strict';
import {CHECKS,sameTestedTree,successfulEvidence} from '../scripts/release-evidence.mjs';
const tree='c'.repeat(40),parent='d'.repeat(40),match={source:sha,head:other,parents:[parent,other],sourceTree:tree,headTree:tree};
assert(sameTestedTree(match));
for(const changed of [{headTree:sha},{parents:[other]},{parents:[other,parent]},{source:other},{head:'bad'}])assert(!sameTestedTree({...match,...changed}));
for(const check of CHECKS){
 const run={workflow_id:check.id,path:check.path,event:'pull_request',head_sha:other,head_repository:{full_name:REPO},status:'completed',conclusion:'success',run_attempt:1};
 const jobs=Array.from({length:check.count},(_,i)=>({id:i+1,head_sha:other,status:'completed',conclusion:'success',steps:[{name:check.step,status:'completed',conclusion:'success'}]}));
 assert(successfulEvidence(run,jobs,check,other,REPO));
 for(const changed of [{head_sha:sha},{event:'workflow_dispatch'},{path:'fake.yml'},{conclusion:'failure'},{head_repository:{full_name:'fork/repo'}}])assert(!successfulEvidence({...run,...changed},jobs,check,other,REPO));
 assert(!successfulEvidence(run,jobs.slice(1),check,other,REPO));
 assert(!successfulEvidence(run,[{...jobs[0],conclusion:'skipped'},...jobs.slice(1)],check,other,REPO));
 assert(!successfulEvidence(run,[{...jobs[0],steps:[]},...jobs.slice(1)],check,other,REPO));
}
console.log('PASS exact-tree reuse, wrong-source and incomplete-proof fallback cases');
