import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {LOAD_ORDER} from './load-order.mjs';
import {inventory,checkExtractedModules} from './architecture-contract.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
export function readSources(){
 const directory=path.join(root,'game/werkstatt'),sources={};
 function walk(p){for(const e of fs.readdirSync(path.join(directory,p),{withFileTypes:true})){
  const name=p+'/'+e.name;if(e.isSymbolicLink())throw Error('Symlink in runtime source '+name);
  if(e.isDirectory())walk(name);else if(e.isFile()&&name.endsWith('.js'))sources[name]=fs.readFileSync(path.join(directory,name),'utf8');
 }}walk('src');return sources;
}
export function inspectArchitecture(){const sources=readSources();checkExtractedModules(Object.keys(sources));return inventory(sources,LOAD_ORDER);}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=inspectArchitecture(),mode=process.argv[2]||'--check';
 if(!['--check','--write'].includes(mode))throw Error('Usage: node scripts/architecture-inventory.mjs [--check|--write]');
 if(mode==='--write'){const dir=path.join(root,'dist');if(fs.existsSync(dir)&&fs.lstatSync(dir).isSymbolicLink())throw Error('Build directory must not be a symlink');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'architecture-inventory.json'),JSON.stringify(report,null,2)+'\n');}
 console.log('PASS '+report.files.length+' classified runtime sources; candidate cross-file edges '+report.files.reduce((n,f)=>n+f.candidateDependencies.length,0));
}
