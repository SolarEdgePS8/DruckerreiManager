const nextWorkshopDay=require('./native-day.cjs');
async function packaged(){const {bundleWorkshop}=await import('../scripts/bundle-workshop.mjs');return bundleWorkshop(fs.readFileSync('game/index.html','utf8'),'game/werkstatt')}
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http"),crypto=require("node:crypto");
const { chromium,webkit,devices }=require(process.env.PLAYWRIGHT_MODULE);
const config=JSON.parse(fs.readFileSync("game/cloud-config.json","utf8"));
const fixtures=Array.from({length:4},()=>({username:"qa_"+crypto.randomBytes(8).toString("hex"),invite:crypto.randomBytes(32).toString("hex"),password:crypto.randomBytes(24).toString("base64url")+"!Aa9",nextPassword:crypto.randomBytes(24).toString("base64url")+"!Bb9"}));
const run=process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT,base="https://api.github.com/repos/"+process.env.GITHUB_REPOSITORY+"/contents/qa/"+run;
const gh=(path,method="GET",body)=>fetch(base+"/"+path,{method,headers:{Authorization:"Bearer "+process.env.GH_TOKEN,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
(async()=>{
 const manifest={run,fixtures:fixtures.map(({username,invite})=>({username,hash:crypto.createHash("sha256").update(invite).digest("hex")}))};
 const stage=await gh("manifest.json","PUT",{message:"Stage invitation QA hashes only",branch:"qa-fixtures",content:Buffer.from(JSON.stringify(manifest)).toString("base64")});assert.ok(stage.ok,"Could not stage manifest: "+stage.status);
 console.log("QA invitation hashes staged; waiting for operator to provision test codes");
 let ready=false;for(let i=0;i<180;i++){const res=await gh("ready.json?ref=qa-fixtures");if(res.ok){ready=true;break}if(res.status!==404)throw Error("Readiness check failed: "+res.status);await new Promise(r=>setTimeout(r,3000))}assert.ok(ready,"Fixture readiness timed out");
 const api=async(body)=>fetch(config.url+"/functions/v1/game-account",{method:"POST",headers:{apikey:config.key,"Content-Type":"application/json"},body:JSON.stringify(body)});
 const denied=await api({action:"register",username:"qa_invalid",password:fixtures[0].password,invite:"0".repeat(64),newRecovery:"1".repeat(64)});assert.equal(denied.status,403);
 console.log("PASS invalid invitation denied");
 const source=await packaged(),html=source.replace("const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT","const CLOUD_CONFIG = "+JSON.stringify(config)+"; // CLOUD_CONFIG_INJECT");
 const server=http.createServer((req,res)=>{res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(html)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";
 const cases=[["Desktop",chromium,{viewport:{width:1440,height:900}}],["Android",chromium,{...devices["Pixel 7"],viewport:{width:360,height:800}}],["iPhone",webkit,{...devices["iPhone 13"]}],["Tablet",chromium,{viewport:{width:768,height:1024},hasTouch:true}]];
 try{for(let i=0;i<cases.length;i++){
 const [name,engine,opts]=cases[i],fixture=fixtures[i];const browser=await engine.launch({headless:true});try{
 const ctx=await browser.newContext(opts),p=await ctx.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));
 const status=(p,phrase)=>p.waitForFunction(t=>document.querySelector("#cloudstatus").textContent.includes(t),phrase,{timeout:25000});
 const open=async p=>{await p.goto(url);await p.locator("#navsaves").click();await p.locator("#cloudemail").waitFor({state:"visible"})};
 const layout=async p=>{const m=await p.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,small:[...document.querySelectorAll("button,select,input:not([type=checkbox])")].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43).map(e=>e.id)}));assert.ok(m.scroll<=m.w+1,name+" overflow");assert.equal(m.small.length,0,name+" touch targets "+JSON.stringify(m.small))};
 const signin=async(p,pw)=>{await p.locator("#cloudemail").fill(fixture.username);await p.locator("#cloudpassword").fill(pw);await p.locator("#cloudlogin").click();await status(p,"Angemeldet.");await p.locator("#cloudcontrols").waitFor({state:"visible"})};
 console.log("CHECK "+name+" registration");
 await open(p);await p.locator("#cloudregister").click();await layout(p);await p.locator("#cloudemail").fill(fixture.username);await p.locator("#cloudpassword").fill(fixture.password);await p.locator("#invitecode").fill(fixture.invite);const recovery=await p.locator("#newrecovery").inputValue();assert.match(recovery,/^[a-f0-9]{64}$/);assert.equal(await p.locator("#invitesubmit").isEnabled(),false);await p.locator("#recoveryconfirmed").check();await p.locator("#invitesubmit").click();await status(p,"Konto angelegt");
 if(i===0){const replay=await api({action:"register",username:fixture.username+"_x",password:fixture.password,invite:fixture.invite,newRecovery:"2".repeat(64)});assert.equal(replay.status,403)}
 console.log("CHECK "+name+" login and cloud");
 await signin(p,fixture.password);await p.locator("#cloudsave").click();await status(p,"gespeichert");await p.locator("#cloudauto").check();await nextWorkshopDay(p);await p.waitForFunction(()=>document.querySelector("#cloudrev").textContent.includes("2"));await p.locator("#navsaves").click();await p.locator("#cloudlogout").click();await p.locator("#cloudlogin").waitFor({state:"visible"});
 console.log("CHECK "+name+" recovery");
 await p.locator("#cloudrecover").click();await layout(p);await p.locator("#cloudpassword").fill(fixture.nextPassword);await p.locator("#recoverycode").fill(recovery);const nextRecovery=await p.locator("#newrecovery").inputValue();assert.notEqual(nextRecovery,recovery);await p.locator("#recoveryconfirmed").check();await p.locator("#invitesubmit").click();await status(p,"Passwort geändert");
 if(i===0){const replay=await api({action:"recover",username:fixture.username,password:fixture.password,recovery,newRecovery:"3".repeat(64)});assert.equal(replay.status,403);await p.locator("#cloudpassword").fill(fixture.password);await p.locator("#cloudlogin").click();await status(p,"fehlgeschlagen")}
 const second=await browser.newContext(opts),p2=await second.newPage();await open(p2);await signin(p2,fixture.nextPassword);p2.once("dialog",d=>d.accept());await p2.locator("#cloudload").click();await status(p2,"geladen");assert.match(await p2.locator("#account-day").innerText(),/Tag 2/);assert.deepEqual(errors,[]);await p2.locator("#cloudlogout").click();
 console.log("PASS "+name+" real invitation signup, username login, cloud save, recovery and second-device load");await second.close();await ctx.close();
 }finally{await browser.close()}}}finally{server.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
