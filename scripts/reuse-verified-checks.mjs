import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {CHECKS,sameTestedTree,successfulEvidence} from './release-evidence.mjs';
import {REPO} from './release-policy.mjs';
const source=process.env.GITHUB_SHA,repo=process.env.GITHUB_REPOSITORY,token=process.env.GH_TOKEN;
if(repo!==REPO||!token||!process.env.GITHUB_OUTPUT)throw Error('Missing private workflow context');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const api=async path=>{
 const response=await fetch((process.env.GITHUB_API_URL||'https://api.github.com')+'/repos/'+repo+'/'+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Evidence API HTTP '+response.status);
 return response.json();
};
let reuse=false,reason='no eligible PR evidence',ids=[];
try{
 if(git('rev-parse','HEAD')!==source)throw Error('Checkout is not requested source');
 const [commit,...parents]=git('rev-list','--parents','-n','1',source).split(' ');
 if(commit!==source||parents.length!==2)throw Error('Not a two-parent merge');
 const head=parents[1];
 if(!sameTestedTree({source,head,parents,sourceTree:git('rev-parse',source+'^{tree}'),headTree:git('rev-parse',head+'^{tree}')}))throw Error('Merge tree differs from tested PR');
 for(const check of CHECKS){
  const found=await api('actions/workflows/'+check.id+'/runs?head_sha='+head+'&event=pull_request&status=success&per_page=20');
  const run=found.workflow_runs?.find(x=>x.head_sha===head&&x.event==='pull_request'&&x.conclusion==='success');
  if(!run)throw Error('No successful run for '+check.path);
  const result=await api('actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100');
  if(result.total_count!==check.count||!successfulEvidence(run,result.jobs,check,head,repo))throw Error('Incomplete evidence '+check.path);
  ids.push(run.id);
 }
 reuse=true;reason='identical complete Git tree, three verified PR runs '+ids.join(', ');
}catch(e){reason='full fallback: '+e.message;}
console.log('Release test decision: '+reason);
fs.appendFileSync(process.env.GITHUB_OUTPUT,'reuse='+reuse+'\n');
if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'### Release test decision\n'+reason+'\n');
