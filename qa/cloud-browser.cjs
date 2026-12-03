const nextWorkshopDay=require('./native-day.cjs');
async function packaged(){const {bundleWorkshop}=await import('../scripts/bundle-workshop.mjs');return bundleWorkshop(fs.readFileSync('game/index.html','utf8'),'game/werkstatt')}
const assert=require("node:assert/strict"),fs=require("node:fs"),http=require("node:http");
const { chromium,webkit,devices }=require(process.env.PLAYWRIGHT_MODULE);
(async()=>{
 const config={url:"https://testproject.supabase.co",key:"sb_publishable_fake_test_key",registrationEnabled:true};
 const html=(await packaged()).replace("const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT","const CLOUD_CONFIG = "+JSON.stringify(config)+"; // CLOUD_CONFIG_INJECT");
 const inviteHtml=html.replace(JSON.stringify(config),JSON.stringify({...config,registrationEnabled:false,inviteAccounts:true}));
 const server=http.createServer((req,res)=>{res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(req.url.includes("invite-ui")?inviteHtml:html)});
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const url="http://127.0.0.1:"+server.address().port+"/";
 const cases=[["Desktop",chromium,{viewport:{width:1440,height:900}}],["Android",chromium,{...devices["Pixel 7"],viewport:{width:360,height:800}}],["iPhone",webkit,{...devices["iPhone 13"]}],["Tablet",chromium,{viewport:{width:768,height:1024},hasTouch:true}]];
 try{for(const [name,engine,opts] of cases){
 const rows=new Map(),inviteUsers=new Map(),session=id=>({access_token:"access:"+id,refresh_token:"refresh:"+id,user:{id,email:id+"@example.test",user_metadata:{display_name:id}},expires_in:3600});
 const browser=await engine.launch({headless:true});try{
 const attach=async(ctx)=>{await ctx.route(config.url+"/**",async route=>{
 const req=route.request(),u=new URL(req.url()),path=u.pathname,headers=req.headers();const body=req.method()==="POST"?req.postDataJSON():null;
 const cors={"access-control-allow-origin":"*","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"apikey,authorization,content-type,accept"};
 const send=(data,status=200)=>route.fulfill({status,headers:cors,contentType:"application/json",body:status===204?"":JSON.stringify(data)});
 if(req.method()==="OPTIONS")return send(null,204);
 if(path==="/functions/v1/game-account"){if(body.action==="register"){if(inviteUsers.has(body.username)||body.invite!=="a".repeat(64))return send({},403);inviteUsers.set(body.username,body.password);return send({ok:true})}if(body.action==="login"){return inviteUsers.get(body.username)===body.password?send(session(body.username)):send({},403)}return send({},400)}
 if(path==="/auth/v1/signup")return send({user:{id:"pending"}});
 if(path==="/auth/v1/token")return body.password==="wrong"?send({},400):send(session(body.email.split("@")[0]));
 if(path==="/auth/v1/logout")return send(null,204);
 const id=headers.authorization?.split(":")[1];if(!id)return send({},401);
 if(path==="/rest/v1/game_saves")return send(rows.has(id)?[rows.get(id)]:[]);
 if(path==="/rest/v1/rpc/game_save_write"){
 const rev=rows.get(id)?.revision||0;if(rev!==body.p_expected_revision)return send([]);
 rows.set(id,{state:body.p_state,revision:rev+1});return send([{revision:rev+1}]);}
 return send({},404);
 })};
 const ctx=await browser.newContext(opts);await attach(ctx);const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const open=async p=>{await p.goto(url);await p.locator("#navsaves").click();await p.locator("#cloudemail").waitFor({state:"visible"})};
 const layout=async p=>{const m=await p.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,small:[...document.querySelectorAll("button,select,input:not([type=checkbox])")].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43).map(e=>e.id)}));assert.ok(m.scroll<=m.w+1,JSON.stringify(m));assert.equal(m.small.length,0,JSON.stringify(m))};
 const signIn=async(p,id)=>{await p.locator("#cloudemail").fill(id+"@example.test");await p.locator("#cloudpassword").fill("correct");await p.locator("#cloudlogin").click();await p.locator("#cloudcontrols").waitFor({state:"visible"});await p.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.startsWith("Angemeldet."))};
 console.log("CHECK "+name+" focused invitation registration");
  const invitationPage=await ctx.newPage();invitationPage.on("pageerror",e=>errors.push(e.message));await invitationPage.goto(url+"?invite-ui");
  const entry=invitationPage.locator("#cloud-start-register");assert(await entry.isVisible(),name+" direct account entry");
  await entry.click();assert.equal(await invitationPage.locator("#accounts").getAttribute("data-account-view"),"register");assert(await invitationPage.locator("#savenow").isHidden());assert(await invitationPage.locator("#profileform").isHidden());assert.equal(await invitationPage.locator("#cloudemaillabel").innerText(),"Benutzername");
  await invitationPage.locator("#recoveryconfirmed").check();await invitationPage.locator("#cloudemail").fill("test@example.invalid");await invitationPage.locator("#invitesubmit").click();assert.match(await invitationPage.locator("#cloudstatus").innerText(),/keine E-Mail/);
  await invitationPage.locator("#cloudemail").fill("druckerei123");await invitationPage.locator("#cloudpassword").fill("short");await invitationPage.locator("#invitesubmit").click();assert.match(await invitationPage.locator("#cloudstatus").innerText(),/12–128/);
  await invitationPage.locator("#cloudpassword").fill("test-password-123");await invitationPage.locator("#invitesubmit").click();assert.match(await invitationPage.locator("#cloudstatus").innerText(),/Einladungscode vom Betreiber/);
  assert.match(await invitationPage.locator("#newrecovery").inputValue(),/^[a-f0-9]{64}$/);assert(await invitationPage.locator("#copy-recovery").isVisible());await layout(invitationPage);
  await invitationPage.locator("#invitecancel").click();assert.equal(await invitationPage.locator("#newrecovery").inputValue(),"");assert(await invitationPage.locator("#cloudlogin").isVisible());await invitationPage.locator("#account-close").click();
  await invitationPage.locator("#cloud-start-login").click();assert.equal(await invitationPage.locator("#accounts").getAttribute("data-account-view"),"online");assert(await invitationPage.locator("#cloudlogin").isVisible());await invitationPage.close();
  console.log("CHECK "+name+" guided registration, sign-in and automatic sync");
  const guided=await browser.newContext(opts);await attach(guided);const gp=await guided.newPage();gp.on("pageerror",e=>errors.push(e.message));await gp.goto(url+"?invite-ui");
  await gp.locator("#cloud-start-register").click();await gp.locator("#cloudemail").fill("guideduser");await gp.locator("#cloudpassword").fill("test-password-123");await gp.locator("#cloud-show-password").check();assert.equal(await gp.locator("#cloudpassword").getAttribute("type"),"text");await gp.locator("#cloud-show-password").uncheck();await gp.locator("#invitecode").fill("a".repeat(64));await gp.locator("#recoveryconfirmed").check();await gp.locator("#invitesubmit").click();
  await gp.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.includes("Konto angelegt und angemeldet"));assert.equal(rows.has("guideduser"),false);await gp.locator("#cloud-continue").click();await gp.locator("#new-form").waitFor({state:"visible"});await gp.locator("#new-form input").fill("Guided QA");await gp.locator("#new-form button").click();await gp.locator("[data-act=rent-first]").first().click();await nextWorkshopDay(gp);
  for(let attempt=0;attempt<80&&rows.get("guideduser")?.state.day!==2;attempt++)await new Promise(resolve=>setTimeout(resolve,250));assert.equal(rows.get("guideduser")?.state.day,2,name+" latest cloud day");await gp.locator("#navsaves").click();assert(await gp.locator("#cloudauto").isChecked());
  const fresh=await browser.newContext(opts);await attach(fresh);const fp=await fresh.newPage();fp.on("pageerror",e=>errors.push(e.message));await fp.goto(url+"?invite-ui");await fp.locator("#cloud-start-login").click();await fp.locator("#cloudemail").fill("GUIDEDUSER");await fp.locator("#cloudpassword").fill("test-password-123");await fp.locator("#cloudpassword").press("Enter");
  await fp.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.startsWith("Angemeldet."));let prompts=0;fp.on("dialog",d=>{prompts++;d.accept()});await fp.locator("#cloud-continue").click();await fp.locator("#play-view").waitFor({state:"visible"});assert.equal(prompts,0,name+" clean device should not need overwrite confirmation");assert.equal(await fp.evaluate(()=>g.name),"Guided QA");await fp.locator("#navsaves").click();assert(await fp.locator("#cloudauto").isChecked());await fp.locator("#cloudlogout").click();await fresh.close();
  const existing=await browser.newContext(opts);await attach(existing);const ep=await existing.newPage();ep.on("pageerror",e=>errors.push(e.message));await ep.goto(url+"?invite-ui");await ep.locator("[data-act=new]").click();await ep.locator("#new-form input").fill("Protected QA");await ep.locator("#new-form button").click();await ep.locator("[data-act=rent-first]").first().click();await ep.locator("#navsaves").click();await ep.locator("#cloudemail").fill("guideduser");await ep.locator("#cloudpassword").fill("test-password-123");await ep.locator("#cloudlogin").click();await ep.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.startsWith("Angemeldet."));const remoteBefore=JSON.stringify(rows.get("guideduser"));let confirmCount=0;ep.once("dialog",d=>{confirmCount++;d.dismiss()});await ep.locator("#cloud-continue").click();assert.equal(confirmCount,1,name+" existing local save confirmation");assert(await ep.locator("#accounts").isVisible());assert.equal(await ep.evaluate(()=>g.name),"Protected QA");assert.equal(JSON.stringify(rows.get("guideduser")),remoteBefore,name+" cancelled load must not write remote");assert.equal(await ep.locator("#cloudauto").isChecked(),false);await ep.locator("#cloudlogout").click();await existing.close();await gp.locator("#cloudlogout").click();await guided.close();
  console.log("CHECK "+name+" open and layout");await open(page);await layout(page);
 console.log("CHECK "+name+" registration");await page.locator("#cloudname").fill("Alice");await page.locator("#cloudemail").fill("alice@example.test");await page.locator("#cloudpassword").fill("test-password-123");await page.locator("#cloudregister").click();await page.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.includes("Bestätigung"));
 console.log("CHECK "+name+" wrong password");await page.locator("#cloudpassword").fill("wrong");await page.locator("#cloudlogin").click();await page.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.includes("fehlgeschlagen"));
 console.log("CHECK "+name+" sign in");await signIn(page,"alice");await layout(page);
 console.log("CHECK "+name+" manual save");await page.locator("#cloudsave").click();await page.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.includes("gespeichert"));assert.equal(rows.get("alice").state.day,1);
 console.log("CHECK "+name+" auto save");await page.locator("#cloudauto").check();await nextWorkshopDay(page);await page.waitForFunction(()=>document.querySelector("#cloudrev").textContent.includes("2"));assert.equal(rows.get("alice").state.day,2);
 console.log("CHECK "+name+" second device");const second=await browser.newContext(opts);await attach(second);const p2=await second.newPage();await open(p2);await signIn(p2,"alice");p2.once("dialog",d=>d.accept());await p2.locator("#cloudload").click();await p2.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.includes("geladen"));assert.match(await p2.locator("#account-day").innerText(),/Tag 2/);
 await nextWorkshopDay(p2);await p2.locator("#navsaves").click();await p2.locator("#cloudsave").click();await p2.waitForFunction(()=>document.querySelector("#cloudrev").textContent.includes("3"));assert.equal(rows.get("alice").state.day,3);
 console.log("CHECK "+name+" conflict");await nextWorkshopDay(page);await page.waitForFunction(()=>document.querySelector("#cloudstatus").textContent.includes("Konflikt"));assert.equal(rows.get("alice").revision,3);await page.locator("#navsaves").click();assert.equal(await page.locator("#cloudauto").isChecked(),false);
 console.log("CHECK "+name+" logout");await page.locator("#cloudlogout").click();await page.locator("#cloudauthfields").waitFor({state:"visible"});assert.equal(await page.locator("#cloudpassword").inputValue(),"");assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes("access:alice")),false);
 await signIn(page,"bob");assert.match(await page.locator("#cloudrev").innerText(),/Noch kein/);assert.deepEqual(errors,[]);
 console.log("PASS "+name+" cloud UI: registration, login, wrong password, manual and auto save, second device, conflict, logout, user isolation, layout (mock API)");
 await second.close();await ctx.close();
 }finally{await browser.close()}}}finally{server.close()}
})().catch(e=>{console.error(e.stack||e.message);process.exitCode=1});
