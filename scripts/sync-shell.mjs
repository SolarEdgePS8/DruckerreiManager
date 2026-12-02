import fs from 'node:fs';
import {checkShell,checkShellPair,releaseShell} from './load-order.mjs';
const native=new URL('../game/werkstatt/index.html',import.meta.url),release=new URL('../game/index.html',import.meta.url);
const mode=process.argv[2]||'--check';
if(!['--check','--write'].includes(mode)||process.argv.length>3)throw Error('Usage: node scripts/sync-shell.mjs [--check|--write]');
const source=fs.readFileSync(native,'utf8');checkShell(source);
if(mode==='--write')fs.writeFileSync(release,releaseShell(source));
checkShellPair(fs.readFileSync(release,'utf8'),source);
console.log('PASS canonical workshop HTML shell and exact browser script order');
