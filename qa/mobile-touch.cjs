const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http');
const {chromium,webkit,devices}=require(process.env.PLAYWRIGHT_MODULE);
// Real browser geometry and hit testing, not only screenshot dimensions.
async function auditOverview(p,name,dir){
 fs.mkdirSync(dir,{recursive:true});
 const toggle=p.locator('#site-figures-toggle'),panel=p.locator('#site-figures-panel');
 const open=async()=>{await p.evaluate(()=>scrollTo(0,0));await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');assert(await panel.isVisible());};
 const check=async()=>{
  const geometry=await p.evaluate(()=>{
   const r=id=>document.querySelector(id).getBoundingClientRect();
   const panel=r('#site-figures-panel'),header=r('.site-context'),anchor=r('#journey-anchor');
   return {left:panel.left,right:panel.right,width:innerWidth,bottom:panel.bottom,anchor:anchor.top,header:header.bottom,position:getComputedStyle(document.querySelector('#site-figures-panel')).position,overflow:document.documentElement.scrollWidth>innerWidth+1};
  });
  assert(geometry.position==='static'&&geometry.left>=-1&&geometry.right<=geometry.width+1&&geometry.bottom<=geometry.header+1&&geometry.bottom<=geometry.anchor+1&&!geometry.overflow,name+' overview must stay within normal flow '+JSON.stringify(geometry));
  for(const sel of ['#journey-select','#character-quick .character-quick-button']){
   const loc=p.locator(sel);await loc.scrollIntoViewIfNeeded();
   const hit=await loc.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));});
   assert(hit,name+' overview must not cover '+sel);
  }
 };
 const initialTheme=await p.locator('html').getAttribute('data-theme');
 for(let i=0;i<2;i++){
  await open();await check();
  await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:dir+'/overview-'+i+'-open.png',animations:'disabled'});
  await toggle.click();assert(await panel.isHidden());assert.equal(await toggle.getAttribute('aria-expanded'),'false');
  await p.evaluate(()=>scrollTo(0,0));await p.locator('#theme').click();
 }
 assert.equal(await p.locator('html').getAttribute('data-theme'),initialTheme);
 await open();await toggle.focus();await p.keyboard.press('Escape');assert(await panel.isHidden());
 await open();await p.locator('#journey-select').selectOption('money');assert(await panel.isHidden());assert.equal(await toggle.getAttribute('aria-expanded'),'false');
 await p.locator('#journey-select').selectOption('hall');
 await p.evaluate(()=>scrollTo(0,0));
}
(async()=>{
 const {bundleWorkshop}=await import('../scripts/bundle-workshop.mjs');const html=bundleWorkshop(fs.readFileSync('game/index.html','utf8'),'game/werkstatt');
 const server=http.createServer((req,res)=>{res.setHeader('content-type','text/html; charset=utf-8');res.end(html)});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 try{for(const [name,engine,opts] of [
 ['Compact',chromium,{...devices['Pixel 7'],viewport:{width:320,height:568}}],
 ['Android',chromium,{...devices['Pixel 7'],viewport:{width:360,height:800}}],
 ['iPhone',webkit,devices['iPhone 13']],
 ['Landscape',webkit,{...devices['iPhone 13 landscape'],viewport:{width:844,height:390}}]
 ]){
 const b=await engine.launch();try{
 const ctx=await b.newContext(opts),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 const tap=async(sel)=>p.locator(sel).first().tap();
 await p.goto(url);await tap('[data-act=new]');await p.locator('#new-form input').fill('Mobile QA');await tap('#new-form button');await tap('[data-act=rent-first][data-key=hafen]');
 await auditOverview(p,name,'qa-artifacts/'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-'));
 const quick=p.locator('#character-quick .character-quick-button');assert(await quick.isVisible());assert.match(await quick.innerText(),/Charakter wählen/);await quick.tap();assert.equal(await p.evaluate(()=>pane),'career');assert(await p.locator('.character-panel').isVisible());await p.locator('#journey-select').selectOption('hall');
 const nav=p.locator('#journey-nav');assert(await nav.isVisible(),name+' unified navigation visible');assert.equal(await p.locator('.main-tabs,.detail-nav,#mobile-nav').count(),0);assert.equal(await p.locator('#journey-select option').count(),13);const rect=await nav.boundingBox(),v=p.viewportSize();assert(rect.y+rect.height<=v.height+1);assert(rect.width<=v.width+1);
 for(const button of await nav.locator('button').all()){const r=await button.boundingBox();assert(r.width>=44&&r.height>=44,name+' dock touch target');}
 assert(await p.evaluate(()=>document.querySelector('.station-panel').getBoundingClientRect().top<document.querySelector('.factory').getBoundingClientRect().top));
 await p.locator('#journey-select').selectOption('hall');await tap('#workbench [data-act=hall-offers]');assert(await p.locator('#dialog').isVisible());await tap('#dialog [data-act=order-new]');assert.equal(await p.evaluate(()=>findSite().shop.jobs.length),1);
 await p.locator('#journey-select').selectOption('planning');assert(await p.locator('.plan-board').isVisible());await tap('.plan-job [data-act=job-priority]');assert.equal(await p.evaluate(()=>findSite().shop.jobs[0].priority),true);
 await tap('.plan-job [data-act=job-priority]');assert.equal(await p.evaluate(()=>findSite().shop.jobs[0].priority),false);
 await tap('#mobile-pause');assert.equal(await p.evaluate(()=>speed),1);await tap('#mobile-pause');assert.equal(await p.evaluate(()=>speed),0);
 for(const key of ['hall','desk','planning','director','career']){await p.locator('#journey-select').selectOption(key);assert.equal(await p.locator('#journey-select').inputValue(),key);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+key+' overflow')}
 // Audit every native area at viewport top, middle and bottom, including history traversal.
 const allAreas=['hall','desk','planning','layout','director','studio','career','machines','staff','warehouse','regions','market','money'];
 const shotDir='qa-artifacts/'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-');fs.mkdirSync(shotDir,{recursive:true});
 for(const key of allAreas){
  await p.locator('#journey-select').selectOption(key);
  assert.equal(await p.evaluate(()=>pane),key);
  assert.equal(await p.locator('#journey-select').inputValue(),key);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+key+' overflow');
  const current=p.locator(key==='hall'?'#hall-pane':key==='desk'?'#desk-pane':'#other-pane');
  assert(await current.isVisible());
  assert(await current.evaluate(el=>Boolean(el.compareDocumentPosition(document.querySelector('#command-center'))&Node.DOCUMENT_POSITION_FOLLOWING)),name+' '+key+' task-first DOM');
  assert(await p.evaluate(()=>Boolean(document.querySelector('#command-center').compareDocumentPosition(document.querySelector('#career-hud'))&Node.DOCUMENT_POSITION_FOLLOWING)));
  const pageStart=await p.evaluate(()=>scrollY);
  for(const [suffix,ratio] of [['top',0],['middle',.5],['bottom',1]]){
   await p.evaluate(({r,start})=>window.scrollTo({top:start+r*Math.max(0,document.documentElement.scrollHeight-innerHeight-start),behavior:'instant'}),{r:ratio,start:pageStart});
   await p.screenshot({path:shotDir+'/'+key+'-'+suffix+'.png',animations:'disabled'});
   assert(await nav.isVisible());
   assert(await p.locator('#journey-select').evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),name+' area select is genuinely reachable');
    const chip=await quick.boundingBox();assert(chip&&chip.y>=-1&&chip.y+chip.height<=v.height+1,name+' character shortcut inside viewport');
   const dock=await nav.boundingBox();assert(dock&&dock.y>=0&&dock.y+dock.height<=v.height+1,name+' dock viewport');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
 }
 // Use an actual viewport-coordinate touch for visible sticky history controls.
 // Locator.tap may first invoke scrollIntoViewIfNeeded and change the very
 // scroll offset being tested. Assert visibility and real hit-testing rather
 // than forcing or clicking through an overlay. Keep the 3px restoration gate.
 const historyTap=async(sel)=>{
  const hit=await p.locator(sel).evaluate(button=>{
   const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
   return {x,y,width:r.width,height:r.height,scroll:scrollY,hit:button.contains(document.elementFromPoint(x,y)),enabled:!button.disabled,visible:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1};
  });
  assert(hit.enabled&&hit.visible&&hit.hit&&hit.width>=44&&hit.height>=44,name+' history control must be visible and genuinely tappable '+JSON.stringify(hit));
  await p.evaluate(()=>{window.__qaHistoryPointer=null;document.addEventListener('pointerdown',e=>{window.__qaHistoryPointer={scroll:scrollY,action:e.target.closest('button')?.dataset.act};},{once:true,capture:true});});
  await p.touchscreen.tap(hit.x,hit.y);
  const event=await p.evaluate(()=>window.__qaHistoryPointer);
  assert(event&&Math.abs(event.scroll-hit.scroll)<=3,name+' physical touch must not scroll before history dispatch '+JSON.stringify({hit,event}));
 };
 const moneyOffset=await p.evaluate(()=>scrollY);
 assert(moneyOffset>3,name+' finance page must actually be scrolled');
 await historyTap('#journey-back');assert.equal(await p.evaluate(()=>pane),'market');
 await historyTap('#journey-back');assert.equal(await p.evaluate(()=>pane),'regions');
 await historyTap('#journey-forward');assert.equal(await p.evaluate(()=>pane),'market');
 await historyTap('#journey-forward');assert.equal(await p.evaluate(()=>pane),'money');
 await p.waitForFunction(y=>Math.abs(scrollY-y)<=3,moneyOffset,{timeout:2000}).catch(async()=>{assert.fail(name+' history scroll restoration: '+JSON.stringify(await p.evaluate(expected=>({expected,actual:scrollY,max:document.documentElement.scrollHeight-innerHeight,navTop:document.querySelector('#journey-nav').getBoundingClientRect().top}),moneyOffset)));});
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 assert(Math.abs(await p.evaluate(()=>scrollY)-moneyOffset)<=3,name+' stable history scroll restoration');
 await historyTap('#journey-back');await p.locator('#journey-select').selectOption('hall');assert(await p.locator('#journey-forward').isDisabled());
 await p.locator('#journey-select').selectOption('director');await tap('.living-panel [data-key=enable]');assert.equal(await p.evaluate(()=>g.living.enabled),true);await tap('.living-panel [data-key=pv]');assert.equal(await p.evaluate(()=>livingSite(g,findSite()).pv),1);await p.locator('.world-panel summary').tap();assert(await p.locator('.world-panel [data-key=hall]').isVisible());await p.locator('.world-panel [data-key=hall]').tap();assert(await p.evaluate(()=>worldState(g).halls[findSite().id].due>0));await p.locator('.living-panel [data-change=graphics]').selectOption('eco');assert.equal(await p.evaluate(()=>document.documentElement.dataset.graphics),'eco');
 await tap('#navsaves');assert(await p.locator('#savenow').isVisible());const s=await p.locator('#savenow').boundingBox();assert(s.y>=0&&s.y+s.height<=v.height+1,name+' save button above fold '+JSON.stringify(s));await tap('#savenow');assert.match(await p.locator('#savestatus').innerText(),/lokal gespeichert/);
 await p.locator('#account-language').selectOption('en');await tap('#account-close');assert.equal(await nav.locator('option[value=desk]').textContent(),'Orders');await p.locator('#journey-select').selectOption('desk');
 await p.locator('#journey-select').selectOption('career');assert.equal(await p.locator('.character-class .character-portrait').count(),6);assert.match(await p.locator('.character-panel h3').innerText(),/Your character/);
 for(const card of await p.locator('.character-class').all()){const r=await card.locator('button').boundingBox();assert(r&&r.height>=44&&r.width>=44,name+' character touch target');}
 p.once('dialog',d=>d.dismiss());await tap('.character-class [data-key=class-operator]');assert.equal(await p.evaluate(()=>Career.characterBrief().classId),null);
 p.once('dialog',d=>d.accept());await tap('.character-class [data-key=class-operator]');assert.equal(await p.evaluate(()=>Career.characterBrief().classId),'operator');assert.equal(await p.locator('.character-identity .character-portrait').count(),1);assert.equal(await p.locator('.character-hud .character-portrait-small').count(),1);assert.match(await quick.innerText(),/Level/);assert.match(await quick.innerText(),/attribute points/);await p.locator('#journey-select').selectOption('hall');await quick.tap();assert.equal(await p.evaluate(()=>pane),'career');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' character overflow');
 assert.equal(await p.locator('.character-attribute').count(),6);assert(await p.locator('.character-stress progress').isVisible());assert.match(await p.locator('.character-panel .character-help').innerText(),/No points available/);assert.equal(await p.locator('.character-attribute button:disabled').count(),6);await tap('.character-effects summary');assert.equal(await p.locator('.character-effects').evaluate(el=>el.open),true);assert.equal(await p.locator('.character-effect').count(),11);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' expanded character effects overflow');
 assert.equal(await p.locator('.goal-track').count(),8);assert.equal(await p.locator('.goal-row').count(),47);assert(await p.locator('.goals-hud').isVisible());
 await tap('details[data-keep=goals-sites] summary');await tap('details[data-keep=goals-sites] [data-key=claim-sites-1]');assert.equal(await p.evaluate(()=>Career.careerGoalsBrief().claimed),1);
 await tap('details[data-keep=goals-orders] summary');await tap('details[data-keep=goals-orders] [data-key=track-orders-1]');assert.equal(await p.evaluate(()=>Career.careerGoalsBrief().tracked.id),'orders-1');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' goal panel overflow');
 await p.reload();await tap('[data-act=new]');assert.equal(await p.evaluate(()=>Career.characterBrief().classId),'operator');assert.equal(await p.evaluate(()=>Career.careerGoalsBrief().claimed),1);assert.equal(await p.evaluate(()=>Career.careerGoalsBrief().tracked.id),'orders-1');assert.equal(await p.locator('.character-hud .character-portrait-small').count(),1);assert.equal(await p.locator('#character-quick .character-portrait-small').count(),1);
 await p.locator('#journey-select').selectOption('director');assert(await p.locator('.emergency-panel').isVisible());await tap('details[data-keep=emergency-prevention] summary');assert.equal(await p.locator('.emergency-panel [data-act=director-disaster]').count(),6);
 const cash=await p.evaluate(()=>g.cash);if(cash>=450){await tap('.emergency-panel [data-key=prevent-it]');assert.equal(await p.evaluate(()=>Career.disasterBrief().prevention.find(x=>x.id==='it').level),1);}
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' emergency panel overflow');
 assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+name+' real touch: first order, priority on/off, pause/resume, 5 screens, no page overflow, save above fold and English dock');
 }finally{await b.close()}
 }
 for(const [profile,opts] of [['desktop',{viewport:{width:1440,height:900}}],['tablet',{viewport:{width:768,height:1024},hasTouch:true}]]){
 const desktop=await chromium.launch();try{
  const p=await desktop.newPage(opts),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.locator('[data-act=new]').click();await p.locator('#new-form input').fill('Desktop QA');await p.locator('#new-form button').click();await p.locator('[data-act=rent-first][data-key=hafen]').click();
  await auditOverview(p,profile,'qa-artifacts/'+profile);
  const chip=p.locator('#character-quick .character-quick-button');assert(await chip.isVisible());await chip.click();assert.equal(await p.evaluate(()=>pane),'career');
  const dir='qa-artifacts/'+profile;fs.mkdirSync(dir,{recursive:true});
  for(const key of ['hall','desk','planning','layout','director','studio','career','machines','staff','warehouse','regions','market','money']){
   await p.locator('#journey-select').selectOption(key);assert.equal(await p.evaluate(()=>pane),key);
   const pageStart=await p.evaluate(()=>scrollY);
  for(const [suffix,ratio] of [['top',0],['middle',.5],['bottom',1]]){
    await p.evaluate(({r,start})=>window.scrollTo({top:start+r*Math.max(0,document.documentElement.scrollHeight-innerHeight-start),behavior:'instant'}),{r:ratio,start:pageStart});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Desktop '+key+' overflow');
    await p.screenshot({path:dir+'/'+key+'-'+suffix+'.png',animations:'disabled'});
   }
  }
  await p.locator('#journey-back').click();assert.equal(await p.evaluate(()=>pane),'market');
  await p.locator('#journey-forward').click();assert.equal(await p.evaluate(()=>pane),'money');
  assert.equal(await p.locator('.main-tabs,.detail-nav,#mobile-nav').count(),0);assert.equal(await p.locator('#journey-select option').count(),13);assert.deepEqual(errors,[]);await p.close();console.log('PASS '+profile+' all areas and history');
 }finally{await desktop.close()}
 }
 }finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
