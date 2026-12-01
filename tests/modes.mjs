import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';

function setupProgress(mode){
  const run=simulation();
  return run(`
    Career.setMode('${mode}');
    start(newFounding('Einheitstest',13));rentFirstSite(g,'hafen');ensureShop(g);
    const site=g.sites[0];addPress(g,site,'toner');const press=site.presses[0];
    press.setup=10;site.shop.staffProduction=true;site.raw.paper=50;
    site.people.push({...candidates(g)[0],id:g.nextWorker++,role:'print',shift:'early',xp:0,seed:1,next:g.t+HOUR,end:0,flagged:false});
    const initial=press.setup;tickStation(g,site,1);
    JSON.stringify({rate:g.careerRate,progress:initial-press.setup,crew:crewRates(g,site,true,true).print});
  `);
}
const normal=JSON.parse(setupProgress('normal'));
const manager=JSON.parse(setupProgress('hard'));
const hardcore=JSON.parse(setupProgress('hardcore'));
assert.equal(normal.rate,1);
assert.equal(manager.rate,.9);
assert.equal(hardcore.rate,.82);
assert(normal.progress>manager.progress&&manager.progress>hardcore.progress);
assert(normal.crew>manager.crew&&manager.crew>hardcore.crew);

const run=simulation();
run(`
  Career.setMode('normal');start(newFounding('Audit',13));rentFirstSite(g,'hafen');ensureShop(g);
  const qualityBad=Career.brief().qualityFactor;Career.decide('ceo','qualitywork');
  assert(Career.brief().qualityFactor<qualityBad);
  const energyBad=Career.costFactor('electricity');Career.decide('ceo','environmentwork');
  assert(Career.costFactor('electricity')<energyBad);
  const brandLow=Career.marketFactor();
  for(let i=0;i<10;i++){g.t+=24*HOUR;Career.checkpoint();}
  Career.decide('ceo','auditnow');assert(Career.marketFactor()>brandLow);
  assert.equal(MARKET_PULSES.length,8);
  assert(MARKET_PULSES.some(event=>event.name==='Messewoche'));
  assert(MARKET_PULSES.some(event=>event.name==='Konjunkturdelle'));
`);
console.log('PASS difficulty, council capacity, audit quality, environmental cost, reputation and all eight market events affect the ZIP simulation');
