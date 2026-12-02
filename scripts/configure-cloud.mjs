import fs from "node:fs";
const file=process.argv[2]||"game/index.html";
import path from 'node:path';
import {bundleWorkshop} from './bundle-workshop.mjs';
import {checkShellPair} from './load-order.mjs';
const directory=path.join(path.dirname(file),'werkstatt');
const shell=fs.readFileSync(file,'utf8');
checkShellPair(shell,fs.readFileSync(path.join(directory,'index.html'),'utf8'));
fs.writeFileSync(file,bundleWorkshop(shell,directory));
const defaults=fs.existsSync("game/cloud-config.json")?JSON.parse(fs.readFileSync("game/cloud-config.json","utf8")):{};
const overridden=!!(process.env.SUPABASE_URL||process.env.SUPABASE_PUBLISHABLE_KEY);
const url=overridden?process.env.SUPABASE_URL||"":defaults.url||"",key=overridden?process.env.SUPABASE_PUBLISHABLE_KEY||"":defaults.key||"";
if(!url&&!key){console.log("Cloud configuration absent; local saves only");process.exit(0)}
if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error("Invalid cloud configuration; use only a publishable key");
const source=fs.readFileSync(file,"utf8"),marker="const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT";
if(!source.includes(marker))throw Error("Cloud configuration marker missing");
fs.writeFileSync(file,source.replace(marker, "const CLOUD_CONFIG = "+JSON.stringify({url,key,registrationEnabled:defaults.registrationEnabled===true,inviteAccounts:defaults.inviteAccounts===true,redirectUrl:defaults.redirectUrl||"https://solaredgeps8.github.io/DruckereiManager-Play/"})+"; // CLOUD_CONFIG_INJECT"));
