const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = vm.createContext({assert,console});
for(const module of ['model','orders','floorplan'])vm.runInContext(fs.readFileSync(__dirname+'/../src/'+module+'.js','utf8'),context,{filename:module+'.js'});
vm.runInContext(`
for(const seed of [0,1,345,4294967295]){
 for(const location of Object.keys(RENTALS)){
  let g=newFounding("Test",seed);
  assert(rentFirstSite(g,location));
  assert.equal(g.cash,FOUNDING_CAPITAL-RENTALS[location].deposit);
  assert(!rentFirstSite(g,location));
  ensureShop(g);
  let site=g.sites[0];
  const initial=orderAvailable(g,site);
  assert(initial.length);
  const job=newOrder(g,site,initial[0].id,90);
  assert(job);
  assert(!newOrder(g,site,initial[0].id,90));
  const balance=g.cash;
  assert(cancelJob(g,site,job));
  assert(!cancelJob(g,site,job));
  assert(g.cash<balance);
  for(const spec of [...ORDER_SPECS,...EXTRA_PRODUCTS]){
    assert(imposition(spec).up>=1);
    const quote=quoteCustom(g,site,spec.id,150,'Testauftrag',90);
    assert(quote,spec.id);
  }
  g=JSON.parse(JSON.stringify(g));
  ensureShop(g);
  for(let i=0;i<24*30*5;i++)step(g,.2);
  assert(Number.isFinite(g.cash));
  assert(Math.abs(g.t-24*HOUR)<1e-8);
 }
}
console.log('12 Firmengründungen und simulierte Betriebstage, je '+(ORDER_SPECS.length+EXTRA_PRODUCTS.length)+' Produktkalkulationen, Wiederladen und Stornogebühren bestanden.');
`,context);
