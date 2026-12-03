// Compact mandatory live acceptance. Deep gameplay/save/UI regression has
// already passed on the exact encrypted artifact BEFORE the public push.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PUBLIC_FILES,hash,exactBytes,verifyMetadata}=require('../scripts/live-release-policy.cjs');
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_MODULE);
const root='https://solaredgeps8.github.io/DruckereiManager-Play/';
const project='https://rdfitbfkwzohhpybafsf.supabase.co';
(async()=>{
 const started=Date.now(),password=process.env.GAME_PASSWORD,dir=process.env.QA_PUBLIC_DIR,commit=process.env.QA_PUBLIC_COMMIT;
 assert(password&&dir&&/^[a-f0-9]{40}$/.test(commit||''),'Missing live acceptance inputs');
 const expected=Object.fromEntries(PUBLIC_FILES.map(file=>[file,fs.readFileSync(path.join(dir,file))]));
 verifyMetadata(expected);
 const get=async file=>{
  const response=await fetch(root+(file==='index.html'?'':file)+'?release='+commit+'&smoke='+Date.now(),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(15000)});
  assert(response.ok,'HTTP '+response.status+' for '+file);
  const bytes=Buffer.from(await response.arrayBuffer());exactBytes(bytes,expected[file],file);return [file,bytes];
 };
 // .nojekyll is a build marker, not a public HTTP resource.
 const assets=await Promise.all(PUBLIC_FILES.filter(file=>file!=='.nojekyll').map(get));
 verifyMetadata({...Object.fromEntries(assets),'.nojekyll':expected['.nojekyll']});
 console.log('PASS exact public HTML, PWA manifest, worker and icons '+commit+' SHA-256 '+hash(expected['index.html']));
 const profiles=[
  ['Desktop',chromium,{viewport:{width:1440,height:900}}],
  ['Android',chromium,{...devices['Pixel 7'],viewport:{width:360,height:800}}],
  ['iPhone',webkit,devices['iPhone 13']],
  ['Tablet',chromium,{viewport:{width:768,height:1024},hasTouch:true}]
 ];
 for(const [name,engine,options] of profiles){
  const browser=await engine.launch({headless:true});
  try{
   const ctx=await browser.newContext(options),p=await ctx.newPage(),errors=[];
   p.setDefaultTimeout(15000);p.on('pageerror',e=>errors.push(e.message));
   const response=await p.goto(root+'?release='+commit+'&qa='+Date.now(),{waitUntil:'domcontentloaded',timeout:20000});
   assert(response?.ok(),name+' live navigation');
   exactBytes(await response.body(),expected['index.html'],name+' HTML');
   assert.equal(await p.locator('#factory').count(),0,name+' game must be locked');
   await p.locator('#staticrypt-password').fill(password+'-invalid');
   p.once('dialog',d=>d.accept());await p.locator('.staticrypt-decrypt-button').click();
   assert.equal(await p.locator('#factory').count(),0,name+' wrong password unlocked game');
   await p.locator('#staticrypt-password').fill(password);
   await p.locator('.staticrypt-decrypt-button').click();await p.locator('#title-view h1').waitFor();
   assert(await p.locator('[data-act=new]').isVisible(),name+' menu');
   assert.equal(await p.evaluate(()=>CLOUD_CONFIG.url),project);
   await p.locator('#navsaves').click();
   await p.locator('#cloudemail').waitFor({state:'visible'});
   assert.equal(await p.locator('#cloudregister').isVisible(),await p.evaluate(()=>CLOUD_CONFIG.inviteAccounts===true),name+' registration policy');
   // The live origin and actual backend must reject invalid credentials.
   // Use only an invented account, no registration or remote save writes.
   await p.locator('#cloudemail').fill('qa-nonexistent@example.invalid');
   await p.locator('#cloudpassword').fill('deliberately-invalid-password');
   const auth=p.waitForResponse(r=>r.url().startsWith(project+'/auth/v1/token')&&r.request().method()==='POST',{timeout:15000});
   await p.locator('#cloudlogin').click();
   const rejected=await auth;assert([400,401,422].includes(rejected.status()),name+' unexpected auth HTTP '+rejected.status());
   await p.waitForFunction(()=>document.querySelector('#cloudstatus').textContent.includes('fehlgeschlagen'));
   assert(await p.locator('#cloudcontrols').isHidden(),name+' unauthorized cloud controls');
   await p.locator('#account-close').click();
   // Short real-origin save smoke, separate per-device ephemeral storage.
   await p.locator('[data-act=new]').click();
   await p.locator('#new-form input').fill('Live QA');
   await p.locator('#new-form button').click();
   await p.locator('[data-act=rent-first][data-key=hafen]').click();
   assert.equal(await p.evaluate(()=>g.cash),8750,name+' game initialization');
   await p.locator('#journey-select').selectOption('desk');assert(await p.locator('#desk-pane').isVisible());
   await p.locator('#navsaves').click();await p.locator('#savenow').click();
   await p.waitForFunction(()=>document.querySelector('#savestatus').textContent.includes('lokal gespeichert'));
   assert.equal(await p.evaluate(()=>SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1'))).workshop.cash),8750,name+' real-origin local save');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
   assert.deepEqual(errors,[],name+' runtime errors');
   await ctx.close();
   console.log('PASS '+name+' exact live bytes, password gate, menu, navigation, local save and real auth rejection');
  }finally{await browser.close()}
 }
 console.log('PASS compact live acceptance 4/4 profiles in '+(Date.now()-started)+' ms');
})().catch(error=>{console.error(error.stack||error.message);process.exitCode=1});
