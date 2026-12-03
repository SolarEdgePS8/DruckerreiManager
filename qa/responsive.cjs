const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http');
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_MODULE);
(async()=>{
 const password=process.env.GAME_PASSWORD;assert(password);
 let server,url=process.env.QA_URL||'https://solaredgeps8.github.io/DruckereiManager-Play/';
 if(process.env.QA_HTML){
  const html=fs.readFileSync(process.env.QA_HTML);
  server=http.createServer((req,res)=>{res.setHeader('content-type','text/html; charset=utf-8');res.end(html)});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port+'/';
 }
 try{
  for(const [name,engine,opts] of [
   ['Desktop',chromium,{viewport:{width:1440,height:900}}],['Android',chromium,{...devices['Pixel 7'],viewport:{width:360,height:800}}],
   ['iPhone',webkit,devices['iPhone 13']],['Tablet',chromium,{viewport:{width:768,height:1024},hasTouch:true}],['Compact phone',chromium,{...devices['Pixel 7'],viewport:{width:320,height:568}}],['Landscape phone',webkit,{...devices['iPhone 13 landscape'],viewport:{width:844,height:390}}]
  ]){
   const b=await engine.launch({headless:true});
   try{
    const p=await b.newPage(opts),errors=[];p.on('pageerror',e=>errors.push(e.message));
    const button=(a,k)=>p.locator('[data-act="'+a+'"]'+(k?'[data-key="'+k+'"]':'')+':visible').first();
    const unlock=async()=>{
     await p.locator('#staticrypt-password').fill(password);await p.locator('.staticrypt-decrypt-button').click();
     await p.locator('#title-view h1').waitFor();
     assert.equal(await p.locator('iframe,#scene,#workshop-dialog').count(),0);
    };
    await p.goto(url+'?qa='+Date.now());assert.equal(await p.locator('#factory').count(),0);
    await p.locator('#staticrypt-password').fill(password+'-invalid');
    p.once('dialog',d=>d.accept());await p.locator('.staticrypt-decrypt-button').click();
    await unlock();assert.match(await p.locator('#session-account').textContent(),/Nicht angemeldet/);assert.match(await p.locator('#session-sync-state').textContent(),/Nur lokal/);await button('new').click();await p.locator('#new-form input').fill('Papierwerk');
    await p.locator('#new-form button').click();await button('rent-first','hafen').click();
    assert.equal(await p.evaluate(()=>g.cash),8750);
     if(await p.evaluate(()=>matchMedia('(max-width:760px), (max-width:950px) and (max-height:500px) and (pointer:coarse)').matches)){const nav=p.locator('#journey-nav'),choose=nav.locator('#journey-select');assert(await nav.isVisible());assert.equal(await p.locator('.main-tabs,.detail-nav,#mobile-nav').count(),0);assert.equal(await choose.locator('option').count(),13);await choose.selectOption('desk');assert(await p.locator('#desk-pane').isVisible());await choose.selectOption('hall');assert(await p.locator('#hall-pane').isVisible());assert.equal(await p.evaluate(()=>document.querySelector('.station-panel').getBoundingClientRect().top<document.querySelector('.factory').getBoundingClientRect().top),true);await nav.locator('#mobile-pause').tap();assert.equal(await p.evaluate(()=>speed),1);await nav.locator('#mobile-pause').tap();assert.equal(await p.evaluate(()=>speed),0);assert.equal(await choose.inputValue(),'hall');const rect=await nav.boundingBox();assert(rect.y>=0&&rect.y+rect.height<=p.viewportSize().height+1);console.log('PASS '+name+' unified navigation, workbench first, sticky pause and safe bottom bar');}
    await p.locator('#navsaves').click();
    assert.equal(await p.evaluate(()=>!!window.GameI18n),true,name+' language layer loaded');
    await p.locator('#account-language').selectOption('en');
    await p.waitForFunction(()=>document.documentElement.lang==='en'&&window.GameI18n?.language==='en');
    assert.match(await p.locator('#navsaves').innerText(),/Profile/);
    assert.equal(await p.locator('#journey-select option[value=hall]').textContent(),'Factory floor');
    await p.locator('#account-close').click();
    assert(await p.locator('.career-shortcut').count()>0);assert(await p.locator('.command-center').isVisible());assert.match(await p.locator('.command-title').innerText(),/Command centre/);await p.locator('.command-actions [data-key=planning]').first().click();assert(await p.locator('.plan-board').isVisible());await p.locator('#journey-select').selectOption('desk');await p.locator('#desk-pane .dispatch-settings summary').click();await p.locator('#desk-pane [data-change=dispatch-policy]').selectOption('value');assert.equal(await p.evaluate(()=>dispatchPolicy(findSite())),'value');await p.locator('#desk-pane [data-change=dispatch-policy]').selectOption('deadline');await p.locator('#journey-select').selectOption('hall');
    assert(await p.locator('#character-quick .character-quick-button').isVisible());assert.match(await p.locator('#character-quick').innerText(),/Choose character/);
    assert(await p.locator('.career-hud').isVisible());assert(await p.locator('.career-hud progress').count()>=1);
    await p.locator('#journey-select').selectOption('career');assert.equal(await p.locator('#other-pane h2').first().innerText(),'Career');assert.equal(await p.locator('.character-class .character-portrait').count(),6);assert.equal(await p.locator('.character-class [data-act=director-character]').count(),6);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' character layout overflow');assert.equal(await p.locator('.career-node').count(),105);assert.equal(await p.locator('.career-pips').count(),105);assert.equal(await p.locator('.career-trophy').count(),129); assert.equal(await p.locator('[data-act=director-focus]').count(),4);assert(await p.locator('.career-summary').isVisible());assert.equal(await p.locator('.legend-path').count(),8);await p.locator('.legend-path summary').first().click();assert(await p.locator('.legend-keystone').first().isVisible());assert.equal(await p.locator('details[data-keep^=career-track-]').count(),4);await p.locator('details[data-keep=career-track-production] summary').click();assert(await p.locator('details[data-keep=career-track-production]').evaluate(el=>el.open)); // native order/workbench integration
    for(const key of ['desk','layout','studio','director','career','machines','staff','warehouse','regions','market','money','hall']){
     await p.locator('#journey-select').selectOption(key);
     const expected={studio:'Prepress studio',director:'Management',career:'Career',machines:'Machine fleet',staff:'Staff',warehouse:'Warehouse & transport',regions:'Sites',market:'Sales',money:'Finances'}[key];
     if(expected)assert.equal(await p.locator('#other-pane h2').first().innerText(),expected,name+' translated '+key);
     if(key==='layout')assert.equal(await p.locator('#other-pane h2').first().innerText(),'Factory layout',name+' translated layout');
     if(key==='hall')assert.equal(await p.locator('#hall-pane h2').first().innerText(),'Workbench',name+' translated hall');
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+key);
    }
    await p.locator('#navsaves').click();await p.locator('#account-language').selectOption('de');
    await p.waitForFunction(()=>document.documentElement.lang==='de');
    assert.match(await p.locator('#navsaves').innerText(),/Profil/);
    assert.equal(await p.locator('#journey-select option[value=hall]').textContent(),'Werkhalle');
    await p.locator('#account-close').click();await p.locator('#journey-select').selectOption('planning');assert(await p.locator('.plan-board').isVisible());await p.locator('#journey-select').selectOption('hall');
    await p.locator('#journey-select').selectOption('director');assert.equal(await p.locator('.industry-finance,.industry-team,.industry-digital,.industry-market,.industry-network,.industry-events,.industry-balance').count(),7);
    await button('director-industry','card-upgrade').click();assert.match(await p.locator('.industry-finance').innerText(),/Classic/);
    await button('director-industry','card-toggle').click();assert.equal(await p.evaluate(()=>Career.brief().expansion.cardOn),true);
    await button('director-industry','card-toggle').click();await button('director-ceo','negotiate').click();
    assert.equal(await p.evaluate(()=>g.cash),8150);
    await button('director-biz','loan').click();assert.equal(await p.evaluate(()=>g.cash),18150);
    await button('director-biz','repay').click();assert.equal(await p.evaluate(()=>g.debt),0);
    await p.locator('#journey-select').selectOption('studio');assert(await p.locator('.career-overview').isVisible());assert(await p.locator('.career-node').count()>=5);await button('studio-start','0').click();
    await p.locator('#game-head [data-act=speed][data-key="1"]').click();await p.waitForFunction(()=>g.t>0);
    await p.locator('#navsaves').click();assert(await p.locator('#savenow').isVisible());if(await p.evaluate(()=>matchMedia('(max-width:760px), (max-width:950px) and (max-height:500px) and (pointer:coarse)').matches)){const rect=await p.locator('#savenow').boundingBox();assert(rect&&rect.y+rect.height<=p.viewportSize().height,'Save now visible without scrolling');}assert.match(await p.locator('#savenow').innerText(),/Jetzt speichern/);await p.locator('#savenow').click();assert.match(await p.locator('#savestatus').innerText(),/lokal gespeichert/);await p.locator('#manualsave').click();
    const downloading=p.waitForEvent('download');await p.locator('#exportsave').click();
    const file=JSON.parse(fs.readFileSync(await (await downloading).path(),'utf8'));
    assert.equal(file.workshop.cash,file.cash);assert.equal(file.mgmt.trust,95);assert(file.workshop.sites[0].studio.active);
    await p.locator('#savefile').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
    await p.waitForFunction(()=>document.querySelector('#savestatus').textContent.includes('Ungültig'));
    await p.locator('#username').fill('Zweite Firma');await p.locator('#createprofile').click();
    await p.locator('#account-close').click();assert.equal(await button('new').innerText(),'Neues Spiel starten');
    await button('new').click();await p.locator('#new-form input').fill('Zweite Werke');await p.locator('#new-form button').click();await button('rent-first','hafen').click();
    const secondCash=await p.evaluate(()=>g.cash);assert.equal(secondCash,8750);
    await p.locator('#profile-context').click();await p.locator('#profileselect').selectOption('guest');await p.locator('#switchprofile').click();
    assert(await p.locator('#accounts').isVisible());assert.match(await p.locator('#activeprofile').innerText(),/Gast/);
    await p.locator('#account-close').click();await p.locator('#navsaves').click();await p.locator('#profileselect').selectOption('zweite firma');await p.locator('#switchprofile').click();
    assert.match(await p.locator('#activeprofile').innerText(),/Zweite Firma/);
    assert.equal(await button('new').innerText(),'Firma fortsetzen');await p.locator('#account-close').click();await button('new').click();assert.equal(await p.evaluate(()=>g.cash),secondCash);
    await p.locator('#profile-context').click();await p.locator('#profileselect').selectOption('guest');await p.locator('#switchprofile').click();
    await p.locator('#logout').click();await unlock();assert.equal(await p.evaluate(()=>document.documentElement.lang),'de');await button('new').click();
    assert.equal(await p.evaluate(()=>g.cash),file.cash);assert.equal(await p.locator('#company-title').innerText(),'PAPIERWERK');
    // Exercise a genuinely >1 MB legacy JSON import in the actual decrypted browser.
    await p.locator('#navsaves').click();
    const large=await p.evaluate(()=>{
      const state=SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1')));
      const world=state.workshop,site=world.sites[0];
      for(let i=0;i<1200;i++){
        const j=quoteCustom(world,site,'label',500+i,'Archiv '+i,90);
        if(!j)throw Error('Large QA order failed '+i);
        j.phase='paid';j.printed=500+i;
        j.archive=Array.from({length:12},(_,k)=>({t:k*60000,text:'Auftrag '+i+' – Produktionsschritt '+k+' / Freigabe, Qualitätsprüfung, Material und Versand ✓'}));
      }
      return JSON.stringify(state);
    });
    const largeBytes=Buffer.byteLength(large),expected=JSON.parse(large);
    assert.ok(largeBytes>1000000,name+' legacy file must exceed 1 MB');
    p.once('dialog',d=>d.accept());
    await p.locator('#savefile').setInputFiles({name:'large-career.json',mimeType:'application/json',buffer:Buffer.from(large)});
    await p.waitForFunction(()=>document.querySelector('#savestatus').textContent.includes('importiert'));
    const snapshot=await p.evaluate(()=>{
      const raw=localStorage.getItem('druckereimanager-alpha-v1'),envelope=JSON.parse(raw);
      return {stored:raw.length,encoding:envelope.encoding,state:SaveCodec.unpack(envelope)};
    });
    assert.equal(snapshot.encoding,'lz-utf8-v1');assert.ok(snapshot.stored<1000000);
    assert.deepEqual(snapshot.state.workshop,expected.workshop);
    assert.equal(snapshot.state.xp,expected.xp);assert.equal(snapshot.state.cash,expected.cash);assert(await p.locator('#restoreprevious').isEnabled());assert.equal(await p.evaluate(()=>SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1:previous'))).workshop.name),expected.workshop.name);
    await p.locator('#manualsave').click();
    const bigDownload=p.waitForEvent('download');await p.locator('#exportsave').click();
    const exported=JSON.parse(fs.readFileSync(await (await bigDownload).path(),'utf8'));
    assert.equal(exported.encoding,'lz-utf8-v1');
    assert.deepEqual(await p.evaluate(e=>SaveCodec.unpack(e).workshop,exported),expected.workshop);
    await p.locator('#logout').click();await unlock();
    const persisted=await p.evaluate(()=>SaveCodec.unpack(JSON.parse(localStorage.getItem('druckereimanager-alpha-v1'))));
    assert.deepEqual(persisted.workshop,expected.workshop);
    await button('new').click();await p.locator('#journey-select').selectOption('career');
    assert.equal(await p.locator('.character-class .character-portrait').count(),6);
    p.once('dialog',d=>d.dismiss());await p.locator('.character-class [data-key=class-visionary]').click();assert.equal(await p.evaluate(()=>Career.characterBrief().classId),null);
    p.once('dialog',d=>d.accept());await p.locator('.character-class [data-key=class-visionary]').click();
    assert.equal(await p.evaluate(()=>Career.characterBrief().classId),'visionary');
    assert.equal(await p.locator('.character-identity .character-portrait').count(),1);assert.equal(await p.locator('#character-quick .character-portrait-small').count(),1);
    await p.locator('.character-effects summary').click();assert.equal(await p.locator('.character-effect').count(),11);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' active character overflow');
    assert.equal(await p.locator('.character-attribute').count(),6);
    assert.equal(await p.locator('.goal-track').count(),8);assert.equal(await p.locator('.goal-row').count(),47);assert(await p.locator('.goals-hud').isVisible());
    await p.locator('details[data-keep=goals-sites] summary').click();await p.locator('details[data-keep=goals-sites] [data-key=claim-sites-1]').click();assert.equal(await p.evaluate(()=>Career.careerGoalsBrief().claimed),1);
    await p.locator('details[data-keep=goals-orders] summary').click();await p.locator('details[data-keep=goals-orders] [data-key=track-orders-1]').click();assert.equal(await p.evaluate(()=>Career.careerGoalsBrief().tracked.id),'orders-1');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' career goals overflow');
    await p.locator('#journey-select').selectOption('director');assert(await p.locator('.emergency-panel').isVisible());await p.locator('details[data-keep=emergency-prevention] summary').click();assert.equal(await p.locator('.emergency-panel [data-act=director-disaster]').count(),6);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' emergency panel overflow');
    assert.deepEqual(errors,[]);
    console.log('PASS '+name+' large legacy import, compact local persistence, manual slot and lossless file export: '+largeBytes+' bytes -> '+snapshot.stored+' bytes');
    console.log('PASS '+name+' unlock, native navigation, unified balance, studio, saves, isolation and resume');
   }finally{await b.close()}
  }
 }finally{if(server)server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
