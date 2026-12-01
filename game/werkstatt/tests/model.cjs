const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const context = vm.createContext({assert,console});
for(const module of ['model','studio','orders','floorplan'])vm.runInContext(fs.readFileSync(__dirname+'/../src/'+module+'.js','utf8'),context,{filename:module+'.js'});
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
vm.runInContext(`
const company=newFounding("Studio",13);rentFirstSite(company,"hafen");ensureShop(company);
const studioSite=company.sites[0],state=studioState(studioSite);
for(let index=0;index<9;index++){
 const offer=studioRow(company,studioSite),before=company.cash,slow=index===2;
 assert(studioStart(company,studioSite,slow?1:0));
 assert(!studioStart(company,studioSite,0));
 company.t=state.active.end-.1;studioTick(company,studioSite);assert.equal(state.completed,index);
 company.t+=.1;studioTick(company,studioSite);assert.equal(state.completed,index+1);
 assert.equal(company.cash,before-(slow?55:145)+Math.round(offer.fee*(slow?.65:1)));
 studioTick(company,studioSite);assert.equal(state.completed,index+1);
}
assert.equal(state.late,1);
for(const key of Object.keys(STUDIO_TRACKS))for(let level=0;level<3;level++)assert(studioTrain(company,studioSite,key));
assert(!studioTrain(company,studioSite,"esko"));
company.t+=20*HOUR;studioTick(company,studioSite);
if(!state.event){company.t=state.nextEvent;studioTick(company,studioSite);}
assert(resolveStudioEvent(company,studioSite));assert(!resolveStudioEvent(company,studioSite));
company.t=state.nextEvent;studioTick(company,studioSite);company.t=state.event.until;studioTick(company,studioSite);
assert.equal(studioFactor(studioSite,'proof',company.t),.7*1.25);
assert.equal(studioFactor(studioSite,'proof',state.slowUntil),.7);
console.log("PASS nine commissions, margins, late fee, training, emergency handling and production effects");
`,context);
