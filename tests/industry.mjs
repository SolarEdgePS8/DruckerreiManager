import assert from 'node:assert/strict';import {simulation} from './native-harness.mjs';
const a=simulation();
const state=JSON.parse(a(`
start(newFounding('Industrie',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();
const x=()=>Career.brief().expansion, cash=()=>g.cash;
assert.equal(Career.progress().skills,105);assert.equal(Career.progress().trophies,129);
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

const overdue=simulation();
overdue(`
 start(newFounding('Fälligkeit',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();
 const e=()=>Career.brief().expansion;
 Career.decide('industry','card-upgrade');Career.decide('industry','card-toggle');
 book(g,'supplies',-2200,g.sites[0]);Career.checkpoint();assert.equal(e().cardBalance,2000);assert.equal(g.total.supplies,-2200);
 const old=g.total.cardInterest||0;g.t=HOUR*24*31;Career.checkpoint();
 assert.equal(e().late,1);assert.equal(e().cardOn,false);assert(g.total.cardInterest<old);assert.equal(e().cardBalance,2000);
 Career.checkpoint();assert.equal(e().late,1);
`);
const rich=simulation();const saved=JSON.parse(rich(`
 start(newFounding('Testgruppe',13));rentFirstSite(g,'hafen');ensureShop(g);book(g,'equity',200000);Career.checkpoint();
 const v=SaveCodec.unpack(readSave());v.xp=50000;JSON.stringify(v)
`));
simulation(saved)(`
 assert(Career.resume());const e=()=>Career.brief().expansion;
 Career.decide('skill','buy');Career.decide('skill','card-control');Career.decide('industry','card-upgrade');assert.equal(e().cardLimit,2200);
 const site=g.sites[0];for(let i=0;i<2;i++){const p=candidates(g)[0];assert(hire(g,site,p.id));}
 Career.checkpoint();const trust=Career.brief().trust;Career.decide('industry','team');assert.equal(e().meetings,1);assert(Career.brief().trust>trust);Career.decide('industry','team');assert.equal(e().meetings,1);
 Career.decide('industry','mentor');assert.equal(e().mentors,1);assert(site.people.some(p=>Object.values(p.memory.skills).some(v=>v>=8)));
 assert(expand(g,'mitte'));ensureShop(g);Career.checkpoint();Career.decide('industry','network');assert.equal(e().network,1);assert(Career.costFactor('freight')<1);
 assert(expand(g,'west'));ensureShop(g);Career.checkpoint();Career.decide('industry','network');assert.equal(e().network,2);
 for(let i=0;i<6;i++){Career.decide('industry','project');assert(e().projectDue);g.t+=HOUR*24*10;Career.checkpoint();assert.equal(e().digital,i+1);}
 assert(Career.productionFactor()>0);assert.equal(e().projects.every(p=>p.status==='done'),true);
`);
console.log('PASS card cap, overdue interest, one-time credit penalty, skill effect, real staff mentoring, site-network upgrades and all six projects');
