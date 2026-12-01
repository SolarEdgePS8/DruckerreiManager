const url=Deno.env.get("SUPABASE_URL")||"";
const keys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");
const secret=keys.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const publicKeys=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");
const publicKey=publicKeys.default||Deno.env.get("SUPABASE_ANON_KEY")||"";
const site="https://solaredgeps8.github.io";
const namePattern=/^[a-z0-9][a-z0-9_-]{2,23}$/;
const codePattern=/^[a-f0-9]{64}$/;
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))),x=>x.toString(16).padStart(2,"0")).join("");
const headers=(key:string)=>({"apikey":key,"Content-Type":"application/json","Accept":"application/json",...(key.startsWith("eyJ")?{Authorization:"Bearer "+key}:{})});
async function api(path:string,body:unknown,admin=true,method="POST"){const r=await fetch(url+path,{method,headers:headers(admin?secret:publicKey),body:body===undefined?undefined:JSON.stringify(body),redirect:"error",signal:AbortSignal.timeout(12000)});let data=null;try{data=await r.json()}catch{}return {ok:r.ok,status:r.status,data}}
const rpc=(name:string,body:unknown)=>api("/rest/v1/rpc/"+name,body);
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const cors={"Access-Control-Allow-Origin":origin===site||/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)?origin:site,"Access-Control-Allow-Headers":"apikey, authorization, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin","Cache-Control":"no-store","Content-Type":"application/json"};
 const send=(status:number,data:unknown)=>new Response(JSON.stringify(data),{status,headers:cors});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return send(405,{error:"method"});
 if(!secret||!publicKey||!url)return send(503,{error:"unavailable"});
 try{
 const raw=await req.text();if(raw.length>4096)return send(413,{error:"request"});
 const x=JSON.parse(raw),name=typeof x.username==="string"?x.username.trim().toLowerCase():"",pw=x.password;
 if(!namePattern.test(name)||typeof pw!=="string"||pw.length<1||pw.length>128)return send(400,{error:"invalid"});
 if(x.action==="login"){
  const lookup=await rpc("game_player_email",{p_username:name});
  if(!lookup.ok)return send(503,{error:"unavailable"});
  const email=typeof lookup.data==="string"?lookup.data:"nonexistent-"+crypto.randomUUID()+"@example.com";
  const login=await api("/auth/v1/token?grant_type=password",{email,password:pw},false);
  return login.ok&&lookup.data?send(200,login.data):send(login.status===429?429:401,{error:"invalid"});
 }
 if(pw.length<12||!codePattern.test(x.newRecovery||""))return send(400,{error:"invalid"});
 if(x.action==="register"){
  if(!codePattern.test(x.invite||""))return send(400,{error:"invalid"});
  const lookup=await rpc("game_player_email",{p_username:name});if(!lookup.ok)return send(503,{error:"unavailable"});if(lookup.data)return send(409,{error:"name_unavailable"});
  const claim=await rpc("game_invite_claim",{p_hash:await hash(x.invite)});
  if(!claim.ok||claim.data!==true)return send(403,{error:"invitation_invalid"});
  const email="dm-"+crypto.randomUUID()+"@example.com";
  const created=await api("/auth/v1/admin/users",{email,password:pw,email_confirm:true,user_metadata:{display_name:name},app_metadata:{account_type:"game_invite"}});
  if(!created.ok||!created.data?.id)return send(503,{error:"registration_failed"});
  const linked=await rpc("game_player_attach",{p_username:name,p_uid:created.data.id,p_hash:await hash(x.newRecovery)});
  if(!linked.ok){await api("/auth/v1/admin/users/"+created.data.id,undefined,true,"DELETE");return send(409,{error:"registration_failed"})}
  return send(201,{ok:true});
 }
 if(x.action==="recover"){
  if(!codePattern.test(x.recovery||"")||x.recovery===x.newRecovery)return send(400,{error:"invalid"});
  const rotated=await rpc("game_recovery_rotate",{p_username:name,p_old:await hash(x.recovery),p_new:await hash(x.newRecovery)});
  if(!rotated.ok||typeof rotated.data!=="string"||!/^[a-f0-9-]{36}$/.test(rotated.data))return send(403,{error:"recovery_invalid"});
  const changed=await api("/auth/v1/admin/users/"+rotated.data,{password:pw},true,"PUT");
  if(!changed.ok)return send(503,{error:"recovery_pending"});
  return send(200,{ok:true});
 }
 return send(400,{error:"invalid"});
 }catch{return send(503,{error:"unavailable"})}
});