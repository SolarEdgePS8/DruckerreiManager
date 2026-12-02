import {simulation} from './native-harness.mjs';
const run=simulation();run(`
Career.setMode('hardcore');start(newFounding('Revision',13));rentFirstSite(g,'west');ensureShop(g);Career.checkpoint();
assert.equal(g.cash,4150);Career.decide('ceo','qualitywork');assert.equal(g.cash,2950);
assert.equal(readSave().mgmt.quality,80);Career.decide('ceo','overtime');assert(readSave().mgmt.overtime);
for(let i=0;i<65;i++){g.t+=24*HOUR;Career.checkpoint();}
let saved=readSave();assert.equal(saved.day,66);assert(saved.mgmt.auditPass+saved.mgmt.auditFail>=6);
assert(saved.mgmt.misses>=3&&saved.mgmt.fired);assert(g.careerEnded);
assert.equal(Career.brief().skills.length,105);assert.equal(Career.brief().trophies.length,129);
`);console.log('PASS native clock, hardcore costs, audit cycle, investor reviews, dismissal, skills and trophies');
