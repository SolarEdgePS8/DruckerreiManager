import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
const seed=JSON.parse(simulation()(`
 start(newFounding('Career goals',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();
 const v=readSave();delete v.careerGoals;v.xp=10000;v.done=30;v.onTime=25;v.revenue=50000;JSON.stringify(v);
`));
const saved=JSON.parse(simulation(seed)(`
 assert(Career.resume());const d=Career.careerGoalsBrief();assert.equal(d.total,47);assert.equal(d.tracks.length,8);assert.equal(d.titles.length,10);assert.equal(d.level,11);assert.equal(d.claimed,0);assert(d.ready>=5);
 const before=Career.productionFactor(),sales=Career.salesFactor(),fixed=Career.costFactor('fixed'),quality=Career.inspectionFactor(),supplies=Career.costFactor('supplies'),cash=g.cash,xp=Career.progress().xp;
 Career.decide('goals','claim-career-2');assert.equal(Career.careerGoalsBrief().claimed,0);
 Career.decide('goals','track-orders-1');assert.equal(Career.careerGoalsBrief().tracked.id,'orders-1');
 Career.decide('goals','claim-orders-1');Career.decide('goals','claim-orders-1');
 assert.equal(Career.careerGoalsBrief().claimed,1);assert(Career.salesFactor()>sales);
 Career.decide('goals','claim-career-1');Career.decide('goals','claim-career-2');Career.decide('goals','claim-career-3');assert(Career.productionFactor()>before);
 Career.decide('goals','claim-finance-1');assert(Career.costFactor('fixed')<fixed);
 Career.decide('goals','claim-quality-1');assert(Career.inspectionFactor()<quality);
 Career.decide('goals','claim-sites-1');assert(Career.costFactor('supplies')<supplies);
 Career.decide('goals','claim-digital-1');assert.equal(Career.careerGoalsBrief().claimed,6);
 assert.equal(g.cash,cash);assert.equal(Career.progress().xp,xp);
 Career.decide('goals','track-orders-2');Career.checkpoint();JSON.stringify(readSave());
`));
simulation(saved)(`
 assert(Career.resume());assert.equal(Career.careerGoalsBrief().claimed,6);assert.equal(Career.careerGoalsBrief().tracked.id,'orders-2');
 const before=Career.salesFactor();Career.decide('goals','claim-orders-1');assert.equal(Career.salesFactor(),before);
 Career.decide('goals','claim-orders-2');assert(Career.salesFactor()>before);
`);
for(const claimed of [['orders-1','orders-1'],['orders-3'],['unknown-1']]){
 const bad=JSON.parse(JSON.stringify(saved));bad.careerGoals.claimed=claimed;
 simulation(bad)(`assert.equal(Career.careerGoalsBrief().claimed,0);assert.match(Career.storageStatus(),/Beschädigter Spielstand/)`);
}
console.log('PASS 47 objectives, 10 titles, 8 tracks, tier gating, real rewards, idempotency, tracking, old save migration and invalid goals rejection');
