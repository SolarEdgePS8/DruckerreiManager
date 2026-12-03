// Pure policy: authorizations are bound to exact source AND target, not a mutable label.
export const OWNER='SolarEdgePS8';
const sha=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
export function authorized(comments,head,base){
 if(!sha(head)||!sha(base)||head===base)return false;
 const latest=comments.filter(c=>c.user?.login===OWNER&&c.author_association==='OWNER'&&c.user?.type==='User'&&(/^\/queue-release(?:\s|$)/.test(c.body||'')||c.body==='/cancel-release')).sort((a,b)=>a.id-b.id).at(-1);
 return !!latest&&latest.body==='/queue-release '+head+' '+base;
}
export function eligiblePull(p,repo,base){
 return p.state==='open'&&!p.draft&&p.mergeable===true&&p.base?.ref==='main'&&p.base?.repo?.full_name===repo&&p.base?.sha===base&&p.head?.repo?.full_name===repo&&sha(p.head?.sha)&&p.head.sha!==base;
}
export function safeFiles(files){
 return Array.isArray(files)&&files.length>0&&files.every(f=>[f.filename,f.previous_filename].filter(Boolean).every(p=>/^(game\/|qa\/|tests\/|docs\/|README\.md$)/.test(p)&&p!=='tests/release-policy.mjs'&&!p.includes('..')));
}
export function reviewBlocked(reviews){
 const latest=new Map();
 for(const r of [...reviews].sort((a,b)=>a.id-b.id))if(r.user?.login&&['APPROVED','CHANGES_REQUESTED','DISMISSED'].includes(r.state))latest.set(r.user.login,r.state);
 return [...latest.values()].includes('CHANGES_REQUESTED');
}
export function liveEvidence(run,jobs,base,repo){
 const required=['Require desktop and mobile regression tests before staging','Cloud UI regression on desktop and mobile','Publish only encrypted output','Verify the exact encrypted release is actually served by Pages','Compact live acceptance (exact bytes, password, save, cloud, PWA)','Confirm live verification completed'];
 if(!run||run.path!=='.github/workflows/publish-game.yml'||run.head_sha!==base||run.head_repository?.full_name!==repo||run.status!=='completed'||run.conclusion!=='success'||!jobs.length)return false;
 const pub=jobs.filter(j=>j.name==='publish');
 return pub.length===1&&jobs.every(j=>j.head_sha===base&&j.status==='completed'&&['success','skipped'].includes(j.conclusion))&&pub[0].conclusion==='success'&&required.every(n=>pub[0].steps?.some(s=>s.name===n&&s.status==='completed'&&s.conclusion==='success'));
}
