import {simulation} from './native-harness.mjs';
// Reproduce the five-region save failure, premature payment, and double pricing.
const saved=simulation()(`
Career.setMode('hardcore');start(newFounding('Audit',13));assert(rentFirstSite(g,'hafen'));ensureShop(g);book(g,'equity',200000);Career.checkpoint();const site=g.sites[0];
for(const id of ['mitte','west','nord','sued']){assert(expand(g,id));ensureShop(g)}
assert.equal(g.sites.length,5);const j=newOrder(g,site,orderAvailable(g,site)[0].id,90);assert(j);const initial=g.cash;assert(!settleInvoice(g,site,j));assert.equal(g.cash,initial);assert.equal(j.phase,'preflight');
assert(!newOrder(g,site,orderAvailable(g,site)[0].id,NaN));assert(!newOrder(g,site,orderAvailable(g,site)[0].id,-100));
const debt=g.debt;Career.decide('business','loan');assert.equal(g.debt,debt+10000);const cash=g.cash;Career.decide('business','repay');assert.equal(g.debt,debt);assert.equal(g.cash,cash-10000);
assert(livingAction(g,site,'enable'));const w=worldState(g);const bad=JSON.parse(JSON.stringify(w));bad.market=[];assert(!validateWorld(bad));bad.market={};bad.halls=[];assert(!validateWorld(bad));site.livingHall=1.9;assert.equal(worldProperty(site),1);delete site.livingHall;
Career.checkpoint();JSON.stringify(SaveCodec.unpack(readSave()))
`);
simulation(JSON.parse(saved))(`assert(Career.resume());assert.equal(g.sites.length,5);assert(g.sites.some(s=>s.id==='sued'));assert(g.sites.some(s=>s.id==='nord'));assert(livingValidate(g.living));assert(Career.checkpoint());`);
console.log('PASS five-region save reload, premature payment rejected, invalid quote rejected, exact credit repayment and world schema checks');

simulation()(`
start(newFounding('Sales audit',13));assert(rentFirstSite(g,'hafen'));ensureShop(g);Career.checkpoint();const site=g.sites[0];
assert(livingAction(g,site,'enable'));livingSite(g,site).rivalShare=85;
const offer=orderAvailable(g,site)[0];assert(offer.starter);assert(!newOrder(g,site,offer.id,100));
const person=hire(g,site,candidates(g)[0].id);assert(person);person.role='sales';person.shift='early';site.shop.autoSales=true;
automaticSales(g,site);assert.equal(site.shop.jobs.length,1);assert.equal(site.shop.jobs[0].spec,offer.id);assert(site.shop.jobs[0].price>0);automaticSales(g,site);assert.equal(site.shop.jobs.length,1);
site.shop.completed=5;assert(worldAction(g,site,'export-ch'));const w=worldState(g),spec=worldForeignOffers(g,site)[0],job=newOrder(g,site,spec.id,90);assert(job);job.phase='invoice';job.invoice=g.t+HOUR;job.delivered=g.t;job.quality={pass:true};
w.market.ch.rate=spec.foreignRate+5;const previous=g.cash;assert(factorInvoice(g,site,job));assert.equal(w.market.ch.orders,1);assert.equal(job.factorFee,moneyRound(job.price*.065));assert(Math.abs(g.cash-previous-job.price+job.factorFee)<.02);assert(!factorInvoice(g,site,job));assert.equal(w.market.ch.orders,1);
Career.checkpoint();const before=g.cash;Career.decide('ceo','report');assert.equal(g.cash,before-500);
`);
console.log('PASS sales automation lower-bid fallback, repeated action guard, FX factoring fee on final invoice and exact board report cost');
