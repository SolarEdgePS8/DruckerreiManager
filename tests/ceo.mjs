import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const js=readFileSync(new URL("../game/index.html",import.meta.url),"utf8").split("<script>")[1].split("</script>")[0];
const nodes={};let stored=null;const document={getElementById(id){return nodes[id]??={style:{},addEventListener(){},replaceChildren(){},innerHTML:"",textContent:""}},createElement(){return {textContent:""}}};
const localStorage={getItem(){return stored},setItem(k,v){stored=v}};
const checks=`
let result=[];function check(n,v){if(!v)throw Error(n);result.push(n)}
function resetMode(mode){s=initial(mode);generate()}
check("normal baseline",s.cash===45000&&difficulty().cap===1);resetMode("hard");check("manager difficulty",s.cash===36000&&difficulty().cost===1.12);resetMode("hardcore");check("hardcore difficulty",s.cash===28000&&difficulty().audit===82);
resetMode("normal");let cash=s.cash;check("negotiation",ceoAction("negotiate")&&s.mgmt.trust===95&&s.cash===cash-600&&!ceoAction("negotiate"));
check("wages",ceoAction("wageup")&&s.mgmt.wage===2&&!ceoAction("wagedown"));let c=cap(0);check("overtime",ceoAction("overtime")&&cap(0)>c&&!ceoAction("overtime"));
s.mgmt.fatigue=70;check("recovery",ceoAction("restday")&&s.mgmt.fatigue===40&&s.mgmt.rest===1);
resetMode("hard");s.day=7;s.mgmt.trust=5;managementDay(false);check("strike",s.mgmt.strike>0);c=cap(0);s.mgmt.trust=40;check("settle strike",ceoAction("negotiate")&&s.mgmt.strike===0&&cap(0)>c);
resetMode("normal");s.staff=6;check("layoff",ceoAction("layoff")&&s.staff===5&&s.mgmt.trust===53);
resetMode("normal");s.mgmt.fatigue=0;s.mgmt.quality=80;check("audit pass",runAudit()&&s.mgmt.auditPass===1&&s.mgmt.certificate===1);s.mgmt.safety=20;cash=s.cash;check("audit fail",!runAudit()&&s.mgmt.auditFail===1&&s.cash<cash&&s.mgmt.certificate===0);
resetMode("normal");s.rep=20;cash=s.cash;check("equity funding",ceoAction("investor")&&s.mgmt.equity===15&&s.cash===cash+35000);check("buyback",ceoAction("buyback")&&s.mgmt.equity===0&&s.cash===cash-10000);
resetMode("normal");s.mgmt.crisis=0;s.mgmt.crisisDue=4;cash=s.cash;check("resolve crisis",ceoAction("resolvecrisis")&&s.mgmt.resolved===1&&s.mgmt.crisis===-1&&s.cash===cash-2200);
s.mgmt.crisis=1;s.mgmt.crisisDue=2;s.day=2;cash=s.cash;managementDay(false);check("crisis deadline",s.mgmt.ignored===1&&s.mgmt.crisis===-1&&s.cash===cash-3900);
resetMode("hardcore");s.cash=1e7;s.day=14;s.mgmt.misses=2;s.mgmt.board=20;managementDay(false);check("CEO dismissal",s.mgmt.fired);let day=s.day;advance();check("dismissed cannot advance",s.day===day&&!businessAction("loan")&&!ceoAction("report"));
resetMode("normal");s.mgmt.equity=15;s.mgmt.rounds=1;s.mgmt.quality=80;s.day=14;s.done=5;s.revenue=20000;s.costs=5000;cash=s.cash;managementDay(false);check("dividend",s.cash===cash-2250&&s.mgmt.misses===0);
let raw=JSON.parse(JSON.stringify(s));check("CEO save",normalize(raw).mgmt.equity===15);delete raw.mgmt;check("legacy save",normalize(raw).mgmt.mode==="normal"&&normalize(raw).mgmt.baseDone===raw.done);let bad={...s,mgmt:{...s.mgmt,equity:99}};let rejected=false;try{normalize(bad)}catch{rejected=true}check("invalid CEO save rejected",rejected);
resetMode("normal");s.cash=1e7;for(let i=0;i<365;i++){if(s.jobs.length<3&&s.offers.length)accept(s.offers[0].id);advance();normalize(s)}check("365-day CEO stress",s.day===366&&s.mgmt.auditPass+s.mgmt.auditFail>10&&s.mgmt.ignored>0);
return result;
`;
const results=new Function("document","localStorage",js+checks)(document,localStorage);assert.equal(results.length,23);console.log(results.map(x=>"PASS "+x).join("\n"));
