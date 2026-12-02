// Compatibility entry point: safe, explicit PR integration, no release API gates.
import {execFileSync} from 'node:child_process';
const repo='SolarEdgePS8/DruckerreiManager';
const [number,flag,...extra]=process.argv.slice(2);
if(!/^[1-9][0-9]*$/.test(number||'')||extra.length||(flag&&!['--apply','--owner-apply'].includes(flag)))throw Error('Usage: node scripts/merge-reviewed-pr.mjs <PR> [--apply]');
const get=endpoint=>JSON.parse(execFileSync('gh',['api',endpoint],{encoding:'utf8',maxBuffer:10*1024*1024}));
const prefix='repos/'+repo,main=()=>get(prefix+'/git/ref/heads/main').object.sha,pull=()=>get(prefix+'/pulls/'+number);
const base=main(),pr=pull();
if(pr.state!=='open'||pr.draft||pr.mergeable!==true||pr.base.ref!=='main'||pr.head.repo.full_name!==repo)throw Error('PR must be open, ready, mergeable and target private main');
const head=pr.head.sha,comparison=get(prefix+'/compare/'+base+'...'+head);
if(comparison.behind_by!==0||comparison.ahead_by<1)throw Error('Integrate latest main first');
console.log('PASS merge preflight '+JSON.stringify({number,base,head}));
if(!flag){console.log('Dry run. --apply integrates; full CI gates public deployment.');process.exit(0);}
if(flag==='--owner-apply'&&String(get('user').login).toLowerCase()!=='solaredgeps8')throw Error('Owner login required');
const fresh=pull();
if(main()!==base||fresh.head.sha!==head||fresh.state!=='open'||fresh.draft||fresh.mergeable!==true)throw Error('PR or main changed');
execFileSync('gh',['pr','merge',number,'--repo',repo,'--squash','--match-head-commit',head],{stdio:'inherit'});
const merged=pull();
if(!merged.merged||!merged.merge_commit_sha)throw Error('Merge not confirmed');
console.log('MERGED '+merged.merge_commit_sha+'; LIVE only after automatic release and live smoke succeed.');
