import {REQUIRED_WORKFLOWS,isOwnerMerged,latestEvidenceRun,validateReleaseEvidence} from './release-policy.mjs';
const repo=process.env.GITHUB_REPOSITORY,source=process.env.GITHUB_SHA,token=process.env.GH_TOKEN;
if(repo!=='SolarEdgePS8/DruckerreiManager'||!token)throw Error('Release gate needs private source and workflow token');
const api=process.env.GITHUB_API_URL || 'https://api.github.com';
async function get(path){
 const r=await fetch(api+path,{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},signal:AbortSignal.timeout(20000)});
 if(!r.ok)throw Error('GitHub API '+r.status+' '+path.split('?')[0]);
 return r.json();
}
async function pages(path,key){
 const all=[];
 for(let page=1;page<=10;page++){
  const result=await get(path+(path.includes('?')?'&':'?')+'per_page=100&page='+page);
  const items=key?result[key]:result;
  if(!Array.isArray(items))throw Error('Unexpected paginated GitHub response');
  all.push(...items);if(items.length<100)return all;
 }
 throw Error('Evidence pagination limit reached; refusing partial evidence');
}
const prefix='/repos/'+repo;
const currentMain=(await get(prefix+'/git/ref/heads/main')).object.sha;
if(process.argv.includes('--current-main-only')){
 if(currentMain!==source)throw Error('main changed during release; refusing stale publish');
 console.log('PASS current main '+source);process.exit(0);
}
if(process.env.GITHUB_EVENT_NAME==='workflow_dispatch' && process.env.REQUESTED_SOURCE!==source)throw Error('Manual dispatch must name exact main SHA');
if(source!==currentMain)throw Error('Release SHA no longer current main');
const commit=await get(prefix+'/git/commits/'+source);
const candidates=await pages(prefix+'/commits/'+source+'/pulls');
const match=pr=>pr.merged_at && pr.merge_commit_sha===source && pr.base?.ref==='main';
let matches=candidates.filter(match);
// Some GitHub integrations return an empty commit association immediately or indefinitely.
// Fall back to the closed PR collection, never to an unrelated or merely open PR.
if(matches.length===0)matches=(await pages(prefix+'/pulls?state=closed&base=main&sort=updated&direction=desc')).filter(match);
if(matches.length!==1)throw Error('Exactly one merged PR must match release SHA');
const pr=await get(prefix+'/pulls/'+matches[0].number);
const ancestry=await get(prefix+'/compare/'+commit.parents[0]?.sha+'...'+pr.head.sha);
if(ancestry.behind_by!==0||ancestry.ahead_by<1)throw Error('Tested head does not contain previous main');
const headCommit=await get(prefix+'/git/commits/'+pr.head.sha);
const reviews=await pages(prefix+'/pulls/'+pr.number+'/reviews');
const runs={};
// Owner-authorized merges use the exact-main CI in the publish workflow.
// Do not make that path dependent on missing or delayed historical PR runs.
if(!isOwnerMerged(pr))for(const workflow of REQUIRED_WORKFLOWS){
 runs[workflow]=await pages(prefix+'/actions/workflows/'+workflow+'/runs?head_sha='+pr.head.sha,'workflow_runs');
}
const mobile=latestEvidenceRun({repo,pr,previousMain:commit.parents[0]?.sha,runs,workflow:'mobile-touch.yml'});
const artifacts=mobile?await pages(prefix+'/actions/runs/'+mobile.id+'/artifacts','artifacts'):[];
const verdict=validateReleaseEvidence({repo,source,currentMain,pr,headTree:headCommit.tree.sha,sourceTree:commit.tree.sha,previousMain:commit.parents[0]?.sha,reviews,runs,artifacts});
console.log('PASS release policy '+JSON.stringify(verdict));
