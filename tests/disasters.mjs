import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
const seed=JSON.parse(simulation()(`
 start(newFounding('Incident QA',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();JSON.stringify(readSave());
`));
const make=(id)=>{const copy=JSON.parse(JSON.stringify(seed));copy.disaster.active={id,site:'hafen',start:1,due:3,severity:2,customer:'Test customer'};return copy};
const saved=JSON.parse(simulation(make('cyber'))(`
 assert(Career.resume());const site=g.sites[0],d=Career.disasterBrief(),before=g.cash;
 assert.equal(d.active.id,'cyber');assert(Career.disasterBlocked(site,'preflight'));assert(!Career.disasterBlocked(site,'print'));assert(Career.disasterFactor('studio',site)>1);assert.equal(Career.disasterFactor('studio',{id:'west'}),1);
 Career.decide('disaster','resolve');assert.equal(Career.disasterBrief().active,null);assert.equal(Career.disasterBrief().resolved,1);assert(Math.abs(g.cash-(before-d.active.cost))<.021);
 Career.decide('disaster','resolve');assert.equal(Career.disasterBrief().resolved,1);assert.equal(Career.disasterFactor('studio',site),1);
 Career.decide('disaster','prevent-it');assert.equal(Career.disasterBrief().prevention.find(x=>x.id==='it').level,1);
 Career.checkpoint();JSON.stringify(readSave());
`));
simulation(saved)(`assert(Career.resume());assert.equal(Career.disasterBrief().resolved,1);assert.equal(Career.disasterBrief().prevention.find(x=>x.id==='it').level,1);`);
simulation(make('customer'))(`
 assert(Career.resume());const site=g.sites[0];assert(Career.disasterCustomerBlocked(site,'Test customer'));assert(!Career.disasterCustomerBlocked(site,'Other'));
 assert(Career.disasterFactor('sales',site)<1);
 g.t+=2*24*HOUR;Career.checkpoint();assert.equal(Career.disasterBrief().failed,1);assert(Career.disasterBrief().recovery);assert(Career.disasterCustomerBlocked(site,'Test customer'));
 assert(Career.disasterFactor('sales',site)<1);g.t+=5*24*HOUR;Career.checkpoint();assert(!Career.disasterCustomerBlocked(site,'Test customer'));assert.equal(Career.disasterBrief().recovery,null);
`);
simulation(make('material'))(`assert(Career.resume());const site=g.sites[0];assert(Career.costFactor('supplies',site)>Career.costFactor('supplies',{id:'west'}));assert(Career.disasterFactor('delivery',site)>1);`);
simulation(make('complaint'))(`assert(Career.resume());assert(Career.disasterFactor('quality',g.sites[0])>1);`);
simulation(seed)(`
 assert(Career.resume());g.t+=9*24*HOUR;Career.checkpoint();assert(Career.disasterBrief().active);
 const site=g.sites[0],offer=orderAvailable(g,site).find(x=>x.publicOffer);if(offer){const modern={...offer,pricingVersion:2};const old={...offer,publicOffer:false};assert(partnerPrice(g,site,modern)>partnerPrice(g,site,old));}
`);
const invalid=make('unknown');simulation(invalid)(`assert.match(Career.storageStatus(),/Beschädigter Spielstand/)`);
console.log('PASS site emergency holds, customer cooldown, ledger charges, idempotency, prevention, recovery, save validation and revised partner quote');
