const assert=require("node:assert/strict");
const { chromium, webkit, devices }=require(process.env.PLAYWRIGHT_MODULE);
const http=require("node:http"),fs=require("node:fs");
(async()=>{
const password=process.env.GAME_PASSWORD;assert.ok(password);
let server,url=process.env.QA_URL||"https://solaredgeps8.github.io/DruckereiManager-Play/";
if(process.env.QA_HTML){const html=fs.readFileSync(process.env.QA_HTML);server=http.createServer((req,res)=>{res.writeHead(200,{"content-type":"text/html; charset=utf-8"});res.end(html)});await new Promise(r=>server.listen(0,"127.0.0.1",r));url="http://127.0.0.1:"+server.address().port+"/"}
const cases=[["Desktop Chromium",chromium,{viewport:{width:1440,height:900}}],["Small Android Chromium",chromium,{...devices["Pixel 7"],viewport:{width:360,height:800}}],["iPhone WebKit",webkit,{...devices["iPhone 13"]}],["Tablet Chromium",chromium,{viewport:{width:768,height:1024},hasTouch:true}]];
try{for(const [name,engine,opts] of cases){
const browser=await engine.launch({headless:true});try{
const ctx=await browser.newContext({...opts,acceptDownloads:true});const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
const layout=async(label)=>{const m=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,small:[...document.querySelectorAll("button,select")].filter(e=>e.getClientRects().length&&e.getBoundingClientRect().height<43).map(e=>e.textContent)}));assert.ok(m.scroll<=m.w+1,name+" "+label+" horizontal overflow "+JSON.stringify(m));if(label!=="login")assert.equal(m.small.length,0,name+" "+label+" touch targets "+JSON.stringify(m.small));};
await page.goto(url+"?qa="+Date.now(),{waitUntil:"domcontentloaded"});
await page.locator("#staticrypt-password").waitFor({state:"visible"});await layout("login");assert.equal(await page.locator("#scene").count(),0);
let wrong="incorrect-test-password-2026-unique";if(wrong===password)wrong+="-wrong";
await page.locator("#staticrypt-password").fill(wrong);const reject=page.waitForEvent("dialog").then(d=>d.accept());await page.locator(".staticrypt-decrypt-button").click();await reject;assert.equal(await page.locator("#scene").count(),0);
const login=async()=>{await page.locator("#staticrypt-password").fill(password);await page.locator(".staticrypt-decrypt-button").click();await page.locator("#scene [data-machine]").first().waitFor({state:"visible"})};
await login();await layout("factory");assert.match(await page.locator("#cash").innerText(),/45.000/);
await page.locator("#openprofiles").click();await layout("profiles");await page.locator("#username").fill("Test Player");await page.locator("#createprofile").click();assert.match(await page.locator("#activeprofile").innerText(),/Test Player/);await page.locator("#navfactory").click();
await page.locator("#zoomin").click();assert.equal(await page.locator("#scene").getAttribute("viewBox"),"110 60 580 377");await page.locator("#zoomreset").click();assert.equal(await page.locator("#scene").getAttribute("viewBox"),"0 0 800 520");
await page.locator("#shifttwo").click();assert.equal(await page.locator("#shifttwo").getAttribute("aria-pressed"),"true");await page.locator("#shiftone").click();assert.equal(await page.locator("#shiftone").getAttribute("aria-pressed"),"true");
await page.locator("#zoneoffice").click();await page.locator("#viewskills").waitFor({state:"visible"});await page.locator("#navfactory").click();assert.equal(await page.locator("[data-zone]").count(),3);
await page.locator("[data-select-machine='1']").click();assert.match(await page.locator("#selection").innerText(),/Digitaldruck/);
await page.locator("[data-accept]").first().click();await page.locator("[data-priority]").first().click();for(let i=0;i<5;i++)await page.locator("#next").click();assert.match(await page.locator("#day").innerText(),/Tag 6/);
await page.locator("#navskills").click();await layout("skills");assert.equal(await page.locator("[data-skill]").count(),21);await page.locator("[data-skill=lean]").click();assert.match(await page.locator("[data-skill=lean]").innerText(),/Freigeschaltet/);
await page.locator("#navtrophies").click();await layout("trophies");assert.equal(await page.locator(".trophy").count(),24);assert.ok(await page.locator(".trophy.earned").count()>=1);
await page.locator("#language").selectOption("en");assert.match(await page.locator("#navskills").innerText(),/Skill manager/);assert.match(await page.locator("#day").innerText(),/Day 6/);await layout("english trophies");
await page.locator("#navsaves").click();await layout("saves");await page.locator("#manualsave").click();assert.match(await page.locator("#savestatus").innerText(),/Manual save created/);
const downloadPromise=page.waitForEvent("download");await page.locator("#exportsave").click();const download=await downloadPromise;const path=await download.path();const save=JSON.parse(fs.readFileSync(path,"utf8"));assert.equal(save.day,6);assert.ok(save.skills.includes("lean"));assert.equal(save.lang,"en");
await page.locator("#navfactory").click();await page.locator("#next").click();await page.locator("#navsaves").click();page.once("dialog",d=>d.accept());await page.locator("#savefile").setInputFiles({name:"save.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(save))});await page.waitForFunction(()=>document.querySelector("#savestatus").textContent.includes("Save imported"));assert.match(await page.locator("#day").innerText(),/Day 6/);
await page.locator("#savefile").setInputFiles({name:"invalid.json",mimeType:"application/json",buffer:Buffer.from("{}")});await page.waitForFunction(()=>document.querySelector("#savestatus").textContent.includes("Invalid save"));assert.match(await page.locator("#day").innerText(),/Day 6/);
await page.locator("#username").fill("Second Player");await page.locator("#createprofile").click();assert.match(await page.locator("#activeprofile").innerText(),/Second Player/);assert.match(await page.locator("#day").innerText(),/Day 1/);await page.locator("#username").fill("second player");await page.locator("#createprofile").click();assert.match(await page.locator("#profilestatus").innerText(),/already exists/);await page.locator("#profileselect").selectOption("test player");await page.locator("#switchprofile").click();assert.match(await page.locator("#day").innerText(),/Day 6/);assert.match(await page.locator("#activeprofile").innerText(),/Test Player/);
await page.locator("#logout").click();await page.locator("#staticrypt-password").waitFor({state:"visible"});await login();assert.match(await page.locator("#day").innerText(),/Day 6/);assert.match(await page.locator("#navskills").innerText(),/Skill manager/);assert.match(await page.locator("#activeprofile").innerText(),/Test Player/);await layout("english factory");assert.deepEqual(errors,[]);
console.log("PASS "+name+": login, wrong password, layout, touch targets, gameplay, skills, trophies, language, export/import, invalid save, profiles, profile isolation, zoom, shifts, zones, job controls, reload");
await page.locator("#navbusiness").click();await layout("company");
const cashBefore=await page.locator("#cash").innerText();
await page.locator("#loan").click();assert.notEqual(await page.locator("#cash").innerText(),cashBefore);assert.match(await page.locator("#bankinfo").innerText(),/10,000/);
await page.locator("#repay").click();assert.equal(await page.locator("#cash").innerText(),cashBefore);
await page.locator("#train").click();assert.match(await page.locator("#teaminfo").innerText(),/1\/5/);
await page.locator("#campaign").click();await page.locator("#energy").click();assert.match(await page.locator("#salesinfo").innerText(),/1\/5/);
await page.locator("#navfactory").click();await page.locator("[data-accept]").first().click();const clock=await page.locator("#simclock").innerText();const before=await page.locator("#queue .meter i").first().getAttribute("style");
await page.locator("#speed5").click();await page.waitForFunction(old=>document.querySelector("#simclock").textContent!==old,clock,{timeout:10000});await page.locator("#speed0").click();assert.notEqual(await page.locator("#queue .meter i").first().getAttribute("style"),before);
const paused=await page.locator("#simclock").innerText();await page.waitForTimeout(2200);assert.equal(await page.locator("#simclock").innerText(),paused);
await page.locator("#navsaves").click();assert.equal(await page.locator("#speed5").isDisabled(),true);await layout("paused saves");assert.deepEqual(errors,[]);
console.log("PASS "+name+": hourly clock, pause, production, bank, training, marketing, energy, company layout");
await page.locator("#navceo").click();await layout("CEO");
assert.match(await page.locator("#modedesc").innerText(),/Normal/);
const trust=await page.locator("#councilinfo").innerText();await page.locator("#negotiate").click();assert.notEqual(await page.locator("#councilinfo").innerText(),trust);assert.equal(await page.locator("#negotiate").isDisabled(),true);
await page.locator("#qualitywork").click();assert.match(await page.locator("#auditinfo").innerText(),/80 \/ 100/);
await page.locator("#wageup").click();assert.equal(await page.locator("#wagedown").isDisabled(),true);
await page.locator("#overtime").click();assert.match(await page.locator("#overtime").innerText(),/End overtime/);
await page.locator("#language").selectOption("de");await layout("CEO German");assert.match(await page.locator("#counciltitle").innerText(),/Betriebsrat/);await page.locator("#language").selectOption("en");
page.once("dialog",d=>d.dismiss());await page.locator("#modehardcore").click();assert.match(await page.locator("#modedesc").innerText(),/Normal/);
page.once("dialog",d=>d.accept());await page.locator("#modehardcore").click();assert.match(await page.locator("#modedesc").innerText(),/Hardcore/);assert.match(await page.locator("#cash").innerText(),/28,000/);
await page.locator("#navfactory").click();await page.locator("#next").click();await page.locator("#navceo").click();assert.match(await page.locator("#modedesc").innerText(),/Hardcore/);await layout("Hardcore CEO");assert.deepEqual(errors,[]);
console.log("PASS "+name+": CEO layout, labour negotiation, wages, overtime, audits, bilingual controls, confirmed hardcore campaign");
await ctx.close();
}finally{await browser.close()}}}finally{if(server)server.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
