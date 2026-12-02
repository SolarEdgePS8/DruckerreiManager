import assert from 'node:assert/strict';import {simulation} from './native-harness.mjs';
const a=simulation();
const state=JSON.parse(a(`
start(newFounding('Industrie',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();
const x=()=>Career.brief().expansion, cash=()=>g.cash;
assert.equal(Career.progress().skills,65);assert.equal(Career.progress().trophies,97);
Career.decide('industry','card-upgrade');assert.equal(x().cardTier,1);
Career.decide('industry','card-upgrade');assert.equal(x().cardTier,1);
Career.decide('industry','card-toggle');assert(x().cardOn);
const before=cash();book(g,'supplies',-600,g.sites[0]);Career.checkpoint();
assert.equal(cash(),before);assert.equal(x().cardBalance,600);assert.equal(g.total.supplies,-600);assert.equal(g.total.cardDraw,600);
Career.decide('industry','card-part');assert.equal(cash(),before-500);assert.equal(x().cardBalance,100);
Career.decide('industry','card-pay');assert.equal(cash(),before-600);assert.equal(x().paid,1);assert.equal(x().cardBalance,0);
assert.equal(readSave().costs,1850); // deposit plus supplies, not repayment
Career.decide('industry','card-toggle');const prev=cash();
Career.decide('industry','project');assert.equal(x().projectDue,4);assert.equal(cash(),prev-900);
Career.decide('industry','project');assert.equal(cash(),prev-900);
g.t=HOUR*24*3;Career.checkpoint();assert.equal(x().digital,1);assert.equal(x().projectDue,0);
Career.decide('industry','contract');assert(x().contractUntil>=Career.brief().day);assert(Career.costFactor('supplies')<1);
Career.decide('industry','campaign');assert(x().campaignUntil>=Career.brief().day);assert(Career.rivalFactor()<1);
Career.decide('industry','network');assert.equal(x().network,0); // needs two sites
g.t=HOUR*24*4;Career.checkpoint();assert(x().event);const ev=x().event;Career.decide('industry','event-resolve');assert.equal(x().resolved,1);assert.equal(x().event,null);
Career.decide('industry','event-resolve');assert.equal(x().resolved,1);
JSON.stringify(SaveCodec.unpack(readSave()));
`));
simulation(state)(`assert(Career.resume());assert.equal(Career.brief().expansion.digital,1);assert.equal(Career.brief().expansion.paid,1);assert.equal(Career.brief().expansion.resolved,1);assert.equal(Career.brief().trophies.find(t=>t.key==='industry-paperless').earned,true);`);
const invalid=structuredClone(state);invalid.expansion.cardBalance=-1;simulation(invalid)(`assert.equal(Career.brief().expansion.digital,0)`);
console.log('PASS industry cards, non-double-counted repayment, timed digital project, supplier terms, campaign, gated network, events and persistence');
