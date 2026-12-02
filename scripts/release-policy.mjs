// Pure release-evidence policy. No GitHub IO or secrets.
export const REQUIRED_WORKFLOWS = [
  'pr-validation.yml', 'mobile-touch.yml', 'living-balance.yml'
];
export const REVIEWERS = ['solaredgeps8', 'epitonius-coder'];
export const OWNER = 'solaredgeps8';
const login = value => String(value || '').toLowerCase();
const repoName = value => login(typeof value==='string'?value:value?.full_name);
const ensure = (condition, message) => { if (!condition) throw Error(message); };
export function validateReleaseEvidence({repo, source, currentMain, pr, headTree, sourceTree, previousMain, reviews, runs, artifacts}) {
  ensure(/^[a-f0-9]{40}$/.test(source || '') && source === currentMain, 'Release source must be current main SHA');
  ensure(/^[a-f0-9]{40}$/.test(previousMain || ''), 'Missing previous main SHA');
  ensure(pr?.merged === true && pr.merge_commit_sha === source && pr.base?.ref === 'main', 'No matching merged PR for source SHA');
  ensure(login(pr.head?.repo?.full_name) === login(repo) && /^[a-f0-9]{40}$/.test(pr.head?.sha || ''), 'PR must originate in private source repository');
  ensure(/^[a-f0-9]{40}$/.test(headTree || '') && headTree === sourceTree, 'Merged tree differs from tested PR head; use up-to-date branch and squash/merge');
  // Owner authorization is authenticated GitHub merge metadata, not a chat claim,
  // PR comment, author name or environment flag. The publish workflow always
  // runs the full candidate checks BEFORE this gate and before public writes.
  if(isOwnerMerged(pr)){
    ensure(!hasUnresolvedChanges(reviews),'An unresolved changes-requested review blocks release');
    return {source,pr:pr.number,head:pr.head.sha,mode:'owner-authorized-merge'};
  }
  return {source,...validateMergeEvidence({repo,pr,previousMain,reviews,runs,artifacts})};
}
export function isOwnerMerged(pr) { return pr?.merged===true && login(pr.merged_by?.login)===OWNER; }
function decisiveReviews(reviews) {
  const decisive=new Map();
  for(const review of [...reviews].sort((a,b)=>a.id-b.id)){
    const who=login(review.user?.login);
    if(who && ['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(review.state))decisive.set(who,review);
  }
  return decisive;
}
export function hasUnresolvedChanges(reviews){return [...decisiveReviews(reviews).values()].some(r=>r.state==='CHANGES_REQUESTED');}
// PR checks bind the exact base; manually dispatched checks bind the exact branch/head.
// Callers independently verify that current/previous main is an ancestor of the PR head.
export function latestEvidenceRun({repo,pr,previousMain,runs,workflow}) {
  const head=pr.head.sha;
  return (runs[workflow] || []).filter(run =>
    run.path === '.github/workflows/' + workflow && run.head_sha === head &&
    (run.event === 'pull_request' && run.pull_requests?.some(p=>p.number===pr.number&&p.head?.sha===head&&p.base?.ref==='main'&&p.base?.sha===previousMain) ||
     run.event === 'workflow_dispatch' && run.head_branch===pr.head.ref && repoName(run.head_repository)===login(repo) && repoName(run.repository)===login(repo))
  ).sort((a,b)=>b.run_number-a.run_number||b.run_attempt-a.run_attempt||b.id-a.id)[0];
}
export function validateMergeEvidence({repo,pr,previousMain,reviews,runs,artifacts}) {
  ensure(/^[a-f0-9]{40}$/.test(previousMain || ''), 'Missing current/previous main SHA');
  ensure(pr?.base?.ref==='main' && login(pr.head?.repo?.full_name)===login(repo), 'Expected same-repository PR targeting main');
  const head=pr.head.sha;
  ensure(/^[a-f0-9]{40}$/.test(head || ''), 'Missing PR head SHA');
  const accepted = {};
  for (const workflow of REQUIRED_WORKFLOWS) {
    const latest=latestEvidenceRun({repo,pr,previousMain,runs,workflow});
    ensure(latest?.status === 'completed' && latest.conclusion === 'success', 'Missing/latest non-green PR check: ' + workflow);
    accepted[workflow] = latest.id;
  }
  const decisive=decisiveReviews(reviews);
  ensure(!hasUnresolvedChanges(reviews), 'An unresolved changes-requested review blocks release');
  const mobile = accepted['mobile-touch.yml'];
  const runUrl = 'https://github.com/' + repo + '/actions/runs/' + mobile;
  const approved = [...decisive.entries()].find(([who,r]) =>
    REVIEWERS.includes(who) && who !== login(pr.user?.login) && r.state === 'APPROVED' && r.commit_id === head &&
    /(?:^|\n)\s*VISUAL-QA: PASS\s*(?:\n|$)/.test(r.body || '') && String(r.body || '').split(/\s+/).includes(runUrl)
  );
  ensure(approved, 'Independent approval for exact head and mobile run missing');
  ensure(artifacts.some(a=>a.name==='mobile-ui-scroll-audit' && a.expired===false && a.size_in_bytes>0 && (!a.workflow_run || a.workflow_run.id===mobile)), 'Missing/expired mobile screenshots');
  return {pr:pr.number, head, reviewer:approved[0], runs:accepted};
}
