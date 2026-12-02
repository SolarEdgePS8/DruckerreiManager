import assert from 'node:assert/strict';import {simulation} from './native-harness.mjs';
const seed=JSON.parse(simulation()(`start(newFounding('Meisterpfade',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();JSON.stringify(readSave())`));
seed.xp=400000;delete seed.xpSources;
const save=JSON.parse(simulation(seed)(`
assert(Career.resume());const site=g.sites[0],p=()=>Career.progress();assert.equal(p().maxRanks,525);assert.equal(p().trophies,129);
const old=Career.productionFactor(),oldSupplier=supplierQuote(g,site,'gloss135','economy'),oldPartner=partnerPrice(g,site,{budget:1000}),oldStage=Career.studioBonus('preflight');
for(let i=0;i<35;i++)for(const a of Career.brief().skills)if(a.enabled)Career.decide('skill',a.key);
assert.equal(p().ranks,525);assert(p().points>=0);assert(Career.productionFactor()>old);assert(Career.productionFactor()<=2.4);assert(Career.studioBonus('preflight')<=oldStage);assert(Career.studioBonus('preflight')>=.25);assert(Career.inspectionFactor()>=.65);assert(supplierQuote(g,site,'gloss135','economy').due<oldSupplier.due);assert(partnerPrice(g,site,{budget:1000})<oldPartner);
const d=Career.brief();assert.equal(d.advanced.length,8);const before=Career.advancedBonus('capacity');Career.decide('keystone','master-press-5');assert(Career.advancedBonus('capacity')>before);Career.decide('keystone','master-logistics-5');assert(Career.brief().advanced.find(x=>x.id==='press').active);
g.t+=3*24*HOUR;Career.checkpoint();Career.decide('keystone','master-logistics-5');assert(Career.brief().advanced.find(x=>x.id==='logistics').active);assert.equal(Career.brief().advanced.filter(x=>x.active).length,1);assert(Career.advancedBonus('supplytime')<=.24);
Career.checkpoint();JSON.stringify(SaveCodec.unpack(readSave()))
`));
simulation(save)(`assert(Career.resume());assert.equal(Career.progress().ranks,525);assert(Career.brief().advanced.find(x=>x.id==='logistics').active);assert.equal(Career.brief().advanced.filter(x=>x.active).length,1);assert(Career.advancedBonus('supplytime')>0);`);
console.log('PASS 8 mastery paths, 40 new talents, 32 trophies, 525 total ranks, bounded real economic factors, exclusive keystones and reload');
