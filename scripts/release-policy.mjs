// A release is authorized by GitHub repository permissions and a current-main
// event. No historical PR review, commit association or workflow lookup.
export const REPO='SolarEdgePS8/DruckerreiManager';
export const OWNER='solaredgeps8';
export function validateReleaseSource({repo,ref,source,currentMain,event,requestedSource='',commentAuthor='',commentBody='',isPullRequest=false}){
 const require=(ok,why)=>{if(!ok)throw Error(why)};
 require(repo===REPO,'Wrong repository');
 require(ref==='refs/heads/main','Only main can publish');
 require(/^[a-f0-9]{40}$/.test(source||'')&&source===currentMain,'Source is not current main');
 require(['push','workflow_dispatch','issue_comment'].includes(event),'Unsupported release trigger');
 if(event==='workflow_dispatch'&&requestedSource)require(requestedSource===source,'Requested SHA does not match main');
 if(event==='issue_comment'){
  require(isPullRequest&&String(commentAuthor).toLowerCase()===OWNER,'Only owner PR comment can request release');
  require(commentBody==='/publish '+source,'Comment must name exact main SHA');
 }
 return {source,trigger:event};
}
