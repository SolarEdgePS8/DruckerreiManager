import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {bundleWorkshop} from './bundle-workshop.mjs';
import {checkShellPair} from './load-order.mjs';
const root=new URL('../',import.meta.url);
export function injectCloud(source,defaults={},env={}){
 const overridden=!!(env.SUPABASE_URL||env.SUPABASE_PUBLISHABLE_KEY);
 const url=overridden?env.SUPABASE_URL||'':defaults.url||'',key=overridden?env.SUPABASE_PUBLISHABLE_KEY||'':defaults.key||'';
 if(!url&&!key)return source;
 if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error('Invalid cloud configuration; use only a publishable key');
 const marker='const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT';
 if(source.split(marker).length!==2)throw Error('Expected exactly one cloud configuration marker');
 return source.replace(marker,'const CLOUD_CONFIG = '+JSON.stringify({url,key,registrationEnabled:defaults.registrationEnabled===true,inviteAccounts:defaults.inviteAccounts===true,redirectUrl:defaults.redirectUrl||'https://solaredgeps8.github.io/DruckereiManager-Play/'})+'; // CLOUD_CONFIG_INJECT');
}
export function buildGame(env=process.env){
 const read=p=>fs.readFileSync(new URL(p,root),'utf8');
 const shell=read('game/index.html'),native=read('game/werkstatt/index.html');
 checkShellPair(shell,native);
 const config=new URL('game/cloud-config.json',root);
 const defaults=fs.existsSync(config)?JSON.parse(fs.readFileSync(config,'utf8')):{};
 return injectCloud(bundleWorkshop(shell,fileURLToPath(new URL('game/werkstatt/',root))),defaults,env);
}
export function writeBuild(env=process.env){
 const directory=new URL('dist/',root),output=new URL('index.html',directory),content=buildGame(env);
 if(fs.existsSync(directory)&&fs.lstatSync(directory).isSymbolicLink())throw Error('Build directory must not be a symlink');
 fs.mkdirSync(directory,{recursive:true});
 if(fs.existsSync(output)&&fs.lstatSync(output).isSymbolicLink())throw Error('Build output must not be a symlink');
 fs.writeFileSync(output,content,{encoding:'utf8',mode:0o600});
 return {output:fileURLToPath(output),bytes:Buffer.byteLength(content)};
}
