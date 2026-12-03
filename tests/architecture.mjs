import assert from 'node:assert/strict';
import {inspectArchitecture,readSources} from '../scripts/architecture-inventory.mjs';
import {inventory,checkDeclaredGraph,checkExtractedModules} from '../scripts/architecture-contract.mjs';
import {LOAD_ORDER} from '../scripts/load-order.mjs';
const report=inspectArchitecture();assert.equal(report.files.length,LOAD_ORDER.filter(p=>p.startsWith('src/')).length);
const sources=readSources();assert.throws(()=>inventory({...sources,'src/unclassified.js':'const test=1'},LOAD_ORDER),/disagree/);
assert.throws(()=>inventory({...sources,'src/unclassified.js':'const test=1'},[...LOAD_ORDER,'src/unclassified.js']),/Unclassified/);
assert.throws(()=>inventory({...sources,'src/finance/ledger.js':'const x=localStorage'},[...LOAD_ORDER,'src/finance/ledger.js']),/Host API/);
assert.throws(()=>checkExtractedModules([...Object.keys(sources),'src/finance/ledger.js']),/contracts/);
assert(checkDeclaredGraph({a:['b'],b:[]}));
assert.throws(()=>checkDeclaredGraph({a:['b'],b:['a']}),/cycle/);
assert.throws(()=>checkDeclaredGraph({a:['missing']}),/Undeclared/);
assert.equal(inventory({'src/model.js':'const constructor=1;\nconst toString=2;','src/orders.js':'constructor;toString;'},['src/model.js','src/orders.js']).files[1].candidateDependencies.length,1);
console.log('PASS architecture inventory, registration, pure-domain guard and declared dependency cycle checks');

assert(report.files.some(f=>f.file==='src/ui/navigation.js'&&f.clusters.includes('UI')));
assert(report.files.some(f=>f.file==='src/ui/character-view.js'&&f.clusters.includes('UI')));
