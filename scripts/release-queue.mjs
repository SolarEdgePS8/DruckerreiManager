import {CHECKS,successfulEvidence} from './release-evidence.mjs';
import {REPO} from './release-policy.mjs';
import {authorized,eligiblePull,safeFiles,reviewBlocked,liveEvidence} from './release-queue-policy.mjs';
const token=process.env.GH_TOKEN,repo=process.env.GITHUB_REPOSITORY;
if(!token||repo!==REPO||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Trusted main context required');
const prefix=(process.env.GITHUB_API_URL||'https://api.github.com')+'/repos/'+repo+'/';
async function api(path,method='GET',body){
 const res=await fetch(prefix+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error('GitHub API HTTP '+res.status+' for '+path);
 return res.status===204?null:res.json();
}
async function pages(path){
 const all=[];for(let i=1;i<=10;i++){const rows=await api(path+(path.includes('?')?'&':'?')+'per_page=100&page='+i);if(!Array.isArray(rows))throw Error('Expected array');all.push(...rows);if(rows.length<100)return all;}throw Error('Pagination limit: manual review required');
}
const main=async()=> (await api('git/ref/heads/main')).object.sha;
const jobs=async run=>{const x=await api('actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100');if(x.total_count!==x.jobs.length)throw Error('Incomplete jobs');return x.jobs;};
const say=s=>console.log(s);
async function releaseReady(base){
 for(const status of ['queued','in_progress','requested','waiting','pending']){
  const x=await api('actions/workflows/publish-game.yml/runs?status='+status+'&per_page=1');
  if(x.total_count>0)return false;
 }
 const x=await api('actions/workflows/publish-game.yml/runs?head_sha='+base+'&per_page=10');
 const run=x.workflow_runs[0];return !!run&&liveEvidence(run,await jobs(run),base,repo);
}
async function inspect(p,base){
 if(!eligiblePull(p,repo,base))return false;
 const comments=await pages('issues/'+p.number+'/comments');
 if(!authorized(comments,p.head.sha,base))return false;
 if(reviewBlocked(await pages('pulls/'+p.number+'/reviews')))return false;
 const cmp=await api('compare/'+base+'...'+p.head.sha);
 if(cmp.behind_by!==0||cmp.ahead_by<1)return false;
 const files=await pages('pulls/'+p.number+'/files');
 if(files.length!==p.changed_files||!safeFiles(files))return false;
 for(const check of CHECKS){
  const x=await api('actions/workflows/'+check.id+'/runs?head_sha='+p.head.sha+'&event=pull_request&per_page=10');
  const run=x.workflow_runs[0];
  if(!run||!successfulEvidence(run,await jobs(run),check,p.head.sha,repo))return false;
 }
 return true;
}
async function reconcile(){
 const base=await main();
 if(base!==process.env.GITHUB_SHA)return say('Main moved; next event or manual check required');
 if(!await releaseReady(base))return say('Current main not fully live or another release active; no merge');
 const prs=await pages('pulls?state=open&base=main');const candidates=[];
 for(const item of prs){if(item.draft||item.head?.repo?.full_name!==repo)continue;const p=await api('pulls/'+item.number);if(await inspect(p,base))candidates.push(p);}
 if(candidates.length!==1)return say('Exactly one fully authorized ready PR required; found '+candidates.length);
 const p=candidates[0],fresh=await api('pulls/'+p.number);
 if(await main()!==base||fresh.head.sha!==p.head.sha||!await inspect(fresh,base)||!await releaseReady(base)||await main()!==base)return say('State changed; stop');
 const result=await api('pulls/'+p.number+'/merge','PUT',{sha:p.head.sha,merge_method:'merge'});
 if(!result.merged)throw Error('GitHub rejected merge');
 const [merged,head]=await Promise.all([api('commits/'+result.sha),api('commits/'+p.head.sha)]);
 if(await main()!==result.sha||merged.parents?.length!==2||merged.parents[0].sha!==base||merged.parents[1].sha!==p.head.sha||merged.commit.tree.sha!==head.commit.tree.sha)throw Error('Integrated source differs; stop automatic dispatch and inspect main');
 // GITHUB_TOKEN pushes do not trigger the normal publish workflow. Explicit dispatch does.
 await api('actions/workflows/publish-game.yml/dispatches','POST',{ref:'main',inputs:{source_sha:result.sha}});
 say('MERGED '+p.number+' '+result.sha+'; dispatched gated release, not yet live');
}
await reconcile();
