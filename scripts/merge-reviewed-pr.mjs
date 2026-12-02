// Explicit, opt-in merge using the invoking collaborator's own gh authentication.
import {execFileSync} from 'node:child_process';
import {OWNER,REQUIRED_WORKFLOWS,hasUnresolvedChanges,latestEvidenceRun,validateMergeEvidence} from './release-policy.mjs';
const repo='SolarEdgePS8/DruckerreiManager';
const [number,flag,...extra]=process.argv.slice(2);
if(!/^[1-9][0-9]*$/.test(number||'')||extra.length||(flag&&!['--apply','--owner-apply'].includes(flag)))throw Error('Usage: node scripts/merge-reviewed-pr.mjs <PR number> [--apply|--owner-apply]');
const prefix='repos/'+repo;
const get=endpoint=>JSON.parse(execFileSync('gh',['api',endpoint],{encoding:'utf8',maxBuffer:10*1024*1024}));
function pages(endpoint,key){
 const all=[];
 for(let page=1;page<=10;page++){
  const data=get(endpoint+(endpoint.includes('?')?'&':'?')+'per_page=100&page='+page);
  const items=key?data[key]:data;
  if(!Array.isArray(items))throw Error('Unexpected paginated GitHub response');
  all.push(...items);if(items.length<100)return all;
 }
 throw Error('Evidence pagination limit reached');
}
const main=()=>get(prefix+'/git/ref/heads/main').object.sha;
const pull=()=>get(prefix+'/pulls/'+number);
const previousMain=main(),pr=pull();
if(pr.state!=='open'||pr.draft||pr.mergeable!==true)throw Error('PR must be open, ready and mergeable');
const head=pr.head.sha;
const compare=get(prefix+'/compare/'+previousMain+'...'+head);
if(compare.behind_by!==0||compare.ahead_by<1)throw Error('Integrate latest main in the feature branch and rerun checks');
const reviews=pages(prefix+'/pulls/'+number+'/reviews'),runs={};
const ownerApply=flag==='--owner-apply';
if(ownerApply){
 if(String(get('user').login).toLowerCase()!==OWNER)throw Error('Owner authorization requires authenticated repository owner');
 if(hasUnresolvedChanges(reviews))throw Error('Unresolved requested changes');
 console.log('Owner explicitly authorizes integration; exact-main CI still gates public release');
}else{
for(const workflow of REQUIRED_WORKFLOWS)runs[workflow]=pages(prefix+'/actions/workflows/'+workflow+'/runs?head_sha='+head,'workflow_runs');
const mobile=latestEvidenceRun({repo,pr,previousMain,runs,workflow:'mobile-touch.yml'});
const artifacts=mobile?pages(prefix+'/actions/runs/'+mobile.id+'/artifacts','artifacts'):[];
const verdict=validateMergeEvidence({repo,pr,previousMain,reviews,runs,artifacts});
console.log('PASS merge evidence '+JSON.stringify(verdict));
}
if(!['--apply','--owner-apply'].includes(flag)){console.log('Dry run only. Add --apply to request the reviewed squash merge.');process.exit(0);}
const fresh=pull();
if(main()!==previousMain||fresh.head.sha!==head||fresh.state!=='open'||fresh.draft||fresh.mergeable!==true)throw Error('PR or main changed during review; refusing merge');
execFileSync('gh',['pr','merge',number,'--repo',repo,'--squash','--match-head-commit',head],{stdio:'inherit'});
// GitHub branch protection is required to close the remaining base-update race.
// The publication gate independently rejects a mismatched merged tree or prior main.
const merged=pull();
if(!merged.merged||!merged.merge_commit_sha)throw Error('Merge not confirmed; inspect PR');
console.log('MERGED '+merged.merge_commit_sha+'; not LIVE until publish and live smoke pass.');
