import {simulation} from './native-harness.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import './cloud-client.mjs';
import './large-saves.mjs';
import './industry.mjs';
import './industry-balance.mjs';
import './career-economy.mjs';
import '../game/werkstatt/tests/model.cjs';
assert.equal(fs.readFileSync('game/index.html','utf8').replaceAll('werkstatt/',''),fs.readFileSync('game/werkstatt/index.html','utf8'),'ZIP game is the canonical HTML for the release bundle');
const run=simulation();
run(`
start(newFounding('Test',13));assert(rentFirstSite(g,'hafen'));ensureShop(g);Career.checkpoint();
assert.equal(g.cash,8750);Career.decide('ceo','negotiate');
assert.equal(g.cash,8150);assert.equal(readSave().mgmt.trust,95);
Career.decide('ceo','negotiate');assert.equal(g.cash,8150);
Career.decide('biz','loan');assert.equal(g.debt,10000);assert.equal(g.cash,18150);
Career.decide('biz','repay');assert.equal(g.cash,8150);assert.equal(g.debt,0);
`);console.log('PASS unified cash, ledger, wages and loans');

import './dispatch-control.mjs';

import './native-strategy-balance.mjs';

import './operations-depth.mjs';

import './save-safety.mjs';

import './legendary-career.mjs';

import './living-industry.mjs';

import './world-industry.mjs';

import './world-regression.mjs';
