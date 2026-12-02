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
