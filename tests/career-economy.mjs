import assert from 'node:assert/strict';import {simulation} from './native-harness.mjs';
const seed=JSON.parse(simulation()(`start(newFounding('Karriere',13));rentFirstSite(g,'hafen');ensureShop(g);book(g,'equity',150000);Career.checkpoint();JSON.stringify(readSave())`));
const levels=simulation(seed);
const saved=JSON.parse(levels(`
assert(Career.resume());const site=g.sites[0],job=(copies,title)=>quoteCustom(g,site,'label',copies,title,90);
const small=job(50,'Klein'),big=job(12000,'Gross');assert(small&&big);
for(const j of [small,big]){j.delivered=g.t;j.phase='invoice';j.costs={supplies:Math.round(j.price*.4)}}
assert(Career.orderExperience(big)>Career.orderExperience(small));
const win=Career.orderExperience(big);big.costs={supplies:big.price*2};assert(Career.orderExperience(big)<win);big.costs={supplies:Math.round(big.price*.4)};
const before=Career.progress().xp;settleInvoice(g,site,small);settleInvoice(g,site,big);Career.checkpoint();
const awarded=Career.progress().xp-before;assert.equal(awarded,Career.orderExperience(small)+Career.orderExperience(big));
assert.equal(Career.progress().xpSources.orders,awarded);
Career.checkpoint();assert.equal(Career.progress().xp,before+awarded);
JSON.stringify(SaveCodec.unpack(readSave()))
`));
simulation(saved)(`assert(Career.resume());const before=Career.progress().xp;Career.checkpoint();assert.equal(Career.progress().xp,before);assert.equal(Career.progress().xpSources.orders,before);`);
for(const mode of ['normal','hard','hardcore']){
 const raw=structuredClone(seed);raw.mgmt.mode=mode;raw.xp=400000;delete raw.xpSources;
 const res=JSON.parse(simulation(raw)(`
 assert(Career.resume());const p=()=>Career.progress();const base=Career.productionFactor();assert(p().levelPerk===.05);assert.equal(p().xpSources.legacy,400000);
 const initial=p().points;
 for(let pass=0;pass<30;pass++)for(const a of Career.brief().skills)if(a.enabled)Career.decide('skill',a.key);
 assert.equal(p().ranks,525);assert.equal(p().points,initial-p().totalCost);assert(p().points>=0);
 const rate=Career.productionFactor();assert(rate>=base&&rate<=2.4);assert(Career.inspectionFactor()>=.65);assert(Career.studioBonus('preflight')>=.25);
 const before=p().xp;Career.checkpoint();assert.equal(p().xp,before);
 JSON.stringify({mode:'${mode}',base,rate,spent:p().spent,max:p().totalCost,points:p().points,level:p().level})
 `));console.log('PASS full 525-rank graph and bounds '+JSON.stringify(res));
}
console.log('PASS real invoice XP, size and margin weighting, no double XP, reload, legacy migration and all skill paths');
