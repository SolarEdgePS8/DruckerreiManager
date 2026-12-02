import assert from 'node:assert/strict';import {simulation} from './native-harness.mjs';
// Actual workshop APIs, not just displayed values. Compare deterministic cloned states.
const make=(mode='normal')=>JSON.parse(simulation()(`
 Career.setMode('${mode}');start(newFounding('Balance',13));rentFirstSite(g,'hafen');ensureShop(g);book(g,'equity',150000);Career.checkpoint();JSON.stringify(SaveCodec.unpack(readSave()))
`));
for(const mode of ['normal','hard','hardcore']){
 const base=make(mode);
 const measure=raw=>JSON.parse(simulation(raw)(`
 assert(Career.resume());const site=g.sites[0],job=quoteCustom(g,site,'label',500,'Balance',90);assert(job);
 const before=g.cash,prior=g.total.supplies||0;assert(buySheetStock(g,site,job));Career.checkpoint();
 const stock=site.shop.stock[BY_ORDER[job.spec].stock];const expense=-(g.total.supplies-prior);
 assert(Math.abs(stock.value-expense)<.011);
 JSON.stringify({expense,cash:before-g.cash,rate:Career.productionFactor(),quality:Career.inspectionFactor(),preflight:Career.studioBonus('preflight'),wear:Career.wearFactor(),rival:Career.rivalFactor()})
 `));
 const enriched=structuredClone(base);Object.assign(enriched.expansion,{digital:6,contractUntil:30,network:0,campaignUntil:7});
 const plain=measure(base),better=measure(enriched);
 assert(better.expense<plain.expense);assert(better.rate>plain.rate);assert(better.quality<plain.quality);assert(better.preflight<plain.preflight);assert(better.wear<plain.wear);assert(better.rival<plain.rival);
 assert(better.rate<=2.4);assert(better.quality>=.65);assert(better.preflight>=.25);
 console.log('PASS '+mode+' native stock valuation, cost, capacity, quality, preflight, wear and competition '+JSON.stringify({plain,better}));
}
simulation(make())(`
 assert(Career.resume());const e=()=>Career.brief().expansion;
 Career.decide('industry','card-upgrade');Career.decide('industry','card-toggle');
 for(let i=0;i<20;i++){book(g,'supplies',-200,g.sites[0]);Career.checkpoint();Career.decide('industry','card-pay');}
 assert.equal(e().paid,1);assert.equal(e().cardTier,1);Career.decide('industry','card-upgrade');assert.equal(e().cardTier,1);
 assert.equal(e().cardBalance,0);assert.equal(g.total.cardDraw+g.total.cardRepay,0);
`);
const hard=make('hard');hard.mgmt.fatigue=95;hard.mgmt.trust=10;
simulation(hard)(`
 assert(Career.resume());Career.decide('industry','project');const first=Career.brief().expansion.projectDue;assert(first);
 g.t=HOUR*24*(first-1);Career.checkpoint();assert.equal(Career.brief().expansion.projectFailures,1);
 assert.equal(Career.brief().expansion.digital,0);
 g.t+=HOUR*24*2;Career.checkpoint();assert.equal(Career.brief().expansion.digital,1);
`);
const incident=make();Object.assign(incident.expansion,{event:3,eventDue:2});
simulation(incident)(`
 assert(Career.resume());const before=Career.studioBonus('preflight');Career.decide('industry','event-ignore');assert(Career.studioBonus('preflight')>before);
 g.t+=HOUR*24*4;Career.checkpoint();assert.equal(Career.studioBonus('preflight'),before);
`);
console.log('PASS repeated same-day card payments cannot farm credit rating; project rollout delay and timed incident effect');
