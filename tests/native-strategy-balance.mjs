import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
// Actual workshop time, jobs, payments, staff and fixed costs. No XP or money injected.
const horizon=Number(process.env.BALANCE_DAYS||30);
assert(Number.isInteger(horizon)&&horizon>=1&&horizon<=365);
const seeds=(process.env.BALANCE_SEEDS||'13').split(',').map(Number);
const metrics=[];
const modes=(process.env.BALANCE_MODES||'normal,hard,hardcore').split(',');const policies=(process.env.BALANCE_POLICIES||'deadline,value,short').split(',');assert(modes.every(x=>['normal','hard','hardcore'].includes(x))&&policies.every(x=>['deadline','value','short'].includes(x)));
for(const seed of seeds)for(const mode of modes)for(const policy of policies){
 const run=simulation();
 const raw=JSON.parse(run(`
 Career.setMode('${mode}');start(newFounding('Balancing',${seed}));assert(rentFirstSite(g,'hafen'));ensureShop(g);
 g.founderAssistance=true;g.founderSchedule=true;g.playerDispatch=false;
 const site=g.sites[0];site.shop.staffProduction=true;site.shop.autoSales=false;site.shop.idleRoute='partner';
 assert(setDispatchPolicy(site,'${policy}'));
 const initial=g.cash;
 const living=${process.env.BALANCE_LIVING==='1'};if(living)assert(livingAction(g,site,'enable'));
 const limit=overdraftLimit(g);assert(interest(g,-1e9)===interest(g,-limit));assert(interest({...g,debt:10000},0)<.16);
 for(const role of ['supervisor','prepress']){const p=hire(g,site,candidates(g)[0].id);assert(p);p.role=role;p.shift='early';}
 Career.checkpoint();
 let day=sameDay(g.t),last=-1,minimum=g.cash,stopped=null;
 const daily=[];
 for(let i=0;i<${horizon}*24*6;i++){
   if(g.careerEnded){stopped='dismissed';break}
   const hour=currentHour(g);
   if(hour!==last){
     last=hour;
     if(hour%2===0&&founderHours(g).here&&spendingRoom(g)>350){
       const active=site.shop.jobs.filter(activeDispatch);
       if(active.length<2){
         const offers=orderAvailable(g,site).filter(o=>partnerOrderBudget(g,site,o).required+300<spendingRoom(g));
         const score=o=>'${policy}'==='value'?-o.budget:'${policy}'==='short'?o.copies:o.hours;
         offers.sort((a,b)=>score(a)-score(b)||a.id.localeCompare(b.id));
         if(offers.length)newOrder(g,site,offers[0].id,90);
       }
     }
   }
   step(g,HOUR/6);
   minimum=Math.min(minimum,g.cash);
   if(sameDay(g.t)!==day){
     day=sameDay(g.t);Career.checkpoint();const s=SaveCodec.unpack(readSave()),m=s.mgmt;
     const choose=(group,k)=>Career.decide(group,k);
     if(living){for(const p of [...site.people])if(p.livingOffer>=day)livingRetention(g,site,p,true);if(site.people.length<2&&g.cash>1500){const p=hire(g,site,candidates(g)[0].id);if(p){p.role=site.people.some(x=>x!==p&&x.role==='prepress')?'supervisor':'prepress';p.shift='early';}}}
     if(living&&g.cash>12000&&day%14===0){const action=['export-ch','hall','export-gb','review-0','takeover-0','season-prestige'].find(k=>worldActions(g,site).some(a=>a.key===k&&a.enabled));if(action)worldAction(g,site,action);}
     if(living&&g.cash>7000&&day%7===0){const options=livingActions(g,site);const action=['security','contract','pv','research','cert'].find(k=>options.some(a=>a.key===k&&a.enabled));if(action)livingAction(g,site,action);}
     const emergency=Career.disasterBrief();if(emergency.active?.enabled&&g.cash>emergency.active.cost+700)choose('disaster','resolve');
     if(living&&g.cash>8000&&day%14===0){const prevention=emergency.prevention.find(p=>p.enabled);if(prevention)choose('disaster','prevent-'+prevention.id);}
     if(g.cash>1600&&m.crisis>=0)choose('ceo','resolvecrisis');
     if(g.cash>1400&&m.fatigue>55)choose('ceo','restday');
     if(g.cash>2000&&m.trust<45)choose('ceo','negotiate');
     if(g.cash>4500&&m.quality<75)choose('ceo','qualitywork');
     if(g.cash>4500&&m.safety<75)choose('ceo','safetywork');
     if(g.cash>4500&&m.environment<75)choose('ceo','environmentwork');
     const d=Career.brief();if(d.expansion.event&&g.cash>1500)choose('industry','event-resolve');
     const next=['lean','buy','preflight-specialist','people','maint','setup','proof-expert','quality','sales','cost'].map(id=>d.skills.find(a=>a.key===id)).find(a=>a?.enabled&&a.rank===0);
     if(next)choose('skill',next.key);
     if([30,90,365].includes(day-1))daily.push({day:day-1,cash:g.cash,xp:Career.progress().xp,paid:site.shop.jobs.filter(j=>j.phase==='paid').length});
   }
   if(!Number.isFinite(g.cash))throw Error('Non-finite cash');
 }
 Career.checkpoint();
 const s=SaveCodec.unpack(readSave()),paid=site.shop.jobs.filter(j=>j.phase==='paid'),sla=paid.filter(j=>j.serviceResult);
 assert(Math.abs(g.cash-Object.values(g.total).reduce((a,b)=>a+b,0))<.021,'cash reconciles to ledger');
 assert.equal(Object.values(s.xpSources).reduce((a,b)=>a+b,0),s.xp);
 assert.equal(s.done,paid.length);
 if(living)assert(livingValidate(g.living));
 const summary={living,staff:site.people.length,exportOrders:Object.values(worldState(g)?.market??{}).reduce((n,x)=>n+x.orders,0),subsidiaries:worldState(g)?.firms.filter(x=>x.owned).length??0,medals:g.living?.medals??0,mode:'${mode}',policy:'${policy}',seed:${seed},days:Math.round(g.t/(24*HOUR)*100)/100,stopped,initial,cash:g.cash,minimum,paid:paid.length,onTime:paid.filter(j=>j.delivered<=j.due).length,xp:s.xp,level:Career.progress().level,ranks:Career.progress().ranks,profit:operatingResult(g),fatigue:s.mgmt.fatigue,trust:s.mgmt.trust,auditPass:s.mgmt.auditPass,auditFail:s.mgmt.auditFail,sla:sla.length,slaMet:sla.filter(j=>j.serviceResult.success).length,incidents:s.disaster.resolved+s.disaster.failed,incidentsResolved:s.disaster.resolved,incidentCosts:s.disaster.loss,daily};
 JSON.stringify({summary,state:s})
 `));
 assert(raw.summary.paid>0,'strategy must complete actual orders');
 assert(raw.summary.minimum>-(horizon*2500+10000),'unbounded debt spiral');
 simulation(raw.state)(`assert(Career.resume());const xp=Career.progress().xp;Career.checkpoint();assert.equal(Career.progress().xp,xp);`);
 metrics.push(raw.summary);console.log('NATIVE_BALANCE '+JSON.stringify(raw.summary));
}
console.log('PASS '+metrics.length+' native strategy trajectories; finite balances, cash reconciliation, paid jobs, XP source reconciliation and reload. Economic outcomes are diagnostics, not pass/fail viability thresholds.');
