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

// Durable CI contract: comprehensive pre-release regression once, compact
// exact-artifact live acceptance once; optional manual deep diagnostic.
import fs from 'node:fs';
import livePolicy from '../scripts/live-release-policy.cjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const publish=read('.github/workflows/publish-game.yml'),manual=read('.github/workflows/live-smoke.yml');
const occurrences=(s,re)=>[...s.matchAll(re)].length;
assert.equal(occurrences(publish,/run: node qa\/responsive\.cjs/g),1);
assert.equal(occurrences(publish,/run: node qa\/cloud-browser\.cjs/g),1);
assert.equal(occurrences(publish,/node qa\/live-release\.cjs/g),1);
const pre=publish.indexOf('run: node qa/responsive.cjs'),cloud=publish.indexOf('run: node qa/cloud-browser.cjs'),push=publish.indexOf('git push origin HEAD:main'),verify=publish.indexOf('node scripts/verify-pages.mjs'),smoke=publish.indexOf('node qa/live-release.cjs');
assert(pre>=0&&pre<cloud&&cloud<push&&push<verify&&verify<smoke);
assert.match(publish,/name: Compact live acceptance[^\n]*\n        env:/);
assert.match(publish,/name: Require desktop and mobile regression tests before staging\n        env:/);
assert.match(publish,/name: Cloud UI regression on desktop and mobile\n        env:/);
assert.match(manual,/if: inputs\.full_validation\n[\s\S]*run: node qa\/responsive\.cjs/);
assert.match(manual,/run: node qa\/live-release\.cjs/);
assert.equal(livePolicy.PUBLIC_FILES.length,6);
assert.doesNotThrow(()=>livePolicy.exactBytes(Buffer.from('test'),Buffer.from('test'),'same'));
assert.throws(()=>livePolicy.exactBytes(Buffer.from('old'),Buffer.from('new'),'stale'),/Published bytes differ/);
assert.throws(()=>livePolicy.verifyMetadata({}),/Missing/);
console.log('PASS durable release contract: full pre-publish checks, exact live bytes and compact smoke; no duplicate deep live suite');


 // Authorized event queue: exact approval, fail-closed reviews and live evidence.
import {authorized,eligiblePull,safeFiles,reviewBlocked,liveEvidence} from '../scripts/release-queue-policy.mjs';
const owner={login:'SolarEdgePS8',type:'User'},command={id:1,user:owner,author_association:'OWNER',body:'/queue-release '+other+' '+sha};
assert(authorized([command],other,sha));
assert(!authorized([command],other,parent));
assert(!authorized([{...command,user:{login:'epitonius-coder',type:'User'}}],other,sha));
assert(!authorized([{...command,author_association:'MEMBER'}],other,sha));
assert(!authorized([command,{...command,id:2,body:'/cancel-release'}],other,sha));
assert(!authorized([command,{...command,id:2,body:'/queue-release invalid'}],other,sha));
const queuePR={state:'open',draft:false,mergeable:true,base:{ref:'main',repo:{full_name:REPO},sha},head:{repo:{full_name:REPO},sha:other}};
assert(eligiblePull(queuePR,REPO,sha));
assert(!eligiblePull({...queuePR,draft:true},REPO,sha));
assert(!eligiblePull({...queuePR,mergeable:null},REPO,sha));
assert(!eligiblePull(queuePR,REPO,parent));
assert(safeFiles([{filename:'game/werkstatt/src/career.js'}]));
assert(!safeFiles([{filename:'.github/workflows/publish-game.yml'}]));
assert(!safeFiles([{filename:'game/x.js',previous_filename:'scripts/release-queue.mjs'}]));
assert(reviewBlocked([{id:1,user:owner,state:'CHANGES_REQUESTED'}]));
assert(!reviewBlocked([{id:1,user:owner,state:'CHANGES_REQUESTED'},{id:2,user:owner,state:'APPROVED'}]));
const liveRun={path:'.github/workflows/publish-game.yml',head_sha:sha,head_repository:{full_name:REPO},status:'completed',conclusion:'success'};
const liveJobs=[{name:'publish',head_sha:sha,status:'completed',conclusion:'success',steps:['Require desktop and mobile regression tests before staging','Cloud UI regression on desktop and mobile','Publish only encrypted output','Verify the exact encrypted release is actually served by Pages','Compact live acceptance (exact bytes, password, save, cloud, PWA)','Confirm live verification completed'].map(name=>({name,status:'completed',conclusion:'success'}))}];
assert(liveEvidence(liveRun,liveJobs,sha,REPO));
assert(!liveEvidence({...liveRun,head_sha:other},liveJobs,sha,REPO));
assert(!liveEvidence(liveRun,[{...liveJobs[0],steps:liveJobs[0].steps.slice(0,-1)}],sha,REPO));
assert(!liveEvidence(liveRun,[{...liveJobs[0],conclusion:'failure'}],sha,REPO));
console.log('PASS authorized event queue policy; exact owner/head/base, cancellation, review and live gates');
