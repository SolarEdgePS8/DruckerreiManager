import assert from 'node:assert/strict';
import fs from 'node:fs';
import {simulation} from './native-harness.mjs';
const original=JSON.parse(fs.readFileSync(new URL('./fixtures/original-zip-save.json',import.meta.url),'utf8'));
const run=simulation();
const migrated=run('Career.decodeImport('+JSON.stringify(original)+')');
assert.equal(migrated.cash,8750);assert.equal(JSON.stringify(migrated.workshop),JSON.stringify(original.slots[0].game));
const r=simulation(migrated);r(`assert(Career.resume());assert.equal(g.cash,8750);assert.equal(g.sites[0].shop.jobs.length,1);assert.equal(g.shop.templates['lead-13-hafen-0-cafe'].copies,500);assert(Career.checkpoint());const stable=rawSave();failWrites(true);g.cash-=100;assert.equal(Career.checkpoint(),false);assert.equal(rawSave(),stable);failWrites(false);assert(Career.checkpoint());const external=rawSave()+' ';writeExternal(external);g.cash-=100;assert.equal(Career.checkpoint(),false);assert.equal(rawSave(),external);`);
console.log('PASS actual original ZIP fixture: native workshop, cash, job, templates, reload, quota and local conflict protection');
