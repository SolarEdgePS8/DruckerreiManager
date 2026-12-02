const nextWorkshopDay=require('./native-day.cjs');
async function packaged(){const {bundleWorkshop}=await import('../scripts/bundle-workshop.mjs');return bundleWorkshop(fs.readFileSync('game/index.html','utf8'),'game/werkstatt')}
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),crypto=require("node:crypto");
const { chromium,webkit,devices }=require(process.env.PLAYWRIGHT_MODULE);
const bcrypt=require(process.env.BCRYPT_MODULE);
const config=JSON.parse(fs.readFileSync("game/cloud-config.json","utf8"));
const fixtures=["alice","bob"].map(name=>({name,id:crypto.randomUUID(),email:"qa-"+crypto.randomBytes(8).toString("hex")+"@example.com",password:crypto.randomBytes(32).toString("base64url")+"!Aa9"}));
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT,base="https://api.github.com/repos/"+process.env.GITHUB_REPOSITORY+"/contents/qa/"+run;
const gh=async(path,method="GET",body)=>fetch(base+"/"+path,{method,headers:{Authorization:"Bearer "+process.env.GH_TOKEN,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const manifest={run,fixtures:fixtures.map(({name,id,email,password})=>({name,id,email,account_type:"game_invite",hash:bcrypt.hashSync(password,10)}))};
 const stage=await gh("manifest.json","PUT",{message:"Stage ephemeral QA identities (hashes only)",branch:"qa-fixtures",content:Buffer.from(JSON.stringify(manifest)).toString("base64")});assert.ok(stage.ok,"Could not stage fixture manifest: "+stage.status);
 console.log("QA fixture manifest staged; awaiting database provisioning");
 let ready=false;for(let i=0;i<60;i++){const res=await gh("ready.json?ref=qa-fixtures");if(res.ok){ready=true;break}if(res.status!==404)throw Error("Readiness check failed: "+res.status);await sleep(3000)}assert.ok(ready,"QA fixture readiness timed out");
 const api=async(path,opt={})=>fetch(config.url+path,{...opt,headers:{apikey:config.key,Accept:"application/json","Content-Type":"application/json",...opt.headers}});
 const denyRead=await api("/rest/v1/game_saves?select=state");assert.ok([401,403].includes(denyRead.status),"Unauthenticated read not denied: "+denyRead.status);
 const denyWrite=await api("/rest/v1/rpc/game_save_write",{method:"POST",body:JSON.stringify({p_state:{v:1},p_expected_revision:0})});assert.ok([401,403,404].includes(denyWrite.status),"Unauthenticated write not denied: "+denyWrite.status);
 console.log("PASS real REST: unauthenticated read/write denied");
 const source=await packaged(),html=source.replace("const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT","const CLOUD_CONFIG = "+JSON.stringify(config)+"; // CLOUD_CONFIG_INJECT");
 const server=http.createServer((req,res)=>{res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(html)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";
 const cases=[["Desktop",chromium,{viewport:{width:1440,height:900}}],["Android",chromium,{...devices["Pixel 7"],viewport:{width:360,height:800}}],["iPhone",webkit,{...devices["iPhone 13"]}],["Tablet",chromium,{viewport:{width:768,height:1024},hasTouch:true}]];
 try{for(const [name,engine,opts] of cases){
 const browser=await engine.launch({headless:true});try{
 const ctx=await browser.newContext(opts),page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 const open=async p=>{await p.goto(url);await p.locator("#navsaves").click();await p.locator("#cloudemail").waitFor({state:"visible"})};
 const layout=async p=>{const m=await p.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,small:[...document.querySelectorAll("button,select,input:not([type=checkbox])")].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43).map(e=>e.id)}));assert.ok(m.scroll<=m.w+1,name+" overflow "+JSON.stringify(m));assert.equal(m.small.length,0,name+" touch target "+JSON.stringify(m))};
 const status=async(p,phrase)=>{try{await p.waitForFunction(t=>document.querySelector("#cloudstatus").textContent.includes(t),phrase,{timeout:20000})}catch(e){throw Error("Expected cloud status "+phrase+"; actual: "+await p.locator("#cloudstatus").innerText(),{cause:e})}};
 const signIn=async(p,fixture)=>{await p.locator("#cloudemail").fill(fixture.email);await p.locator("#cloudpassword").fill(fixture.password);const response=p.waitForResponse(r=>r.url().includes('/auth/v1/token?grant_type=password')&&r.request().method()==='POST');await p.locator("#cloudlogin").click();const session=await (await response).json();await status(p,"Angemeldet.");await p.locator("#cloudcontrols").waitFor({state:"visible"});assert.ok(["game_invite","game_admin"].includes(session.user?.app_metadata?.account_type),"QA identity must be approved; never weaken RLS to fix provisioning");return session.access_token};
 const revision=async p=>p.evaluate(()=>Number(document.querySelector("#cloudrev").textContent.match(/\d+/)?.[0]||0));
 console.log("CHECK "+name+" live sign-in");
 await open(page);await layout(page);
 if(name==="Desktop"){await page.locator("#cloudemail").fill(fixtures[0].email);await page.locator("#cloudpassword").fill("intentionally-wrong-qa-password");await page.locator("#cloudlogin").click();await status(page,"fehlgeschlagen");console.log("PASS live wrong password rejected")}
 await signIn(page,fixtures[0]);await layout(page);
 assert(await page.locator("#savenow").isVisible());assert.match(await page.locator("#savenow").innerText(),/Jetzt speichern/);
 let rev=await revision(page);assert.ok(Number.isInteger(rev));
 if(rev>0)page.once("dialog",d=>d.accept());await page.locator("#cloudsave").click();await status(page,"gespeichert");assert.equal(await revision(page),rev+1);rev++;
 await page.locator("#cloudauto").check();await nextWorkshopDay(page);await page.waitForFunction(n=>Number(document.querySelector("#cloudrev").textContent.match(/\d+/)?.[0])===n,rev+1,{timeout:20000});rev++;
 await page.locator("#navsaves").click();
 const expected=await page.evaluate(()=>SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1'))));
 // Two completely independent browser processes, empty storage, no shared cache.
 for(let trial=0;trial<2;trial++){const clean=await engine.launch({headless:true});try{
   const fresh=await clean.newContext(opts),p3=await fresh.newPage();await open(p3);
   assert.equal(await p3.evaluate(()=>!!SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1')))?.workshop),false);
   await signIn(p3,fixtures[0]);p3.once("dialog",d=>d.accept());await p3.locator("#cloudload").click();await status(p3,"geladen");
   const restored=await p3.evaluate(()=>SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1'))));
   assert.deepEqual(restored.workshop,expected.workshop);assert.equal(restored.xp,expected.xp);assert.deepEqual(restored.skillRanks,expected.skillRanks);assert.deepEqual(restored.trophies,expected.trophies);
   await p3.locator("#cloudlogout").click();await fresh.close();console.log("PASS "+name+" fresh process "+(trial+1)+": exact workshop and progression from real cloud, empty local storage");
 }finally{await clean.close()}}
 await page.locator("#account-close").click();
 const second=await browser.newContext(opts),p2=await second.newPage();await open(p2);await signIn(p2,fixtures[0]);p2.once("dialog",d=>d.accept());await p2.locator("#cloudload").click();await status(p2,"geladen");assert.match(await p2.locator("#account-day").innerText(),/Tag 2/);
 await nextWorkshopDay(p2);await p2.locator("#navsaves").click();await p2.locator("#cloudsave").click();await status(p2,"gespeichert");assert.equal(await revision(p2),rev+1);
 await nextWorkshopDay(page);await status(page,"Konflikt");await page.locator("#navsaves").click();assert.equal(await page.locator("#cloudauto").isChecked(),false);
 await page.locator("#cloudlogout").click();await page.locator("#cloudauthfields").waitFor({state:"visible"});assert.equal(await page.locator("#cloudpassword").inputValue(),"");
 const auth=await signIn(page,fixtures[1]);assert.equal(await revision(page),0);assert.match(await page.locator("#cloudrev").innerText(),/Noch kein/);
 const foreign=await api("/rest/v1/game_saves?user_id=eq."+fixtures[0].id+"&select=state",{headers:{Authorization:"Bearer "+auth}});assert.equal(foreign.status,200);assert.deepEqual(await foreign.json(),[]);
 const direct=await api("/rest/v1/game_saves?user_id=eq."+fixtures[0].id,{method:"PATCH",headers:{Authorization:"Bearer "+auth},body:JSON.stringify({revision:999})});assert.ok([401,403].includes(direct.status),"Direct update not rejected: "+direct.status);
 assert.deepEqual(errors,[]);await page.locator("#cloudlogout").click();await p2.locator("#cloudlogout").click();await second.close();await ctx.close();
 console.log("PASS "+name+" real Supabase: login, manual save, auto-sync, second device, conflict, logout, account isolation, responsive layout");
 }finally{await browser.close()}}}finally{server.close()}
})().catch(e=>{console.error(e.stack||e.message);process.exitCode=1});
