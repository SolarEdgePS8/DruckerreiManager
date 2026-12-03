import assert from 'node:assert/strict';
import fs from 'node:fs';
import {LOAD_ORDER,STYLE_ORDER,VM_CORE,VM_AFTER_SHIM,checkShell,checkShellPair,releaseShell} from '../scripts/load-order.mjs';
import {bundleWorkshop} from '../scripts/bundle-workshop.mjs';
import {fileURLToPath} from 'node:url';
const dir=fileURLToPath(new URL('../game/werkstatt/',import.meta.url));
const native=fs.readFileSync(new URL('../game/werkstatt/index.html',import.meta.url),'utf8'),release=fs.readFileSync(new URL('../game/index.html',import.meta.url),'utf8');
assert(checkShellPair(release,native));assert.equal(releaseShell(native),release);
assert.deepEqual(VM_CORE,['src/model.js','src/studio.js','src/orders.js','src/floorplan.js']);
assert.deepEqual(VM_AFTER_SHIM,['src/career.js']);
for(const name of [...LOAD_ORDER,...STYLE_ORDER])assert(fs.statSync(dir+name).isFile());
assert.equal(LOAD_ORDER.indexOf('src/ui/navigation.js')+1,LOAD_ORDER.indexOf('src/play.js'));
assert.equal(STYLE_ORDER.length,5);
assert.throws(()=>checkShell(native.replace('ui/styles/career.css','ui/styles/accounts.css')),/stylesheet/);
const oldBundle=(main,directory)=>{
 const read=file=>fs.readFileSync(directory+file,'utf8');
 const css=STYLE_ORDER.map(read).join('').replace(/url\("(assets\/[\w-]+\.jpg)"\)/g,(_,file)=>'url("data:image/jpeg;base64,'+fs.readFileSync(directory+file).toString('base64')+'")');
 let first=true;
 return main.replace(/<link rel="stylesheet" href="(?:werkstatt\/)?(?:werkstatt\.css|ui\/styles\/[\w-]+\.css)">/g,()=>{if(!first)return '';first=false;return '<style>'+css+'</style>'})
 .replace(/<script src="(?:werkstatt\/)?((?:src|vendor)\/(?:[\w-]+\/)*[\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
};
const bundled=bundleWorkshop(release,dir);
assert.equal(bundled,oldBundle(release,dir),'Bundle must match independent ordered inline assembly');
assert.equal(bundled,bundleWorkshop(native,dir),'Native and release shell output must be identical');
assert.throws(()=>checkShell(native.replace('src/model.js','src/orders.js')),/order/);
assert.throws(()=>checkShell(native.replace('</body>','<script>alert(1)</script></body>')),/order/);
assert.throws(()=>checkShellPair(release.replace('<title>','<title>Drift '),native),/drifted/);
assert.throws(()=>checkShell(native.replace('rel="stylesheet"','rel="invalid"')),/stylesheet/);
console.log('PASS canonical shell, browser/VM load contract, legacy byte-for-byte bundle parity and fail-closed drift checks');
