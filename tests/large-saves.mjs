import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../game/werkstatt/src/career.js',import.meta.url),'utf8').split('// SAVE CODEC START')[1].split('// SAVE CODEC END')[0];
const codec=new Function(source+'\nreturn SaveCodec;')();
const fixture=simulation()(`
 start(newFounding('Langzeit-Druckerei',13));rentFirstSite(g,'hafen');ensureShop(g);
 const site=g.sites[0];
 for(let i=0;i<1500;i++){
   const j=quoteCustom(g,site,'label',500+i,'Auftrag '+i,90);
   assert(j,'custom order '+i);j.phase='paid';j.printed=500+i;
   j.archive=Array.from({length:12},(_,k)=>({t:k*60000,text:'Auftrag '+i+' – Produktionsschritt '+k+' / Freigabe, Qualitätsprüfung, Material und Versand ✓'}));
 }
 const active=quoteCustom(g,site,'label',900,'Offener Auftrag',90);assert(active);active.phase='preflight';
 assert(Career.checkpoint());JSON.stringify(SaveCodec.unpack(readSave()));
`);
const state=JSON.parse(fixture),packed=codec.pack(state),rawSize=Buffer.byteLength(fixture),packedSize=Buffer.byteLength(JSON.stringify(packed));
assert(rawSize>1000000);assert(packedSize<1000000);assert.deepEqual(codec.unpack(packed),state);assert.equal(state.workshop.sites[0].shop.jobs.length,1501);
assert.equal(Object.keys(state.workshop.shop.templates).length,1501);
assert.equal(codec.unpack(state),state);
assert.throws(()=>codec.unpack({...packed,crc32:'00000000'}));assert.throws(()=>codec.unpack({...packed,rawBytes:1e9}));assert.throws(()=>codec.unpack({...packed,data:packed.data.slice(0,-12)}));assert.throws(()=>codec.unpack({...packed,encoding:'future'}));
const loaded=simulation(packed)(`assert(Career.resume());assert(Career.checkpoint());JSON.stringify(SaveCodec.unpack(readSave()));`);
const restored=JSON.parse(loaded);
assert.deepEqual(restored.workshop.sites[0].shop.jobs,state.workshop.sites[0].shop.jobs);
assert.deepEqual(restored.workshop.shop.templates,state.workshop.shop.templates);
assert.equal(restored.cash,state.cash);assert.equal(restored.xp,state.xp);assert.equal(restored.done,state.done);
for(const value of ['😀 äöü 中文','a'.repeat(200000),Array.from({length:10000},(_,i)=>String.fromCodePoint(32+i%1000)).join('')]){
 const raw={v:1,value};assert.deepEqual(codec.unpack(codec.pack(raw)),raw);
}
console.log('PASS 1,500 historical orders + active order, templates, Unicode, checksums and reload: '+rawSize+' bytes -> '+packedSize+' bytes');
