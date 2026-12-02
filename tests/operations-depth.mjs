import {simulation} from './native-harness.mjs';
const seed=JSON.parse(simulation()(`
start(newFounding('Operations',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();const site=g.sites[0];
const cash=g.cash,q=supplierQuote(g,site,'gloss135','economy');assert(q.actual<supplierQuote(g,site,'gloss135','express').actual);
assert(orderSupplies(g,site,'gloss135','economy'));assert.equal(site.shop.stock.gloss135,undefined);assert.equal(inboundReserved(site,'Bogen'),q.qty);assert(Math.abs(g.cash-(cash-q.actual))<.011);
g.t=q.due-.1;supplierTick(g,site);assert.equal(site.shop.stock.gloss135,undefined);
g.t=q.due;supplierTick(g,site);assert.equal(site.shop.stock.gloss135.qty,q.qty);assert.equal(site.shop.stock.gloss135.value,q.actual);assert.equal(inboundReserved(site,'Bogen'),0);supplierTick(g,site);assert.equal(site.shop.stock.gloss135.qty,q.qty);
g.t=0;const person=hire(g,site,candidates(g)[0].id);assert(person);person.role='prepress';person.shift='early';const old=learnedSkill(person,'prepress');assert(trainEmployee(g,site,person,'prepress'));assert.equal(available(g,person),0);assert(!trainEmployee(g,site,person,'prepress'));g.t=person.training.until;staffTrainingTick(g,site);assert.equal(learnedSkill(person,'prepress'),old+1);assert(!person.training);
const job=newOrder(g,site,orderAvailable(g,site)[0].id,90);assert(job);job.quality={pass:true};job.phase='invoice';job.delivered=g.t;assert(settleInvoice(g,site,job));assert(!settleInvoice(g,site,job));const customer=customerHistory(site,BY_ORDER[job.spec].client);assert.equal(customer.orders,1);assert.equal(customer.revenue,job.price);assert(orderSupplies(g,site,'gloss135','standard'));Career.checkpoint();JSON.stringify(SaveCodec.unpack(readSave()))
`));
simulation(seed)(`assert(Career.resume());const site=g.sites[0];assert.equal(pendingSupplies(site).length,1);const q=pendingSupplies(site)[0],old=remainingStock(site,q.sku);g.t=q.due;supplierTick(g,site);assert.equal(remainingStock(site,q.sku),old+q.qty);assert.equal(site.shop.customers.length,1);`);
console.log('PASS timed supplier orders, paid stock valuation, reserved capacity, no duplicate arrival, employee training availability and skill, customer ledger and save reload');
