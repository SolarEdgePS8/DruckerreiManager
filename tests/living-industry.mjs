import {simulation} from './native-harness.mjs';
const saved=simulation()(`
start(newFounding('Living',13));assert(rentFirstSite(g,'hafen'));ensureShop(g);Career.checkpoint();const site=g.sites[0];
assert.equal(g.living,undefined);assert.equal(livingEnergy(g,site),1);assert(livingAction(g,site,'enable'));assert(!livingAction(g,site,'enable'));const state=livingSite(g,site);
const initial=g.cash;assert(livingAction(g,site,'pv'));assert.equal(g.cash,initial-1800);assert.equal(livingEnergy(g,site),.9);
const cash=g.cash;book(g,'electricity',-100,site);assert(Math.abs(g.cash-cash+90)<.01);
assert(livingAction(g,site,'security'));const old=Career.productionFactor();assert(livingAction(g,site,'research'));assert(Career.productionFactor()>old);
const staff=hire(g,site,candidates(g)[0].id);assert(staff);const wage=hourlyWage(staff);staff.livingOffer=sameDay(g.t)+2;assert(livingRetention(g,site,staff,true));assert.equal(hourlyWage(staff),wage+.5);assert(!livingRetention(g,site,staff,true));staff.livingSickUntil=g.t+HOUR;assert.equal(available(g,staff),0);assert(personalControlBlock(g,staff));g.t+=HOUR;assert(available(g,staff)>0);
const first=newOrder(g,site,orderAvailable(g,site)[0].id,90);assert(first);first.delivered=g.t;first.quality={pass:true};first.phase='invoice';assert(settleInvoice(g,site,first));assert.equal(g.living.weekPaid,1);assert(!settleInvoice(g,site,first));assert.equal(g.living.weekPaid,1);
site.shop.completed=3;assert(livingAction(g,site,'contract'));const tender=livingTender(g,site);assert(tender);assert(orderAvailable(g,site).some(x=>x.id===tender.id));assert(newOrder(g,site,tender.id,90));assert(!livingTender(g,site));
const rate=Career.inspectionFactor();assert(livingAction(g,site,'cert'));assert(Career.inspectionFactor()<rate);
g.living.weekPaid=2;g.living.weekClean=2;g.t=7*24*HOUR;livingDay(g);assert.equal(g.living.medals,1);livingDay(g);assert.equal(g.living.medals,1);
assert(livingValidate(g.living));Career.checkpoint();JSON.stringify(SaveCodec.unpack(readSave()))
`);
simulation(JSON.parse(saved))(`assert(Career.resume());assert.equal(g.living.medals,1);assert.equal(livingSite(g,g.sites[0]).pv,1);assert(livingValidate(g.living));`);
console.log('PASS Living Industry: real energy ledger, research capacity, quality, sick leave, paid tender, challenge reward, idempotency and save migration');
