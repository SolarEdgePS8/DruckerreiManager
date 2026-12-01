import fs from "node:fs";
const file=process.argv[2]||"game/index.html";
const url=process.env.SUPABASE_URL||"",key=process.env.SUPABASE_PUBLISHABLE_KEY||"";
if(!url&&!key){console.log("Cloud configuration absent; local saves only");process.exit(0)}
if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error("Invalid cloud configuration; use only a publishable key");
const source=fs.readFileSync(file,"utf8"),marker="const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT";
if(!source.includes(marker))throw Error("Cloud configuration marker missing");
fs.writeFileSync(file,source.replace(marker, "const CLOUD_CONFIG = "+JSON.stringify({url,key})+"; // CLOUD_CONFIG_INJECT"));
