import {validateReleaseEvidence, validateMergeEvidence, REQUIRED_WORKFLOWS} from '../scripts/release-policy.mjs';
const sha=c=>c.repeat(40);
const repo='SolarEdgePS8/DruckerreiManager',head=sha('a'),source=sha('b'),base=sha('c'),tree=sha('d');
const fixture=()=>({repo,source,currentMain:source,previousMain:base,headTree:tree,sourceTree:tree,
 pr:{number:24,merged:true,merge_commit_sha:source,base:{ref:'main'},head:{sha:head,ref:'hardening/test',repo:{full_name:repo}},user:{login:'SolarEdgePS8'}},
 reviews:[{id:1,user:{login:'epitonius-coder'},state:'APPROVED',commit_id:head,body:'VISUAL-QA: PASS\nhttps://github.com/'+repo+'/actions/runs/2'}],
 runs:Object.fromEntries(REQUIRED_WORKFLOWS.map((w,i)=>[w,[{id:i+1,path:'.github/workflows/'+w,event:'pull_request',run_number:10,run_attempt:1,head_sha:head,status:'completed',conclusion:'success',pull_requests:[{number:24,head:{sha:head},base:{ref:'main',sha:base}}]}]])),
 artifacts:[{name:'mobile-ui-scroll-audit',expired:false,size_in_bytes:100,workflow_run:{id:2}}]});
let count=0;
function pass(name,mutate=()=>{}){const f=fixture();mutate(f);validateReleaseEvidence(f);count++;console.log('PASS '+name)}
function fail(name,mutate){const f=fixture();mutate(f);let rejected=false;try{validateReleaseEvidence(f)}catch{rejected=true}if(!rejected)throw Error('Unexpected authorization: '+name);count++;console.log('PASS reject '+name)}
pass('approved exact source');
pass('comment after approval',f=>f.reviews.push({id:2,user:{login:'epitonius-coder'},state:'COMMENTED'}));
fail('stale main',f=>f.currentMain=sha('e'));
fail('direct push',f=>f.pr.merged=false);
fail('different merge tree',f=>f.sourceTree=sha('e'));
fail('fork',f=>f.pr.head.repo.full_name='other/repo');
fail('old base',f=>f.runs['mobile-touch.yml'][0].pull_requests[0].base.sha=sha('e'));
fail('failed checks',f=>f.runs['pr-validation.yml'][0].conclusion='failure');
fail('new queued run',f=>f.runs['mobile-touch.yml'].push({...f.runs['mobile-touch.yml'][0],id:5,run_number:11,status:'queued',conclusion:null}));
fail('failed rerun',f=>f.runs['mobile-touch.yml'].push({...f.runs['mobile-touch.yml'][0],run_attempt:2,conclusion:'failure'}));
fail('missing check',f=>f.runs['living-balance.yml']=[]);
fail('different head',f=>f.runs['pr-validation.yml'][0].head_sha=sha('e'));
fail('self approval',f=>f.reviews[0].user.login='SolarEdgePS8');
fail('unauthorized approval',f=>f.reviews[0].user.login='unknown');
fail('stale approval',f=>f.reviews[0].commit_id=sha('e'));
fail('no visual evidence',f=>f.reviews[0].body='LGTM');
fail('wrong mobile run',f=>f.reviews[0].body=f.reviews[0].body.replace('/2','/9'));
fail('dismissed approval',f=>f.reviews.push({...f.reviews[0],id:2,state:'DISMISSED'}));
fail('changes requested',f=>f.reviews.push({id:2,user:{login:'SolarEdgePS8'},state:'CHANGES_REQUESTED'}));
fail('expired screenshot',f=>f.artifacts[0].expired=true);
fail('missing screenshot',f=>f.artifacts=[]);
fail('incorrect screenshot run',f=>f.artifacts[0].workflow_run.id=3);
const open=fixture();open.pr.merged=false;delete open.pr.merge_commit_sha;
validateMergeEvidence(open);count++;console.log('PASS reviewed open PR preflight');
open.pr.base.ref='other';let wrongBase=false;try{validateMergeEvidence(open)}catch{wrongBase=true}if(!wrongBase)throw Error('Merge to unexpected base accepted');count++;console.log('PASS reject unexpected merge target');
const manual=f=>{for(const w of REQUIRED_WORKFLOWS){const r=f.runs[w][0];r.event='workflow_dispatch';r.head_branch=f.pr.head.ref;r.head_repository={full_name:repo};r.repository={full_name:repo};r.pull_requests=[];}};
pass('exact-head manual dispatch fallback',manual);
pass('repository names returned as strings',f=>{manual(f);for(const w of REQUIRED_WORKFLOWS){f.runs[w][0].head_repository=repo;f.runs[w][0].repository=repo;}});
fail('manual run from other branch',f=>{manual(f);f.runs['mobile-touch.yml'][0].head_branch='main'});
fail('manual run from other repository',f=>{manual(f);f.runs['mobile-touch.yml'][0].head_repository.full_name='other/repo'});
fail('manual run for old SHA',f=>{manual(f);f.runs['mobile-touch.yml'][0].head_sha=sha('e')});
fail('manual run still running',f=>{manual(f);f.runs['mobile-touch.yml'][0].status='in_progress'});
fail('manual run without independent review',f=>{manual(f);f.reviews=[]});
const owner=f=>{f.pr.merged_by={login:'SolarEdgePS8'};f.reviews=[];f.runs={};f.artifacts=[];};
pass('authenticated owner merge uses exact-main CI',owner);
fail('owner path still rejects stale main',f=>{owner(f);f.currentMain=sha('e')});
fail('owner path still rejects different merged tree',f=>{owner(f);f.sourceTree=sha('e')});
fail('owner path still rejects direct push',f=>{owner(f);f.pr.merged=false});
fail('owner path still rejects unresolved review',f=>{owner(f);f.reviews=[{id:1,user:{login:'epitonius-coder'},state:'CHANGES_REQUESTED'}]});
fail('collaborator cannot authorize owner path',f=>{owner(f);f.pr.merged_by.login='epitonius-coder'});
fail('owner author alone cannot authorize release',f=>{owner(f);delete f.pr.merged_by});
console.log(count+' release-policy cases passed');
