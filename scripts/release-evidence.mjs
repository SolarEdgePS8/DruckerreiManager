// Reuse successful PR checks only for the identical complete Git tree.
// Missing evidence is a cache miss, never a successful check.
export const CHECKS=Object.freeze([
 {id:438052844,path:'.github/workflows/pr-validation.yml',count:1,step:'Run complete registered deterministic suite'},
 {id:438344616,path:'.github/workflows/living-balance.yml',count:13,step:'Native gameplay with Living Industry enabled'},
 {id:438303898,path:'.github/workflows/mobile-touch.yml',count:1,step:'Mobile touch journeys'}
]);
export function sameTestedTree({source,head,sourceTree,headTree,parents}){
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 return [source,head,sourceTree,headTree].every(sha)&&Array.isArray(parents)&&parents.length===2&&parents.every(sha)&&parents[1]===head&&sourceTree===headTree&&source!==head;
}
export function successfulEvidence(run,jobs,check,head,repo){
 return !!run&&run.workflow_id===check.id&&run.path===check.path&&run.event==='pull_request'&&run.head_sha===head&&run.head_repository?.full_name===repo&&run.status==='completed'&&run.conclusion==='success'&&Number.isInteger(run.run_attempt)&&run.run_attempt>=1&&Array.isArray(jobs)&&jobs.length===check.count&&new Set(jobs.map(j=>j.id)).size===check.count&&jobs.every(j=>j.head_sha===head&&j.status==='completed'&&j.conclusion==='success'&&j.steps?.some(s=>s.name===check.step&&s.status==='completed'&&s.conclusion==='success'));
}
