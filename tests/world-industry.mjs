import {simulation} from './native-harness.mjs';
const saved=simulation()(`
start(newFounding('World',13));assert(rentFirstSite(g,'hafen'));ensureShop(g);Career.checkpoint();const site=g.sites[0];assert(livingAction(g,site,'enable'));const w=worldState(g);
site.shop.completed=5;const before=g.cash;assert(worldAction(g,site,'export-ch'));assert.equal(g.cash,before-1200);assert(!worldAction(g,site,'export-ch'));
const spec=worldForeignOffers(g,site)[0];assert(spec.foreignMarket==='ch');const j=newOrder(g,site,spec.id,90);assert(j);j.phase='invoice';j.delivered=g.t;j.quality={pass:true};w.market.ch.rate=spec.foreignRate+5;const quoted=j.price;assert(settleInvoice(g,site,j));assert(j.price>quoted);assert.equal(w.market.ch.orders,1);const paid=j.price;assert(!settleInvoice(g,site,j));assert.equal(j.price,paid);assert.equal(w.season.paid,1);
const cap=capacity(site,'raw');assert(worldAction(g,site,'hall'));assert.equal(capacity(site,'raw'),cap);g.t=3*24*HOUR;worldDay(g);assert.equal(capacity(site,'raw'),cap+12);assert.equal(worldProperty(site),1);
assert(worldAction(g,site,'review-0'));assert(worldAction(g,site,'takeover-0'));assert(w.firms[0].owned);assert(!worldAction(g,site,'takeover-0'));
const income=g.total.contract||0,expense=g.total.overhead||0;g.t=6*24*HOUR;worldDay(g);assert((g.total.contract||0)>income);assert((g.total.overhead||0)<expense);assert(w.firms[0].revenue>0);const once=g.cash;worldDay(g);assert.equal(g.cash,once);
w.season.paid=14;w.season.clean=12;g.t=28*24*HOUR;worldDay(g);assert.equal(w.season.completed,1);assert(worldAction(g,site,'season-prestige'));assert.equal(worldPrestige(g),1.01);assert(!worldAction(g,site,'season-prestige'));
assert(validateWorld(w));assert(livingValidate(g.living));Career.checkpoint();JSON.stringify(SaveCodec.unpack(readSave()))
`);
simulation(JSON.parse(saved))(`assert(Career.resume());assert(worldState(g).firms[0].owned);assert.equal(worldProperty(g.sites[0]),1);assert.equal(worldState(g).season.prestige,1);assert(validateWorld(worldState(g)));const copy=JSON.parse(JSON.stringify(g.living));copy.world.firms[0].price=999;assert(!livingValidate(copy));`);
console.log('PASS world: foreign currency invoice and no duplicate settlement, timed property expansion, subsidiary income and costs, season prestige, save reload and validation');
