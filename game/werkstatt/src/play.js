'use strict';

const el=id=>document.getElementById(id);
const euro=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'});
const decimal=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
const saveDate=new Intl.DateTimeFormat('de-DE',{dateStyle:'medium',timeStyle:'short'});
const money=value=>euro.format(value);
const number=value=>decimal.format(value);
const safe=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const SAVE_KEY='druckschicht.tycoon.v2';
const LEGACY_KEY='druckschicht.v1';
const THEME_KEY='druckschicht.theme';
const mountCache=new Map();
const referenceTheme=window.matchMedia('(prefers-color-scheme: dark)');
let g=null, viewMode='menu', pane='hall', speed=0, autoSlot=null, task=null, saveMessage='', timer=null, hiddenAt=0;
let regionFocus=null, themePreference=null;
let detailOpen=false;
// UI-only page history; never serialized in a save or shared between profiles.
let journey=[], journeyIndex=-1, journeyOwner=null;
let journeyScrollToken=0, journeyPointerScroll=null;
let shiftRecap=null;
let selectedOperator=0;
const openDetails=new Set();
let holdRenderUntil=0;
const RUN_REQUIRED=new Set(['staff-wait','order-do','order-wait','reassign-job','prep-pack','production-start','decision-wait','buy','print','finish','ship','machine-service','service-wait','talk']);
function pauseBlocked(action) { return speed===0&&RUN_REQUIRED.has(action); }
function awayBlocked(action) {
  if(!g?.founderSchedule||founderHours(g).here)return false;
  return action==='talk'||(!g.playerDispatch||selectedOperator===0)&&['buy','print','finish','ship'].includes(action);
}
const orderBids=new Map();
let transferForm={ destination:'', lane:'raw', key:'paper', qty:'1' };

function read(key,fallback) {
  try { const value=localStorage.getItem(key); return value===null?fallback:JSON.parse(value); }
  catch { return fallback; }
}
try { themePreference=localStorage.getItem(THEME_KEY); } catch { themePreference=null; }

function applyTheme() {
  const dark=(themePreference??(referenceTheme.matches?'dark':'light'))==='dark';
  document.documentElement.dataset.theme=dark?'dark':'light';
  el('theme').setAttribute('aria-pressed',String(dark));
  document.querySelector('meta[name=theme-color]').setAttribute('content',dark?'#182425':'#ecf0e7');
}
try{document.documentElement.dataset.graphics=localStorage.getItem('druckereimanager-graphics')||'auto'}catch{}
referenceTheme.addEventListener('change',applyTheme);
applyTheme();

const findSite=()=>g?.sites.find(site=>site.id===g.selected)??g?.sites[0];
const headlines={
  planning:['Produktionsplan',''],
  career:['Karriere','Talente und Meisterschaften'],
  director:['Betriebsleitung','Personal, Investitionen und Fähigkeiten im laufenden Betrieb'],
  studio:['Vorstufenstudio','Kundenprojekte, Workflow-Automation und digitale Freigaben'],
  layout:['Grundriss',''],
  machines:['Maschinenpark','Konfiguriere Druckverfahren und baue die Weiterverarbeitung passend zum Sortiment aus.'],
  staff:['Personal','Fähigkeiten, Schichtleistung und Löhne entwickeln sich mit der Arbeit. Neue Bewerbungen rücken nach jeder Einstellung nach.'],
  warehouse:['Lager & Transporte','Material, Zwischenprodukte und fertige Ware teilen sich zwei getrennte Kapazitäten.'],
  regions:['Standorte','Kaufe weitere Hallen, um neue Märkte, Lagerflächen und Lieferanten zu erschließen.'],
  market:['Absatz','Passe Preise pro Standort an und entscheide zwischen Marktverkauf und terminierten Aufträgen.'],
  money:['Finanzen','Verfolge Deckungsbeiträge, laufende Kosten und die Liquidität deiner Standorte.']
};

function clock(t) {
  const minutes=480+Math.floor(t/HOUR*60+.0001);
  return 'Tag '+(sameDay(t)+(g?.calendarOffset||0))+' · '+String(Math.floor(minutes/60)%24).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
}
function businessDate(t) {
  const index=monthAt(t);
  const day=(sameDay(t)-1)%30+1;
  return String(day).padStart(2,'0')+'.'+String(index%12+1).padStart(2,'0')+'. · Jahr '+(Math.floor(index/12)+1);
}
function timeLeft(t) {
  const m=Math.max(0,Math.ceil(t/HOUR*60));
  return m>=60?Math.floor(m/60)+' h '+m%60+' min':m+' min';
}
function formatKey(key) { return safe(key??''); }
function button(action,key,label,{primary=false,disabled=false,css=''}={}) {
  disabled=disabled||pauseBlocked(action)||awayBlocked(action);
  return '<button type="button" class="'+(primary?'primary ':'')+css+'" data-act="'+action+'" data-key="'+formatKey(key)+'" data-focus="'+action+'-'+formatKey(key)+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
}
function option(value,label,selected,disabled=false) {
  return '<option value="'+formatKey(value)+'" '+(selected?'selected ':'')+(disabled?'disabled':'')+'>'+safe(label)+'</option>';
}
function stat(label,value) { return '<div class="stat"><span>'+label+'</span><strong>'+value+'</strong></div>'; }
function pill(value,cls='') { return '<span class="pill '+cls+'">'+value+'</span>'; }
function signed(value) { return '<span class="'+(value<0?'bad':'good')+'">'+money(value)+'</span>'; }
function meter(value,hot=false) { return '<div class="meter'+(hot?' hot':'')+'" aria-hidden="true"><i style="width:'+Math.min(100,Math.max(0,value*100))+'%"></i></div>'; }
function heading(title,body='') { return '<div class="heading"><div><h2>'+title+'</h2>'+(body?'<p>'+body+'</p>':'')+'</div></div>'; }
function selectChange(action,key,label,options) {
  return '<label class="field">'+label+'<select data-change="'+action+'" data-key="'+formatKey(key)+'" data-focus="'+action+'-'+formatKey(key)+'">'+options+'</select></label>';
}
function mount(id,html) {
  if(mountCache.get(id)===html) return;
  const node=el(id);
  const active=node.contains(document.activeElement)?document.activeElement:null;
  const focused=active?.dataset.focus;
  const focusedAction=active?.matches('button[data-act]')?[active.dataset.act,active.dataset.key??'']:null;
  for(const detail of node.querySelectorAll('details[data-keep]')) {
    if(detail.open)openDetails.add(detail.dataset.keep);
    else openDetails.delete(detail.dataset.keep);
  }
  node.innerHTML=DOMPurify.sanitize(html);
  for(const detail of node.querySelectorAll('details[data-keep]'))detail.open=openDetails.has(detail.dataset.keep);
  if(focused) node.querySelector('[data-focus="'+CSS.escape(focused)+'"]')?.focus({preventScroll:true});
  else if(focusedAction){[...node.querySelectorAll('button[data-act]')].find(x=>x.dataset.act===focusedAction[0]&&(x.dataset.key??'')===focusedAction[1]&&!x.disabled)?.focus({preventScroll:true});}
  mountCache.set(id,html);
}
function alertUser(message) {
  if(!message) return;
  const node=el('toast');
  node.textContent=message;node.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>{node.hidden=true;},4200);
}

function saves() {
  const stored=read(SAVE_KEY,{ slots:[] });
  return Array.isArray(stored?.slots)?stored.slots.filter(slot=>slot?.game?.version===2&&Array.isArray(slot.game.sites)):[];
}
function oldSave() {
  const legacy=read(LEGACY_KEY,null);
  return legacy?.version===1&&Number.isFinite(legacy.cash)&&Array.isArray(legacy.workers)?legacy:null;
}
function clearGameSaves() {
  localStorage.removeItem(SAVE_KEY);
  localStorage.removeItem(LEGACY_KEY);
}
function applyRequestedSaveReset() {
  const reset=document.documentElement.dataset.resetSaves;
  if(!reset)return;
  const marker=SAVE_KEY+'.reset';
  try {
    if(localStorage.getItem(marker)===reset)return;
    clearGameSaves();
    localStorage.setItem(marker,reset);
  } catch {
    saveMessage='Der Browser hat das Zurücksetzen der Spielstände blockiert.';
  }
}
// Never reset existing saves automatically, including across releases.
function deleteSaveSlot(key) {
  try {
    if(key==='all')clearGameSaves();
    else if(key==='legacy')localStorage.removeItem(LEGACY_KEY);
    else localStorage.setItem(SAVE_KEY,JSON.stringify({ version:1,slots:saves().filter(slot=>slot.id!==key) }));
    return true;
  } catch {
    alertUser('Der Spielstand konnte nicht gelöscht werden. Prüfe den Browserspeicher.');
    return false;
  }
}
function makeID() { return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8); }
function storeSlot(id,label,idle=false) {
  if(!g) return false;
  try {
    const slots=saves().filter(slot=>slot.id!==id);
    slots.unshift({id,label,savedAt:Date.now(),idle,auto:id===autoSlot,game:{...g,notice:''}});
    localStorage.setItem(SAVE_KEY,JSON.stringify({ version:1,slots }));
    saveMessage='Gespeichert um '+new Intl.DateTimeFormat('de-DE',{hour:'2-digit',minute:'2-digit'}).format(new Date());
    if(!el('play-view').hidden) el('save-status').textContent=saveMessage;
    return true;
  } catch {
    saveMessage='Speichern fehlgeschlagen. Der Browser-Speicher ist voll oder gesperrt.';
    if(!el('play-view').hidden) el('save-status').textContent=saveMessage;
    return false;
  }
}
function autosave(idle=speed>0) {
  if(!g)return false;const ok=Career.checkpoint();saveMessage=Career.storageStatus();if(!el('play-view').hidden)el('save-status').textContent=saveMessage;if(!ok)speed=0;return ok; }
function nextShiftAfterClose(game,t) {
  const shifts=new Set(game.sites.filter(site=>site.active).flatMap(site=>site.people.map(person=>person.shift??'legacy')));
  if(shifts.size>1||shifts.has('legacy'))return null;
  if(!shifts.size) {
    const hours=founderHours({...game,t});
    return hours.here?null:hours.nextOpen;
  }
  const shift=SHIFTS[[...shifts][0]];
  const local=(t/HOUR+8)%24;
  const open=shift.from<shift.to?local>=shift.from&&local<shift.to:local>=shift.from||local<shift.to;
  if(open)return null;
  const lastClose=(Math.floor((t/HOUR+8-shift.to)/24)*24+shift.to-8)*HOUR;
  const gap=(shift.from-shift.to+24)%24;
  return lastClose+gap*HOUR;
}
function runShiftStep(dt,{notify=true,stopAt=Infinity,freezeProduction=false}={}) {
  let opening=nextShiftAfterClose(g,g.t);
  if(opening===null) {
    step(g,dt,true,false,freezeProduction);
    opening=nextShiftAfterClose(g,g.t);
  }
  if(opening===null||opening<=g.t)return false;
  const destination=Math.min(opening,stopAt);
  while(g.t<destination-1e-7)step(g,Math.min(.5,destination-g.t),true,true);
  if(notify&&destination===opening)alertUser('Feierabend übersprungen · Schichtbeginn '+clock(g.t));
  return true;
}
function offline(seconds) {
  const capped=Math.min(180,Math.max(0,seconds));
  if(capped<5) return null;
  const from=g.t,before=g.cash,shipped=g.shipped;
  const completed=g.sites.reduce((sum,site)=>sum+(site.shop.completed??0),0);
  const payrollBefore=g.total.payroll??0,taxBefore=g.total.tax??0;
  for(let t=0;t<capped;t+=.25) runShiftStep(Math.min(.25,capped-t),{notify:false});
  const highlight=g.sites.flatMap(site=>site.news.filter(entry=>entry.t>from).map(entry=>({...entry,site:site.id})))
    .sort((a,b)=>b.t-a.t)[0];
  return {from,to:g.t,cash:g.cash-before,shipped:g.shipped-shipped,
    payroll:moneyRound(payrollBefore-(g.total.payroll??0)),tax:moneyRound(taxBefore-(g.total.tax??0)),
    completed:g.sites.reduce((sum,site)=>sum+(site.shop.completed??0),0)-completed,highlight};
}
function showScreen(value) {
  setSiteFigures(false);
  viewMode=value;
  el('title-view').hidden=viewMode!=='menu';
  el('found-view').hidden=viewMode!=='found';
  el('play-view').hidden=viewMode!=='play';
  el('exit-view').hidden=viewMode!=='exit';
  el('game-head').hidden=viewMode!=='play';
  el('mobile-nav').hidden=viewMode!=='play';
  if(viewMode==='play') {if(journeyOwner!==g||!journey.length){journeyOwner=g;journey=[{key:pane,y:0}];journeyIndex=0;}render(true);}
  else {journey=[];journeyIndex=-1;journeyOwner=null;}
  if(viewMode==='found')renderFoundation();
}
function renderFoundation() {
  const choices=Object.entries(RENTALS).map(([key,rent])=>{
    const place=REGIONS[key];
    const floor=FLOOR_SPECS[key];
    return '<article class="card stack rental-card"><div class="building-photo '+key+'" role="img" aria-label="Außenansicht '+place.name+'"></div><div class="rental-content stack"><div class="kicker">'+place.district+'</div><h2>'+place.name+'</h2><p>'+place.info+'</p><div class="stats">'+stat('Kaution',money(rent.deposit))+stat('Miete je Spielstunde',money(rent.rent))+stat('Grundbetrieb je Spielstunde',money(place.fixed))+stat('Druckbetrieb',districtHours(place))+stat('Grundriss',floor.width+' × '+floor.height+' Felder')+stat('Verfügbar nach Kaution',money((g.openingCapital??FOUNDING_CAPITAL)-rent.deposit))+'</div>'+button('rent-first',key,'Gebäude mieten',{primary:true})+'</div></article>';
  }).join('');
  mount('found-options','<div class="card founding-note"><strong>'+money((g.openingCapital??FOUNDING_CAPITAL))+' Startkapital</strong></div><div class="cards">'+choices+'</div>');
}
function makeWorldSeed() { return Math.floor(Math.random()*0x100000000); }
function clearQueuedAutomation(state) {
  for(const branch of state.sites)for(const job of branch.shop.jobs) {
    delete job.prepPack;
    delete job.production;
    delete job.resumeProduction;
    delete job.resumePrepAfterCorrection;
    delete job.retryCoordinationAt;
  }
}
function restoreDispatchMode(state) {
  if(state.dispatchControls)return;
  if(state.playerDispatch===true) {
    for(const branch of state.sites) {
      for(const job of branch.shop.jobs) {
        if(job.task?.automatic)job.task.dispatchedByPlayer=true;
      }
      for(const press of branch.presses) {
        if(press.technician)press.serviceByPlayer=true;
      }
    }
  }
  state.playerDispatch??=true;
  state.dispatchControls=true;
  if(state.playerDispatch)clearQueuedAutomation(state);
}
function switchDispatchMode(manual) {
  if(g.playerDispatch===manual)return;
  g.playerDispatch=manual;
  if(manual)clearQueuedAutomation(g);
  else for(const branch of g.sites) {
    for(const job of branch.shop.jobs) {
      if(job.task)delete job.task.dispatchedByPlayer;
    }
    for(const press of branch.presses)delete press.serviceByPlayer;
  }
  task=null;
  view3D.clearMoves?.();
}
function start(state,id=makeID(),away=0) {
  state.worldSeed??=makeWorldSeed();
  g=state;Career.bind(state);g.founderSchedule=true;g.founderAssistance=true;ensureShop(g);for(const site of g.sites)if(site.people.length)site.shop.staffProduction??=true;autoSlot=id;speed=0;task=null;pane='hall';regionFocus=null;hiddenAt=0;detailOpen=false;
  restoreDispatchMode(g);
  selectedOperator=findSite()?.shop.founderRetired?null:0;
  view3D.clearMoves?.();
  openDetails.clear();orderBids.clear();
  resetLayoutTool();
  ensureFinance(g);
  transferForm={destination:'',lane:'raw',key:'paper',qty:'1'};
  shiftRecap=offline(away);
  if (el('dialog').open) el('dialog').close();
  showScreen(state.founding?'found':'play');
  if(!autosave(false)) alertUser(saveMessage);
  window.scrollTo(0,0);
}
function leave(to='menu') {
  if(['play','found'].includes(viewMode)&&g) {
    if(!autosave(false)) {
      alertUser(saveMessage);
      return;
    }
  }
  speed=0;
  hiddenAt=0;
  if(el('dialog').open) el('dialog').close();
  showScreen(to);
}
function dialog(title,body) {
  const panel=el('dialog');
  el('dialog-content').innerHTML=DOMPurify.sanitize('<div class="dialog-title"><h2 id="modal-title">'+title+'</h2><button data-act="close" aria-label="Dialog schließen">×</button></div><div class="dialog-body">'+body+'</div>');
  panel.setAttribute('aria-labelledby','modal-title');
  if(!panel.open) panel.showModal();
}
function showLoad() {
  const actions=(key,label)=>'<div class="inline save-actions">'+button('load-slot',key,label,{primary:true})+
    button('delete-save',key,'Löschen',{css:'warn subtle'})+'</div>';
  const rows=saves().map(slot=>'<div class="save-row"><div><h3>'+safe(slot.label)+'</h3><p class="muted">'+(slot.auto?'Autosave':'Manuell')+' · '+saveDate.format(new Date(slot.savedAt))+' · '+slot.game.sites.length+' Standort(e)</p><p class="muted">'+money(slot.game.cash)+' · '+clock(slot.game.t)+'</p></div>'+actions(slot.id,'Laden')+'</div>');
  const legacy=oldSave();
  if(legacy) rows.push('<div class="save-row"><div><h3>Bisheriger Spielstand</h3><p class="muted">'+money(legacy.cash)+' · '+(legacy.shipped||0)+' Stapel versandt</p></div>'+actions('legacy','Übernehmen')+'</div>');
  dialog('Spiel laden','<p class="muted">'+rows.length+(rows.length===1?' Spielstand':' Spielstände')+'</p>'+
    rows.join('')+(rows.length?button('delete-save','all','Alle Spielstände löschen',{css:'warn subtle'}):''));
}
function showSave() {
  dialog('Spiel speichern','<form id="save-form" class="stack"><label class="field">Name des Speicherstands<input name="label" maxlength="50" required autofocus value="'+safe(g.name)+'"></label><button type="submit" class="primary">Speicherstand anlegen</button></form>');
  el('save-form')?.querySelector('input')?.select?.();
}

function opsText(de,en){return Career.language()==='en'?en:de}
// Original, self-contained vector portraits: no remote images or runtime downloads.
const CHARACTER_PORTRAITS={
 operator:{bg:'#263e47',accent:'#90b9aa',skin:'#bd825d',shade:'#89583e',hair:'#44352e',coat:'#456a73',shirt:'#d4b68c',symbol:'<g stroke="#c9ded6" fill="none" stroke-width="3"><circle cx="124" cy="27" r="13"/><circle cx="124" cy="27" r="5"/><path d="M124 10v7m0 20v7m-17-17h7m20 0h7m-29-12 5 5m14 14 5 5m0-24-5 5m-14 14-5 5"/></g>',head:'<path fill="#d5aa64" d="M48 51q1-34 32-35 32 0 34 35l8 3v8H40v-8z"/><path fill="#b18b50" d="M46 51h68v8H46z"/><path fill="#f3d599" d="M76 17h8v28h-8z"/><path stroke="#40382f" stroke-width="3" d="M57 69h18m10 0h18m-28 0h10"/><path fill="none" stroke="#40382f" stroke-width="2" d="M58 68v8q8 6 16 0v-8m12 0v8q8 6 16 0v-8"/>'},
 controller:{bg:'#374456',accent:'#b7c8e4',skin:'#d7aa83',shade:'#a87959',hair:'#564437',coat:'#475671',shirt:'#f2eee2',symbol:'<g stroke="#dae1ee" fill="none" stroke-width="2"><rect x="112" y="12" width="31" height="31" rx="3"/><path d="M118 36v-9m7 9V21m7 15V16m7 20V12"/></g>',head:'<path fill="#564437" d="M50 58q-7-32 19-38 30-7 42 17l-3 24-9-19q-22 8-39-4z"/><g fill="none" stroke="#343e4c" stroke-width="3"><rect x="54" y="64" width="23" height="13" rx="4"/><rect x="83" y="64" width="23" height="13" rx="4"/><path d="M77 69h6"/></g><path fill="#9e684c" d="M73 94q7 2 14 0l-7 6z"/><path fill="#b99057" d="M77 112h6l6 40H71z"/>'},
 leader:{bg:'#453c48',accent:'#e1b4ab',skin:'#aa6d50',shade:'#784631',hair:'#312c2c',coat:'#786076',shirt:'#e9c8b5',symbol:'<g stroke="#f4d0c4" fill="none" stroke-width="2"><circle cx="123" cy="19" r="5"/><circle cx="113" cy="27" r="4"/><circle cx="134" cy="27" r="4"/><path d="M115 42v-4q8-10 16 0v4m-24 0v-5q3-5 9-4m24 9v-5q-3-5-9-4"/></g>',head:'<path fill="#312c2c" d="M44 97q-9-39 4-61 13-27 42-18 25 3 28 34l-2 49-18 10 5-60q-29 5-46-10l-2 63z"/><path fill="none" stroke="#e1b4ab" stroke-width="2" d="M52 81q-8 9 0 15m55-15q8 9 0 15"/>'},
 visionary:{bg:'#263d49',accent:'#8ed4dc',skin:'#a47d61',shade:'#775340',hair:'#252d38',coat:'#3b6373',shirt:'#9fcbd1',symbol:'<g fill="none" stroke="#bce9e9" stroke-width="2"><rect x="115" y="16" width="24" height="24" rx="4"/><path d="M120 10v6m8-6v6m7-6v6m-15 24v6m8-6v6m7-6v6m-26-24h6m-6 10h6m24-10h6m-6 10h6"/><path d="M122 22h10v10h-10z"/></g>',head:'<path fill="#252d38" d="M50 58q-7-37 23-38 29-8 39 15l-4 26-11-18-36 7z"/><path fill="#638e98" d="M50 64h60l-3 13-23 3-4-7-4 7-23-3z"/><path fill="#b6e4e6" d="M56 67h18v6H56zm30 0h18v6H86z"/>'},
 deal:{bg:'#523e35',accent:'#e3b27e',skin:'#d49b71',shade:'#a76a4e',hair:'#52382a',coat:'#675042',shirt:'#f4debd',symbol:'<g stroke="#f0c99a" stroke-width="2.5" fill="none" stroke-linecap="round"><path d="M110 33l8-8 8 4 8-8 10 10-13 12-7-4-5 1z"/><path d="m118 25 8-7 8 3m-9 10 7 6"/></g>',head:'<path fill="#52382a" d="M48 61q-4-36 19-40 29-7 45 14l-4 27-9-22q-27 10-41 0z"/><path fill="#69452f" d="M60 86q20 13 40 0l-3 12-17 8-17-8z"/><path fill="#f6e5cb" d="M71 88q9 3 18 0-9 9-18 0z"/><path fill="#b07546" d="M77 111h6l7 41H70z"/>'},
 guardian:{bg:'#39483d',accent:'#b7c6a1',skin:'#e0b48d',shade:'#ad7b5b',hair:'#777269',coat:'#60705a',shirt:'#f2e7cd',symbol:'<g fill="none" stroke="#dbe5cc" stroke-width="2.5"><path d="M127 12l15 5v13q-2 11-15 16-13-5-15-16V17z"/><path d="m119 29 6 6 11-13"/></g>',head:'<path fill="#777269" d="M48 64q-5-35 15-42 26-15 46 12l2 31-10-25q-23 5-41 0z"/><path fill="#817a6e" d="M60 86q20 8 40 0l-3 15-17 6-17-6z"/><g fill="none" stroke="#3d4639" stroke-width="2.5"><rect x="55" y="64" width="21" height="13" rx="3"/><rect x="84" y="64" width="21" height="13" rx="3"/><path d="M76 70h8"/></g>'}
};
function characterPortrait(id,small=false){
 const p=Object.hasOwn(CHARACTER_PORTRAITS,id)?CHARACTER_PORTRAITS[id]:null;
 if(!p)return '';
 return '<svg class="character-portrait'+(small?' character-portrait-small':'')+'" viewBox="0 0 160 152" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="152" rx="9" fill="'+p.bg+'"/><path fill="'+p.accent+'" opacity=".10" d="M0 130 160 4v38L22 152H0zM0 42l52-42H0z"/><path fill="none" stroke="'+p.accent+'" opacity=".45" d="M12 12h24M12 12v24m136 104h-24m24 0v-24"/><circle cx="80" cy="65" r="43" fill="'+p.accent+'" opacity=".13"/>'+p.symbol+'<path fill="'+p.coat+'" d="M12 152l7-21q9-19 41-24h40q32 5 41 24l7 21z"/><path fill="'+p.shade+'" d="M65 91h30v25l-15 12-15-12z"/><path fill="'+p.shirt+'" d="m58 107 22 17 22-17-8 45H66z"/><path fill="'+p.coat+'" stroke="'+p.accent+'" stroke-opacity=".5" d="m58 107-13 13 13 9-6 8 12 15h-9m47-45 13 13-13 9 6 8-12 15h9"/><path fill="'+p.hair+'" d="M48 62q-4-42 32-44 36 2 32 44l-5 25H53z"/><ellipse cx="51" cy="72" rx="7" ry="10" fill="'+p.shade+'"/><ellipse cx="109" cy="72" rx="7" ry="10" fill="'+p.shade+'"/><path fill="'+p.skin+'" d="M54 50q0-24 26-24t26 24v24q-2 25-26 34-24-9-26-34z"/><path fill="'+p.shade+'" opacity=".28" d="M80 27q26 0 26 23v24q-2 25-26 34l13-18 4-20-4-31z"/><path fill="none" stroke="'+p.hair+'" stroke-width="2.5" stroke-linecap="round" d="m61 60 11-1m16 0 11 1"/><circle cx="68" cy="69" r="2.5" fill="#263238"/><circle cx="92" cy="69" r="2.5" fill="#263238"/><path fill="none" stroke="'+p.shade+'" stroke-width="2" stroke-linecap="round" d="m80 71-3 11 5 1m-11 9q9 4 18 0"/>'+p.head+'<path fill="'+p.accent+'" opacity=".6" d="M12 145h26v2H12zM122 145h26v2h-26z"/></svg>';
}
function characterPanel(){
 const t=opsText,ch=Career.characterBrief(),f=ch.factors;
 const pct=v=>((v-1)*100>=0?'+':'')+Math.round((v-1)*100)+'%';
 const effect=(de,en,value,reverse=false,points=false)=>{
  const change=points?value:value-1,style=Math.abs(change)<.00001?'neutral':(reverse?change<0:change>0)?'good':'bad';
  const display=points?(value>0?'+':'')+value:pct(value);
  return '<div class="character-effect"><span>'+t(de,en)+'</span><strong class="'+style+'">'+display+'</strong></div>';
 };
 const status=ch.stress>70?t('Kritisch','Critical'):ch.stress>35?t('Belastet','Under pressure'):t('Erholt','Rested');
 const classes=ch.classes.map(x=>'<article class="card stack character-class">'+characterPortrait(x.id)+'<strong>'+safe(x.name)+'</strong><p>'+safe(x.description)+'</p>'+button('director-character','class-'+x.id,t('Wählen: ','Choose: ')+safe(x.name),{primary:true,disabled:!x.enabled})+'</article>').join('');
 const ranks=ch.stats.map(x=>'<article class="card stack character-attribute"><div class="character-attribute-title"><strong>'+safe(x.name)+'</strong><span class="pill">'+x.rank+'/5</span></div><progress max="5" value="'+x.rank+'" aria-label="'+safe(x.name)+'"></progress><p>'+safe(x.description)+'</p>'+button('director-character','rank-'+x.id,x.rank===5?t('Maximalrang','Max rank'):t('+1 Rang · ','+1 rank · ')+safe(x.name),{disabled:!x.enabled})+'</article>').join('');
 const stress='<div class="character-stress"><div class="character-attribute-title"><strong>'+t('Belastung','Stress')+'</strong><span class="pill '+(ch.stress>70?'bad':ch.stress>35?'warn':'good')+'">'+status+' · '+ch.stress+'/100</span></div><progress max="100" value="'+ch.stress+'" aria-label="'+t('Belastung','Stress')+'"></progress><small>'+t('Ab 35 sinkt die Leistung. Ruhe und Disziplin helfen.','Performance falls above 35. Rest and discipline help.')+'</small></div>';
 const effects=effect('Kapazität','Capacity',f.capacity)+effect('Verschleiß','Wear',f.wear,true)+effect('Material','Materials',f.supplies,true)+effect('Fixkosten','Fixed costs',f.fixed,true)+effect('Personal','Payroll',f.payroll,true)+effect('Zinsen','Interest',f.interest,true)+effect('Vertrieb','Sales',f.sales)+effect('Prepress-Zeit','Prepress time',f.studio,true)+effect('Ausschussfaktor','Waste factor',f.quality,true)+effect('Auditpunkte','Audit points',f.audit,false,true)+effect('Krisenkosten','Crisis costs',f.crisis,true);
 return '<section class="card stack character-panel" data-no-translate><h3>'+t('Dein Charakter · Geschäftsführung','Your character · executive')+'</h3>'+
 (ch.classId?'<div class="character-identity">'+characterPortrait(ch.classId)+'<div class="character-title"><strong>'+safe(ch.name)+'</strong><small>'+t('Dauerhafte Spezialisierung','Permanent specialisation')+'</small></div><div class="character-points"><strong>'+ch.points+'</strong><small>'+t('Freie Punkte','Available points')+'</small></div></div>'+stress+'<details class="character-effects card stack" data-keep="character-effects"><summary>'+t('Aktuelle Auswirkungen auf den Betrieb','Current business effects')+'</summary><div class="character-effects-grid">'+effects+'</div><small>'+t('Faktoren vor weiteren Skills, Betriebszustand und Begrenzungen.','Factors before other skills, operating conditions and caps.')+'</small></details><div class="character-attribute-title"><h4>'+t('Attribute entwickeln','Develop attributes')+'</h4><span class="pill">'+(ch.budget-ch.points)+'/18</span></div><p class="character-help">'+(ch.points?t('Wähle ein Attribut. Jeder Rang kostet einen Punkt.','Choose an attribute. Each rank costs one point.'):t('Keine freien Punkte. Je 500 Karriere-XP entsteht ein Punkt, maximal 18.','No points available. Every 500 career XP earns one point, up to 18.'))+'</p><div class="cards">'+ranks+'</div>':'<p class="character-help">'+t('Wähle deine dauerhafte Spezialisierung. Jede Klasse hat Stärken und Schwächen. Bestehende Karrieren bleiben bis zur Auswahl neutral.','Choose your permanent specialisation. Every class has strengths and weaknesses. Existing careers stay neutral until selection.')+'</p><div class="cards">'+classes+'</div>')+'</section>';
}
function goalNumber(n,unit){return Math.floor(n).toLocaleString(Career.language()==='en'?'en-GB':'de-DE')+(unit==='money'?' €':'')}
function goalsHUD(){
 const d=Career.careerGoalsBrief(),t=opsText,x=d.tracked;
 return '<div class="goals-hud" data-no-translate><div><strong>'+safe(d.title)+' · '+t('Level ','Level ')+d.level+'</strong>'+(x?'<small>'+safe(x.name)+' '+x.tier+' · '+goalNumber(Math.min(x.value,x.target),x.unit)+' / '+goalNumber(x.target,x.unit)+'</small>':'')+'</div>'+ (x?'<progress max="'+x.target+'" value="'+Math.min(x.value,x.target)+'" aria-label="'+safe(x.name)+'"></progress>':'')+button('tab','career',d.ready?t('Ziele · ','Goals · ')+d.ready+' '+t('bereit','ready'):t('Karriereziele','Career goals'),{css:d.ready?'primary small':'small'})+'</div>';
}
function goalsPanel(){
 const t=opsText,d=Career.careerGoalsBrief(),x=d.tracked;
 const bar=(value,target,name)=>'<progress max="'+target+'" value="'+Math.max(0,Math.min(value,target))+'" aria-label="'+safe(name)+'"></progress>';
 const goal=(a,track)=>'<div class="goal-row '+(a.claimed?'goal-complete':a.ready?'goal-ready':'')+'"><div class="goal-title"><strong>'+t('Stufe ','Tier ')+a.tier+' · '+goalNumber(a.target,track.unit)+'</strong><span class="pill '+(a.claimed||a.ready?'good':'')+'">'+(a.claimed?t('Erreicht','Claimed'):a.ready?t('Bereit','Ready'):a.unlocked?t('Aktiv','Active'):t('Gesperrt','Locked'))+'</span></div>'+bar(a.value,a.target,track.name+' '+a.tier)+'<small>'+goalNumber(Math.min(a.value,a.target),track.unit)+' / '+goalNumber(a.target,track.unit)+' · '+safe(a.reward)+'</small>'+(!a.claimed&&a.unlocked?'<div class="goal-actions">'+button('director-goals','track-'+a.id,x?.id===a.id?t('Verfolgt','Tracking'):t('Verfolgen','Track'),{disabled:x?.id===a.id})+button('director-goals','claim-'+a.id,t('Belohnung abholen','Claim reward'),{primary:a.ready,disabled:!a.ready})+'</div>':'')+'</div>';
 const tracks=d.tracks.map(track=>{const n=track.goals.filter(a=>a.claimed).length;return '<details class="card stack goal-track" data-keep="goals-'+track.id+'"><summary><strong>'+safe(track.name)+'</strong><span class="pill">'+n+'/'+track.goals.length+'</span></summary>'+track.goals.map(a=>goal(a,track)).join('')+'</details>'}).join('');
 return '<section class="card stack goals-panel" data-no-translate><h3>'+t('Karrierepfad · Ziele & Belohnungen','Career path · goals & rewards')+'</h3><div class="goal-level"><div><strong>'+safe(d.title)+'</strong><small>'+t('Karrierestufe ','Career level ')+d.level+'</small></div><div class="goal-xp"><strong>'+goalNumber(d.levelXP,'xp')+' / '+goalNumber(d.levelTarget,'xp')+' XP</strong>'+bar(d.levelXP,d.levelTarget,t('Level-Fortschritt','Level progress'))+'</div></div><small>'+(d.nextTitle?t('Nächster Titel: ','Next title: ')+safe(d.nextTitle.name)+' · Level '+d.nextTitle.level:t('Höchster Titel erreicht. Weitere Level bleiben möglich.','Highest title reached. Further levels remain possible.'))+'</small><div class="goal-titles">'+d.titles.map(a=>'<span class="pill '+(a.earned?'good':'')+'">'+a.level+' · '+safe(a.name)+'</span>').join('')+'</div><div class="stats">'+stat(t('Ziele erreicht','Goals claimed'),d.claimed+'/'+d.total)+stat(t('Belohnungen bereit','Rewards ready'),d.ready)+'</div>'+(x?'<div class="goal-tracked card stack"><strong>'+t('Aktuelles Ziel: ','Current goal: ')+safe(x.name)+' · '+t('Stufe ','Tier ')+x.tier+'</strong>'+bar(x.value,x.target,x.name)+'<small>'+goalNumber(Math.min(x.value,x.target),x.unit)+' / '+goalNumber(x.target,x.unit)+' · '+safe(x.reward)+'</small>'+button('director-goals','claim-'+x.id,t('Belohnung abholen','Claim reward'),{primary:x.ready,disabled:!x.ready})+'</div>':'<p>'+t('Alle Ziele abgeschlossen.','All goals completed.')+'</p>')+'<p class="character-help">'+t('Ziele steigen stufenweise. Hole erreichte Belohnungen einmalig ab: Sie wirken dauerhaft auf die echte Simulation. Bestehende Karrieren behalten XP und Fortschritt.','Goals advance by tiers. Claim each earned reward once: it permanently affects the simulation. Existing careers retain XP and progress.')+'</p><div class="goal-tracks">'+tracks+'</div></section>';
}
function planningForecast(site,d){
 const t=opsText;let cursor=g.t;
 const rows=d.rows.slice(0,20).map(row=>{
  const j=site.shop.jobs.find(x=>x.id===row.id),spec=BY_ORDER[j.spec];
  const press=getOrderPress(site,j)||site.presses.find(p=>pressSupports(spec,p.model)&&pressPlaced(site,p)&&!pressBlock(g,site,p));
  const q=productionQuote(g,site,j,press),minutes=j.phase==='dispatch'?15:j.phase==='invoice'?0:Math.max(10,j.task?Math.ceil((j.task.end-g.t)*60/HOUR):0)+(['preflight','correction','proof','approval','plan'].includes(j.phase)?(press?q.ownMinutes:q.partnerMinutes):Math.max(15,Math.round((press?q.ownMinutes:q.partnerMinutes)*.5)));
  const start=cursor;cursor+=minutes*HOUR/60;const risk=cursor>j.due||row.blocked;
  return '<div class="forecast-row"><strong>'+safe(row.title)+'</strong><span>'+clock(start)+' → '+clock(cursor)+'</span><span class="'+(risk?'warn':'good')+'">'+(risk?t('Risiko','Risk'):t('Im Zeitfenster','Within window'))+'</span><span class="forecast-bar" style="--forecast:'+Math.max(8,Math.min(100,minutes/3))+'%"></span></div>';
 });
 return '<details class="card stack" data-no-translate data-keep="forecast"><summary>'+t('Auftragsvorschau · Kapazität & Termine','Queue forecast · capacity & deadlines')+'</summary><p>'+t('Konservative serielle Schätzung, keine verbindliche Maschinenplanung. Schichten, Störungen und Parallelität können abweichen.','Conservative serial estimate, not a committed machine schedule. Shifts, disruption and parallel work may differ.')+'</p>'+(rows.join('')||'<p>'+t('Keine offenen Aufträge','No active jobs')+'</p>')+'</details>'
}
function renderPlanning(site){
 const t=opsText,d=dispatchOverview(g,site);
 const card=row=>{
  const j=site.shop.jobs.find(x=>x.id===row.id),spec=BY_ORDER[j.spec],press=getOrderPress(site,j);
  const phase=ORDER_PHASE[j.phase][1],minutes=j.task?Math.max(0,Math.ceil((j.task.end-g.t)/HOUR*60)):null;
  const reason=j.productionIssue||orderTaskBlock(g,site,j)||handoffWait(g,site,j);
  return '<article class="card plan-job" draggable="true" data-plan-job="'+j.id+'"><strong>'+safe(row.title)+'</strong><span>'+safe(spec.client)+' · '+number(spec.copies)+'</span><span>'+safe(phase)+' · '+clock(j.due)+'</span><span>'+(press?safe(PRESSES[press.model].name):'—')+(minutes===null?'':' · '+minutes+' min')+'</span>'+ (reason?'<span class="bad">'+safe(reason)+'</span>':'')+(row.urgent?pill(t('Termindruck','Due soon'),'alert'):'')+'<div class="inline">'+button('hall-ticket',j.id,t('Öffnen','Open'),{css:'small'})+button('job-priority',j.id,row.priority?t('Priorität entfernen','Remove priority'):t('Priorisieren','Prioritise'),{disabled:!row.priority&&d.priority>=2,css:'small'})+'</div></article>'
 };
 const lane=(name,rows,priority)=>'<section class="plan-lane card" data-plan-drop="'+priority+'"><h3>'+name+' · '+rows.length+'</h3>'+(rows.map(card).join('')||'<p class="muted">'+t('Keine Aufträge','No jobs')+'</p>')+'</section>';
 const machines=site.presses.map(p=>'<div class="news-line"><span>'+safe(PRESSES[p.model].name)+'</span><span>'+safe(describePress(site,p))+'</span></div>').join('');
 return '<div class="stack"><div data-no-translate class="card stack"><h3>'+t('Reihenfolge und Engpässe','Queue and bottlenecks')+'</h3><p>'+t('Aufträge in Priorität ziehen oder per Schaltfläche ändern. Die Reihenfolge beeinflusst freie Kapazität, nicht laufende Arbeiten. Terminschutz bleibt aktiv.','Drag jobs to priority or use the buttons. Queue changes affect free capacity, not running work. Deadline protection remains active.')+'</p>'+dispatchControls(site)+'<div class="plan-board">'+lane(t('Priorität (max. 2)','Priority (max. 2)'),d.rows.filter(r=>r.priority),'on')+lane(t('Reguläre Reihenfolge','Regular queue'),d.rows.filter(r=>!r.priority),'off')+'</div></div>'+planningForecast(site,d)+'<section class="card stack"><h3>'+t('Maschinenbelegung','Machine occupancy')+'</h3>'+(machines||'<p>'+t('Keine Maschinen','No machines')+'</p>')+'</section></div>'
}
function procurementPanel(site){
 const t=opsText;
 const rows=Object.keys(STOCK).map(sku=>'<article class="card stack"><strong>'+safe(STOCK[sku].name)+'</strong><small>'+t('Bestand','Stock')+' '+number(remainingStock(site,sku))+' · '+t('Gebinde','Pack')+' '+STOCK[sku].pack+' '+STOCK[sku].unit+'</small><div class="supply-options">'+Object.keys(SUPPLIER_OPTIONS).map(kind=>{const q=supplierQuote(g,site,sku,kind);const label=({economy:t('Sparlieferung','Economy'),standard:t('Standard','Standard'),express:t('Express','Express')})[kind];return button('supplier-order',sku+'/'+kind,label+' · '+money(q.actual)+' · '+SUPPLIER_OPTIONS[kind].hours+' h',{disabled:pendingSupplies(site).length>=12||spendingRoom(g)+Career.cardAvailable()<q.actual||orderStockUsed(site,STOCK[sku].unit)+inboundReserved(site,STOCK[sku].unit)+q.qty>sheetCapacity(site,STOCK[sku].unit)})}).join('')+'</div></article>').join('');
 return '<details class="card stack" data-keep="procurement" data-no-translate><summary>'+t('Lieferanten & geplante Materialkäufe','Suppliers & planned purchases')+'</summary><p>'+t('Bezahlung bei Bestellung, Zugang erst bei Anlieferung. Lagerplatz wird reserviert.','Pay when ordering; stock arrives later. Storage is reserved.')+'</p><div class="cards">'+rows+'</div><h3>'+t('Unterwegs','Inbound')+' · '+pendingSupplies(site).length+'</h3>'+pendingSupplies(site).map(q=>'<div class="news-line"><span>'+safe(STOCK[q.sku].name)+' · '+q.qty+'</span><span>'+clock(q.due)+' · '+money(q.value)+'</span></div>').join('')+'</details>'
}
function staffTrainingPanel(site,person){
 const t=opsText,role=person.role,q=trainingQuote(person,role);
 const retention=person.livingOffer>=sameDay(g.t)?'<div class="issue"><p>'+t('Abwerbeangebot · +0,50 €/h Gegenangebot oder mögliche Kündigung','Rival offer · counter with +€0.50/h or possible resignation')+'</p><div class="inline">'+button('living-retain',person.id,t('Gegenangebot','Counteroffer'))+button('living-decline',person.id,t('Ablehnen','Decline'))+'</div></div>':person.livingNotice?'<p class="warn">'+t('Kündigung angekündigt','Resignation announced')+'</p>':'';
 const names={precise:t('Präzise','Precise'),quick:t('Schnell','Quick'),social:t('Sozial','Social'),analytical:t('Analytisch','Analytical')};
 return '<div class="staff-training" data-no-translate><small>'+t('Talentprofil','Trait')+': '+names[staffTrait(person)]+'</small>'+retention+(person.livingSickUntil>g.t?'<p>'+t('Krank gemeldet','On sick leave')+'</p>':'')+(person.training?'<p>'+t('In Schulung bis','Training until')+' '+clock(person.training.until)+'</p>':q?button('staff-training',person.id,t('Fachschulung','Role training')+' · '+money(q.cost)+' · '+q.hours+' h',{css:'small',disabled:!onShift(person,g.t)||available(g,person)<=.45||spendingRoom(g)<q.cost||site.shop.jobs.some(j=>j.task?.worker===person.id)||site.presses.some(p=>p.technician===person.id)}):'<small>'+t('Fachpraxis Maximum','Role practice maximum')+'</small>')+'</div>'
}
function customerPanel(site){
 const t=opsText,rows=[...(site.shop.customers??[])].sort((a,b)=>b.revenue-a.revenue).slice(0,10);
 return '<details class="card stack" data-keep="customers" data-no-translate><summary>'+t('Kundenhistorie','Customer history')+' · '+(site.shop.customers??[]).length+'</summary>'+ (rows.map(r=>'<div class="news-line"><span>'+safe(r.client)+' · '+r.orders+' '+t('Aufträge','jobs')+' · '+Math.round(r.clean/r.orders*100)+'% '+t('fehlerfrei & pünktlich','clean & on time')+'</span><strong>'+money(r.revenue)+'</strong></div>').join('')||'<p>'+t('Noch keine bezahlten Kundenaufträge.','No paid customer jobs yet.')+'</p>')+'</details>'
}
let pwaInstallEvent=null;
if(typeof window!=='undefined'){
 window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();pwaInstallEvent=event});
 // Restrict registration to the known public release, never private dev/ZIP contexts.
 if(location.protocol==='https:'&&location.hostname==='solaredgeps8.github.io'&&location.pathname.startsWith('/DruckereiManager-Play/')){
  const link=document.createElement('link');link.rel='manifest';link.href='/DruckereiManager-Play/manifest.webmanifest';document.head.append(link);
  const icon=document.createElement('link');icon.rel='apple-touch-icon';icon.href='/DruckereiManager-Play/icon-192.png';document.head.append(icon);
  navigator.serviceWorker?.register('/DruckereiManager-Play/sw.js',{scope:'/DruckereiManager-Play/'}).catch(()=>{});
 }
}
function pwaHelp(){
 const t=opsText;return '<details class="card stack" data-no-translate data-keep="pwa"><summary>'+t('Als Web-App installieren','Install as web app')+'</summary><p>'+t('iPhone: Safari → Teilen → Zum Home-Bildschirm. Android: Browsermenü → App installieren. Internetverbindung erforderlich. Die App speichert keine zusätzlichen Zugangsdaten.','iPhone: Safari → Share → Add to Home Screen. Android: browser menu → Install app. Internet required. No extra credentials stored.')+'</p>'+button('pwa-install','',t('Installation öffnen','Open install prompt'),{disabled:!pwaInstallEvent})+'</details>'
}
function worldPanel(site){
 const t=opsText,w=worldState(g);if(!g.living?.enabled)return '';
 const actions=worldActions(g,site),btn=a=>button('world-action',a.key,t(a.de,a.en)+' · '+money(a.cost),{disabled:!a.enabled});
 const markets=WORLD_MARKETS.map(m=>'<div class="news-line"><span>'+t(m.de,m.en)+' · '+m.currency+'</span><strong>'+ (worldFx(g,m.id)/100).toFixed(2)+' EUR</strong></div>').join('');
 const rivals=(w?.firms??[]).map((r,i)=>'<article class="card stack"><h4>'+safe(WORLD_RIVALS[i].name)+'</h4><div class="stats">'+stat(t('Personal','Staff'),r.staff)+stat(t('Maschinen','Presses'),r.presses)+stat(t('Preisindex','Price index'),r.price+'%')+stat(t('Marktindex','Market index'),r.share)+stat(t('Kapital','Capital'),money(r.cash))+stat(t('Ergebnis','Result'),money(r.revenue-r.costs))+'</div>'+ (r.owned?'<p>'+t('Eigene Tochtergesellschaft · Wochenumsatz und Kosten in Konzernkasse','Owned subsidiary · weekly revenue and cost in group ledger')+'</p>':actions.filter(a=>a.key==='review-'+i||a.key==='takeover-'+i).map(btn).join(''))+'</article>').join('');
 const s=w?.season,h=w?.halls[site.id];
 return '<details class="card stack world-panel" data-keep="world" data-no-translate><summary>'+t('International, Konzern & Saisons','International, group & seasons')+'</summary><h3>'+t('Exportmärkte und Wechselkurse','Export markets and exchange rates')+'</h3><p>'+t('Wöchentliche Aufträge in Fremdwährung; Umrechnung bei Zahlung, maximal ±15 % zum Angebot.','Weekly foreign currency orders; converted at payment, capped ±15% versus quote.')+'</p>'+markets+actions.filter(a=>a.key.startsWith('export-')).map(btn).join('')+'<h3>'+t('Eigenständige Wettbewerber','Independent rivals')+'</h3>'+rivals+'<h3>'+t('Immobilienentwicklung','Property development')+'</h3><p>'+t('Lageranbau Stufe ','Storage extension tier ')+worldProperty(site)+(h?.due?' · '+t('Fertig an Tag ','Ready on day ')+h.due:'')+'</p>'+actions.filter(a=>a.key==='hall').map(btn).join('')+'<h3>'+t('28-Tage-Saison','28-day season')+'</h3><p>'+ (s?t('Aufträge ','Orders ')+s.paid+'/'+(12+s.completed*3)+' · '+t('Fehlerfrei ','Clean ')+s.clean+' · Prestige '+s.prestige+'/5':t('Saison beginnt beim nächsten Spieltag.','Season starts next game day.'))+'</p>'+actions.filter(a=>a.key==='season-prestige').map(btn).join('')+(s?.history??[]).map(x=>'<p>'+t('Tag ','Day ')+x.day+' · '+x.paid+' · '+(x.pass?t('Bestanden','Passed'):t('Verfehlt','Missed'))+'</p>').join('')+'</details>'
}
function tutorialPanel(site){
 const t=opsText,active=site.shop.jobs.some(j=>activeDispatch(j)),paid=site.shop.completed>0;
 const stage=!active&&!paid?0:!paid?1:!g.living?.enabled?2:3;
 const steps=[[t('Auftrag holen','Find an order'),'hall-offers',''],[t('Auftrag abarbeiten und Rechnung stellen','Process order and invoice'),'tab','desk'],[t('Wirtschaftsmodus entdecken','Explore economy mode'),'tab','director'],[t('Produktion und Liquidität planen','Plan production and cash'),'tab','planning']];
 const x=steps[stage];return '<details class="tutorial-panel" data-keep="tutorial" data-no-translate><summary>'+t('Spielhilfe · nächster Schritt','Tutorial · next step')+'</summary><p>'+t('Schritt ','Step ')+(stage+1)+'/4 · '+x[0]+'</p>'+button(x[1],x[2],x[0],{primary:true})+'</details>'
}
function livingPanel(site){
 const t=opsText,l=g.living,s=livingSite(g,site);
 const stats=s?'<div class="stats">'+stat(t('Stromkostenfaktor','Energy cost factor'),Math.round(livingEnergy(g,site)*100)+'%')+stat(t('Marktanteil Wettbewerber (Index)','Rival market share index'),s.rivalShare+'/100')+stat(t('Wettbewerberkapital','Rival capital'),money(s.rivalCapital))+stat(t('Forschung / Qualität / IT / PV','R&D / quality / IT / solar'),[s.research,s.cert,s.security,s.pv].join(' / '))+stat(t('Wochenziel','Weekly goal'),l.weekPaid+'/'+l.weekGoal)+stat(t('Fehlerfrei & pünktlich','Clean & on time'),l.weekClean+'/'+l.weekPaid)+stat(t('Industrie-Medaillen','Industry medals'),l.medals)+'</div>':'<p>'+t('Optionaler Wirtschaftsmodus mit dynamischen Preisen, Personalereignissen und Wochenzielen. Bestehende Karrieren bleiben unverändert, bis du aktivierst.','Optional economy mode with dynamic prices, staff events and weekly goals. Existing careers are unchanged until activated.')+'</p>';
 const settings='<label class="field">'+t('3D-Grafik','3D graphics')+selectChange('graphics','','',option('auto',t('Automatisch','Automatic'),!document.documentElement.dataset.graphics||document.documentElement.dataset.graphics==='auto')+option('eco',t('Sparmodus','Eco mode'),document.documentElement.dataset.graphics==='eco')+option('high',t('Detail','Detail'),document.documentElement.dataset.graphics==='high'))+'</label>';
 const actions=livingActions(g,site).map(a=>button('living-action',a.key,t(a.de,a.en)+(a.cost?' · '+money(a.cost):''),{disabled:!a.enabled,primary:a.key==='enable'})).join('');
 const news=l?.news?.slice(0,4).map(n=>'<p>'+t('Tag ','Day ')+n.day+' · '+safe(LIVING_NEWS[n.index][Career.language()==='en'?1:0])+'</p>').join('')??'';
 return '<section class="card stack living-panel" data-no-translate><h3>Living Industry</h3>'+stats+settings+'<div class="living-actions">'+actions+'</div>'+news+'</section>'+worldPanel(site)+pwaHelp()
}
function livingAdvice(site){
 const t=opsText,d=dispatchOverview(g,site);
 if(d.blocked)return t('Zuerst Klärfälle lösen. Der Liefertermin wartet nicht auf die PowerPoint.','Resolve blocked jobs first. Deadlines do not wait for PowerPoint.');
 if(d.urgent)return t('Terminkritische Aufträge prüfen. Kaffee ist kein Produktionsplan.','Check urgent jobs. Coffee is not a production plan.');
 if(g.cash<1500)return t('Liquidität sichern: offene Rechnungen und Kosten prüfen.','Protect cash: check receivables and costs.');
 if(!d.active)return t('Ersten Auftrag holen – die Maschine verdient im Standby nichts.','Find an order – a press earns nothing on standby.');
 return t('Produktionsplan prüfen und Material rechtzeitig bestellen.','Check the production plan and order stock in time.');
}
function emergencyBanner(){
 const d=Career.disasterBrief(),a=d.active,t=opsText;if(!a&&!d.recovery)return '';
 return '<div class="emergency-banner" data-no-translate><div><strong>'+ (a?t('NOTFALL: ','EMERGENCY: ')+safe(a.title):t('Wiederanlauf: ','Recovery: ')+safe(d.recovery.title))+'</strong><small>'+safe(REGIONS[(a||d.recovery).site].name)+' · '+t('bis Tag ','until day ')+(a?a.due:d.recovery.until)+'</small></div>'+button('tab','director',t('Notfallzentrale','Emergency centre'),{css:'warn'})+'</div>';
}
function emergencyPanel(){
 const t=opsText,d=Career.disasterBrief(),a=d.active;
 const active=a?'<article class="card stack emergency-active"><strong>'+safe(a.title)+'</strong><span>'+safe(REGIONS[a.site].name)+' · '+t('Schweregrad ','Severity ')+a.severity+'/3 · '+t('Frist: Tag ','Deadline: day ')+a.due+'</span>'+(['customer','credit','complaint'].includes(a.id)&&a.customer?'<small>'+t('Betroffener Kunde: ','Affected customer: ')+safe(a.customer)+'</small>':'')+'<p>'+safe(a.response)+'</p><div class="stats">'+stat(t('Sofortmaßnahme','Response cost'),money(a.cost))+stat(t('Eskalationskosten','Escalation cost'),money(a.loss))+'</div>'+button('director-disaster','resolve',t('Notfall bewältigen','Contain incident'),{primary:true,disabled:!a.enabled})+'</article>':d.recovery?'<p>'+t('Wiederanlauf nach ','Recovery after ')+safe(d.recovery.title)+' · '+t('bis Tag ','until day ')+d.recovery.until+'</p>':'<p>'+t('Keine akute Großstörung. Vorsorge reduziert Risiken und Schäden.','No active major incident. Prevention reduces risk and damage.')+'</p>';
 const prevention=d.prevention.map(p=>'<article class="card stack"><strong>'+safe(p.name)+' · '+p.level+'/3</strong><progress max="3" value="'+p.level+'" aria-label="'+safe(p.name)+'"></progress>'+button('director-disaster','prevent-'+p.id,p.level===3?t('Maximum','Maximum'):t('Investieren · ','Invest · ')+money(p.cost),{disabled:!p.enabled})+'</article>').join('');
 const history=d.history.map(h=>'<div class="news-line"><span>'+t('Tag ','Day ')+h.start+' · '+safe(h.title)+' · '+safe(REGIONS[h.site].name)+'</span><strong class="'+(h.result==='resolved'?'good':'bad')+'">'+money(h.cost)+' · '+(h.result==='resolved'?t('Bewältigt','Contained'):t('Eskaliert','Escalated'))+'</strong></div>').join('');
 return '<section class="card stack emergency-panel" data-no-translate><h3>'+t('Notfallzentrale · Risikomanagement','Emergency centre · risk management')+'</h3>'+active+'<div class="stats">'+stat(t('Bewältigt','Contained'),d.resolved)+stat(t('Eskaliert','Escalated'),d.failed)+stat(t('Krisenkosten gesamt','Incident costs'),money(d.loss))+'</div><details class="card stack" data-keep="emergency-prevention"><summary>'+t('Prävention & Resilienz','Prevention & resilience')+'</summary><div class="cards">'+prevention+'</div></details><details class="card stack" data-keep="emergency-history"><summary>'+t('Notfallhistorie','Incident history')+'</summary>'+(history||'<p>'+t('Noch keine Vorfälle','No incidents yet')+'</p>')+'</details></section>';
}
function renderCommandCenter(site){
 const en=Career.language()==='en',t=(de,enText)=>en?enText:de,d=dispatchOverview(g,site);
 const due=d.rows.filter(r=>r.urgent||r.blocked).slice(0,2);
 const targets=due.map(r=>button('hall-ticket',r.id,(r.blocked?t('Klärung: ','Blocked: '):t('Termin: ','Due: '))+safe(r.title),{css:'command-alert'})).join('');
 return '<section class="command-center card" data-no-translate aria-label="'+t('Leitstand','Command centre')+'"><div class="command-title"><strong>'+t('Leitstand','Command centre')+'</strong><span class="pill">'+(speed?speed+'×':t('Pausiert','Paused'))+'</span></div>'+emergencyBanner()+'<div class="command-actions">'+button('tab','planning',d.active+' '+t('Produktionsplan','Planning'))+button('tab','desk',d.urgent+' '+t('Termindruck','due soon'),{css:d.urgent?'warn':''})+button('tab','desk',d.blocked+' '+t('Klärfälle','blocked'),{css:d.blocked?'warn':''})+button('tab','money',money(d.receivables)+' '+t('offen','receivable'))+'</div><p class="living-advice">'+safe(livingAdvice(site))+'</p>'+tutorialPanel(site)+(targets?'<div class="command-alerts">'+targets+'</div>':'')+'<details data-keep="command-help"><summary>'+t('Tastatursteuerung','Keyboard controls')+'</summary><small>'+t('Alt+1 Halle · Alt+2 Aufträge · Alt+3 Finanzen · Alt+4 Karriere · Alt+P Pause/Fortsetzen.','Alt+1 floor · Alt+2 orders · Alt+3 finance · Alt+4 career · Alt+P pause/resume.')+'</small></details></section>'
}
function presentHeader(site) {
  const meta=REGIONS[site.id];
  el('shift').textContent=clock(g.t);
  el('business-date').textContent=businessDate(g.t);
  el('company-title').textContent=g.name;
  el('cash').textContent=money(g.cash);
  el('cash').classList.toggle('bad',g.cash<0);
  mount('metrics',stat('Letzte Spielstunde',g.lastHour===null?'-':signed(g.lastHour))+
    stat('Standorte',String(g.sites.length))+stat('Beschäftigte',String(g.sites.reduce((sum,branch)=>sum+branch.people.length,0)))+
    stat('Versand aus Lager',number(g.shipped)));
  el('site-title').textContent=meta.name;
  mount('career-hud',careerHUD()+goalsHUD());
  const character=Career.characterBrief(),progress=Career.progress(),t=opsText;
  const portrait=characterPortrait(character.classId,true)||'<span class="character-avatar-placeholder" aria-hidden="true">?</span>';
  const label=character.classId?safe(character.name):t('Charakter wählen','Choose character');
  const points=character.points+' '+t('Attributpunkte','attribute points');
  mount('character-quick','<div class="character-hud" data-no-translate>'+button('tab','career',portrait+'<span class="character-quick-name"><strong>'+label+'</strong><small>'+t('Stufe','Level')+' '+progress.level+' · '+points+'</small></span><span class="character-quick-open" aria-hidden="true">›</span>',{css:'character-quick-button'+(character.points>0?' character-points-ready':'')})+'</div>');
  mount('command-center',renderCommandCenter(site));
  el('save-status').textContent=saveMessage;
  mount('site-summary',stat('Standortkosten je Stunde',money(siteFixed(site)))+stat('Vor Ort versandbereit',String(count(site.goods))));
  el('detail-nav').hidden=!detailOpen;
  el('detail-toggle').setAttribute('aria-expanded',String(detailOpen));
  el('detail-toggle').textContent=detailOpen?'Verwaltung ▴':'Verwaltung ▾';
  el('site-list').hidden=g.sites.length<2;
  mount('site-list',g.sites.length<2?'':g.sites.map(branch=>'<button type="button" data-act="site" data-key="'+branch.id+'" aria-current="'+(branch===site)+'">'+REGIONS[branch.id].name+'</button>').join(''));
  document.querySelectorAll('[data-act=speed]').forEach(item=>item.setAttribute('aria-pressed',String(Number(item.dataset.key)===speed)));
  document.querySelectorAll('[data-act=dispatch-mode]').forEach(item=>item.setAttribute('aria-pressed',String((item.dataset.key==='manual')===g.playerDispatch)));
  document.querySelectorAll('.tabs button').forEach(item=>item.dataset.key===pane?item.setAttribute('aria-current','page'):item.removeAttribute('aria-current'));
  const mobileLabels=Career.language()==='en'?{hall:'Floor',desk:'Orders',planning:'Plan',director:'Manage',career:'Career'}:{hall:'Halle',desk:'Aufträge',planning:'Plan',director:'Leitung',career:'Karriere'};
  for(const node of document.querySelectorAll('[data-mobile-label]'))node.textContent=mobileLabels[node.dataset.mobileLabel];
  el('mobile-nav').setAttribute('aria-label',Career.language()==='en'?'Quick navigation':'Schnellnavigation');
  el('mobile-pause').setAttribute('aria-pressed',String(speed===0));
  el('mobile-pause').setAttribute('aria-label',speed?(Career.language()==='en'?'Pause simulation':'Simulation pausieren'):(Career.language()==='en'?'Resume simulation':'Simulation starten'));
  el('mobile-speed-icon').textContent=speed?'Ⅱ':'▶';
  el('mobile-speed-label').textContent=speed?'Pause':(Career.language()==='en'?'Play':'Start');
  el('mobile-pause').disabled=Boolean(g.careerEnded);
  renderJourney();
}
function describePress(site,press) {
  if(!pressPlaced(site,press))return 'Noch nicht aufgestellt';
  const block=pressStartBlock(g,site,press);
  if(block)return block;
  if(press.reserved) return 'Für Auftrag '+press.reserved+' reserviert';
  if(press.setup>0) return 'Rüstet · '+timeLeft(press.setup);
  if(!room(g,site,'goods')) return 'Warenlager voll';
  const recipe=PRODUCTS[press.product];
  const missing=recipe.route.find(op=>!installedFinish(site,op));
  if(missing) return FINISH[missing].name+' fehlt';
  if(site.raw[recipe.material]<recipe.units) return MATERIALS[recipe.material][0]+' fehlt';
  return 'Bereit';
}
function renderHall(site) {
  const tipped=g.cash<0;
  const stopped=site.presses.filter(press=>press.fault);
  const breakdown=stopped.length?'<div class="issue"><strong>'+stopped.length+' '+(stopped.length===1?'Druckmaschine steht':'Druckmaschinen stehen')+'</strong><div class="inline">'+button('tab','machines','Betriebstechnik',{css:'small'})+'</div></div>':'';
  const paused=speed===0?'<div class="inline pause-actions">'+button('speed',1,'Schicht starten',{primary:true})+'</div>':'';
  const payday=monthPayment(g.t);
  const salaryDue=payday-g.t<=24*HOUR?payrollForecast(g):0;
  const taxDue=(g.finance?.taxBills??[]).reduce((sum,bill)=>sum+(bill.paid===null&&bill.due-g.t<=24*HOUR?bill.amount:0),0);
  const short=salaryDue+taxDue>Math.max(g.cash,0)&&!tipped?
    '<div class="issue"><strong>'+(salaryDue&&taxDue?'Gehälter und Steuern bald fällig':salaryDue?'Monatsgehälter bald fällig':'Steuerzahlung bald fällig')+
    '</strong>'+button('tab','money','Liquidität prüfen',{css:'small'})+'</div>':'';
  const creditNote=tipped?'<div class="issue"><strong>'+(spendingRoom(g)>0?'Überziehung genutzt':'Überziehungslinie ausgeschöpft')+'</strong>'+
    button('tab','money','Finanzen',{css:'small'})+'</div>':'';
  mount('starter-tip',paused+creditNote+short+breakdown+'<div class="founder-status">'+(site.shop.founderRetired?'Chef nur in der Geschäftsführung':founderHours(g).here?'Chef im Betrieb bis '+clock(founderHours(g).closes).split(' · ')[1]:'Chef außer Haus · zurück um 08:00')+'</div>');
  mount('hall-career-shortcut',careerShortcut(site));
  const focused=document.activeElement;
  if(!(focused&&el('workbench').contains(focused)&&/INPUT|SELECT/.test(focused.tagName)))mount('workbench',renderWorkbench(site));
  const work=Object.values(site.queue).reduce((sum,queue)=>sum+count(queue),0);
  const press=site.presses.find(machine=>printCapacity(g,site,machine))||site.presses[0];
  const active=site.active&&speed>0;
  el('run-badge').textContent=active?'Schicht läuft':site.active?'Uhr pausiert':'Standort pausiert';
  el('run-badge').className='pill '+(active?'live':'');
  const input=press?PRODUCTS[press.product].material:'paper';
  const finish=Object.keys(FINISH).find(op=>installedFinish(site,op)&&count(site.queue[op]));
  const cargo=shippingPick(site);
  const lines=[
    ['Einkauf',count(site.raw)+' / '+capacity(site,'raw')+' Materialplätze',button('buy',input,'Material kaufen',{disabled:!room(g,site,'raw')||spendingRoom(g)<materialQuote(g,site,input)}),occupied(site,'raw')/capacity(site,'raw')],
    ['Druck',press?PRODUCTS[press.product].name+' · '+describePress(site,press):'Keine Druckmaschine',button('print',press?.id??'','Drucken',{primary:!site.shipped,disabled:!press||!printCapacity(g,site,press)}),press?.prog||0],
    ['Weiterverarbeitung',work?work+' Paletten in Arbeit':'Wartet auf Druckware',button('finish',finish??'','Bearbeiten',{primary:!site.shipped,disabled:!finish}),work/capacity(site,'goods')],
    ['Lager',occupied(site,'goods')+' / '+capacity(site,'goods')+' Warenplätze',button('tab','warehouse','Bestände'),occupied(site,'goods')/capacity(site,'goods')],
    ['Versand',count(site.goods)?count(site.goods)+' versandbereit'+(cargo?' · '+PRODUCTS[cargo].name:''):'Wartet auf Fertigware',button('ship',cargo??'','Versenden',{primary:!site.shipped,disabled:!cargo}),site.shipProgress]
  ];
  const shown=lines.filter((_,index)=>[true,Boolean(press),work>0,occupied(site,'goods')>0,Boolean(cargo)][index]);
  mount('stock-control',!g.playerDispatch&&site.presses.some(machine=>pressPlaced(site,machine))?button('stock-production','',site.stockProduction!==false?'Automatischen Lagerdruck stoppen':'Automatischen Lagerdruck starten',{css:'small subtle'}):'');
  mount('flow',shown.map(([label,detail,control,value])=>'<div class="console-line"><strong>'+label+'</strong><small>'+detail+'</small>'+control+meter(value,value>.9)+'</div>').join(''));
  const interventions=site.people.filter(person=>person.flagged);
  const flagged=interventions.map(person=>'<div class="news-line"><span>'+safe(person.name.split(' ')[0])+' · '+HABITS[person.habit][0]+'</span>'+button('talk',person.id,'Ansprechen',{css:'small'})+'</div>').join('');
  const news=site.news.slice(0,4).map(entry=>'<div class="news-line"><span>'+safe(entry.text)+'</span><small class="muted">'+clock(entry.t).split(' · ')[1]+'</small></div>').join('');
  const handover=site.staffIncidents?.length?'<details class="job-more" data-keep="shift-handover"><summary>Vorfälle im Team</summary>'+site.staffIncidents.slice(0,5).map(entry=>'<div class="news-line"><span>'+safe(entry.text)+'</span><small>'+clock(entry.t)+'</small></div>').join('')+'</details>':'';
  el('hall-radio').hidden=!(flagged||news||handover);
  mount('news',flagged+news+handover);
}
function renderShiftRecap() {
  const recap=shiftRecap;
  el('shift-recap').hidden=!recap;
  if(!recap)return;
  const news=recap.highlight;
  const payments=[recap.payroll?'Monatsgehälter '+money(recap.payroll):'',recap.tax?'Finanzamt '+money(recap.tax):''].filter(Boolean);
  mount('shift-recap','<div class="section-title"><h2>Während du weg warst</h2>'+button('recap-close','','Schließen',{css:'small subtle'})+'</div>'+
    '<small>'+clock(recap.from)+' bis '+clock(recap.to)+'</small><div class="recap-stats">'+
    stat('Aufträge bezahlt',String(recap.completed))+stat('Paletten versandt',String(recap.shipped))+stat('Kassenänderung',signed(recap.cash))+'</div>'+
    (payments.length?'<p>Abgebucht · '+payments.join(' · ')+'</p>':'')+
    (news?'<p>'+safe(REGIONS[news.site].name)+' · '+safe(news.text)+'</p>':'')+
    (g.cash<0?button('tab','money','Offene Zahlungen prüfen',{css:'small'}):''));
}

function pressTechnicalStats(model) {
  const tech=PRESS_TECH[model];
  return stat(tech.unitLabel,tech.units)+stat('Farbigkeit',tech.inkLabel)+stat('Schön- und Widerdruck',tech.duplexLabel)+stat('Medienformat',tech.format);
}
function pressCard(site,press) {
  const model=PRESSES[press.model], recipe=PRODUCTS[press.product];
  const opts=model.products.map(key=>option(key,PRODUCTS[key].name,key===press.product)).join('');
  const state=describePress(site,press);
  return '<article class="card stack"><div class="card-title"><h3>'+model.name+'</h3>'+pill('Nr. '+press.id)+'</div><p>'+model.method+' · '+model.batch+' Paletten/Durchlauf</p>'+
    selectChange('recipe',press.id,'Produkt',opts)+'<p>'+MATERIALS[recipe.material][0]+' · '+productSteps(press.product)+'</p>'+
    '<div class="stats">'+pressTechnicalStats(press.model)+stat('Status',state)+stat('Durchläufe auf Lager',String(press.runs))+stat('Verschleiß',number(press.wear||0)+' %')+meter((press.wear||0)/100,press.wear>62)+
    (press.fault?stat('Ausfallkosten je Spielstunde',money(PRESS_DOWNTIME[press.model]))+stat('Dieser Ausfall',money((press.downtimeCost||0)+(press.downtimePending||0))):'')+'</div>'+
    '<div class="inline">'+(!pressPlaced(site,press)?button('floor-open','p'+press.id,'Aufstellen',{primary:true}):button('print',press.id,'Auf Lager drucken',{disabled:!printCapacity(g,site,press)}))+
    button('press-on',press.id,press.on?'Ausschalten':'Einschalten',{css:'subtle',disabled:Boolean(press.reserved)})+
    (press.fault||press.service||press.wear?controlsForService(site,press):'')+'</div>'+maintenancePlanControls(press)+'</article>';
}
function renderMachines(site) {
  const equipment=site.presses.map(press=>pressCard(site,press)).join('');
  const market=Object.entries(PRESSES).map(([key,model])=>'<article class="card stack"><h3>'+model.name+'</h3><p>'+model.method+'</p><p>'+model.note+'</p><div class="stats">'+pressTechnicalStats(key)+stat('Palette je Lauf',String(model.batch))+stat('Betrieb je Lauf',money(model.cost))+stat('Rüstzeit',timeLeft(model.setup))+(spendingRoom(g)>=model.price?stat('Kasse nach Kauf',money(g.cash-model.price)):'')+'</div>'+button('machine',key,money(model.price)+' · kaufen',{disabled:spendingRoom(g)<model.price})+'</article>').join('');
  const finishing=Object.entries(FINISH).map(([key,item])=>{
    const placed=installedFinish(site,key);
    const spare=fixtures(site).find(fixture=>fixture.type==='finish'&&fixture.ref===key&&!site.layout.places[fixture.id]);
    const owned=site.machines[key];
    const pending=count(site.queue[key]);
    return '<article class="card stack"><div class="card-title"><h3>'+item.name+'</h3>'+(owned?pill(placed+'/'+owned+' aufgestellt'):'')+'</div><p>'+item.verb+' · '+item.batch+' Paletten je Lauf</p>'+(pending?'<div class="stats">'+stat('Paletten in der Warteschlange',String(pending))+meter(site.progress[key])+'</div>':'')+(spendingRoom(g)>=item.price?stat('Kasse nach Kauf',money(g.cash-item.price)):'')+'<div class="inline">'+button('finish-machine',key,money(item.price)+' · kaufen',{disabled:spendingRoom(g)<item.price})+(spare?button('floor-open',spare.id,'Aufstellen',{primary:true}):'')+(placed&&pending?button('finish',key,'Bearbeiten'):'')+'</div></article>';
  }).join('');
  const tech=maintenanceCrew(g,site);
  const service=site.presses.some(press=>pressPlaced(site,press))?'<section class="card stack"><div class="card-title"><h2>Betriebstechnik</h2>'+pill(tech.length+' im Dienst')+'</div><div class="inline">'+
    (g.playerDispatch?'':button('auto-repair','',site.shop.autoRepair?'Reparatur automatisch':'Reparatur manuell',{css:'subtle'}))+button('tab','staff','Personal einteilen')+'</div></section>':'';
  const installed=equipment?heading('Eigene Druckmaschinen')+'<div class="cards">'+equipment+'</div>':'';
  const printMarket=heading('Druckmaschinen kaufen')+'<div class="cards">'+market+'</div>';
  const postpress=heading('Weiterverarbeitung')+'<div class="cards">'+finishing+'</div>';
  return equipment?installed+service+postpress+printMarket:printMarket+postpress;
}
function skillCards(skills) {
  return '<div class="role-grid">'+ROLE_KEYS.map((key,i)=>'<span>'+ROLES[key][1]+'<b>'+skills[i]+'</b></span>').join('')+'</div>';
}
function staffMemory(person,site) {
  const memory=person.memory;
  if(!memory)return '';
  const training=Object.entries(memory.skills).filter(([,value])=>value>=1).map(([role,value])=>ROLES[role][1]+' '+Math.floor(value)+'/40');
  const ties=Object.entries(memory.people).map(([id,link])=>{
    const colleague=site.people.find(member=>member.id===Number(id));
    return colleague?'<li>'+safe(colleague.name)+' · '+link.talks+' Gespräche'+(link.pranks?' · '+link.pranks+' Streiche':'')+'</li>':'';
  }).join('');
  return '<details data-keep="memory-'+person.id+'" class="job-more"><summary>Erfahrungen und Kontakte</summary>'+
    (training.length?'<p>Praxis: '+training.join(' · ')+'</p>':'')+
    '<p>'+memory.incidents+' Vorfälle · '+memory.warnings+' Gespräche mit dem Chef</p>'+
    (ties?'<ul>'+ties+'</ul>':'')+
    (memory.events.length?'<ul>'+memory.events.slice(0,5).map(entry=>'<li>'+safe(entry.text)+' <small>'+clock(entry.t)+'</small></li>').join('')+'</ul>':'')+'</details>';
}
function renderStaff(site) {
  const crew=site.people.map(person=>{
    const options=Object.keys(ROLES).map(key=>option(key,ROLES[key][0],key===person.role)).join('');
    const shift=person.shift??'legacy';
    const shifts=Object.entries(SHIFTS).filter(([key])=>key!=='legacy'||shift==='legacy').map(([key,item])=>option(key,item.name+' · '+item.hours,key===shift)).join('');
    const alternatives=g.sites.filter(branch=>branch!==site).map(branch=>option(branch.id,REGIONS[branch.id].name,false)).join('');
    const habit=activeHabit(g,person);
    const companion=site.people.find(member=>member.id===person.breakWith);
    const status=person.breakUntil>g.t?pill('Pause · '+timeLeft(person.breakUntil-g.t)+(companion?' · mit '+safe(companion.name.split(' ')[0]):''),'live'):habit?pill(person.flagged?habit[0]:'Abwesend','alert'):'';
    return '<article class="card staff-card"><div><h3>'+safe(person.name)+' '+pill('Level '+wageLevel(person))+' '+status+' '+pill(MOODS[staffMood(g,person)])+'</h3><p>'+money(monthlyWage(person))+' / Monat · '+(onShift(person,g.t)?'Im Dienst':'Außer Dienst')+' · '+(wageLevel(person)<12?Math.floor(person.xp%18)+'/18 EP':'Höchstlevel')+'</p>'+skillCards(person.skills)+staffTrainingPanel(site,person)+staffMemory(person,site)+'</div>'+
      '<div class="stack">'+selectChange('role',person.id,'Einsatzbereich',options)+selectChange('shift',person.id,'Schicht',shifts)+(alternatives?selectChange('move',person.id,'Standortwechsel',option('','Standort wählen',true)+alternatives):'')+'</div>'+
      '<div class="inline">'+(person.flagged?button('talk',person.id,'Ansprechen',{css:'small'}):'')+button('fire',person.id,'Entlassen',{css:'small subtle'})+'</div></article>';
  }).join('');
  const offers=candidates(g).map(person=>'<article class="card stack"><div class="card-title"><h3>'+safe(person.name)+'</h3>'+pill('Level '+person.base)+'</div>'+skillCards(person.skills)+'<div class="stats">'+stat('Monatsgehalt',money(monthlyWage({...person,xp:0,shift:site.defaultShift??'early'})))+stat('Einstellkosten',money(person.fee))+'</div>'+button('hire',person.id,'Einstellen',{primary:true,disabled:spendingRoom(g)<person.fee})+'</article>').join('');
  const assigned=site.people.filter(person=>onShift(person,g.t)).length;
  const activeShifts=new Set(g.sites.filter(branch=>branch.active).flatMap(branch=>branch.people.map(person=>person.shift??'legacy')));
  const shiftNote=activeShifts.size===1&&!activeShifts.has('legacy')?'Ein-Schicht-Betrieb · Feierabend wird übersprungen.':'Schichtbeginn und Schichtende richten sich nach der Besetzung.';
  const duty=Object.entries(SHIFTS).filter(([key])=>key!=='legacy').map(([id,item])=>'<article class="card stack"><h3>'+item.name+'</h3>'+stat('Besetzung',String(site.people.filter(person=>person.shift===id).length))+stat('Dienstzeit',item.hours)+stat('Zuschlag',Math.round((item.factor-1)*100)+' %')+button('shift-default',id,site.defaultShift===id?'Standard für neue Leute':'Als Standard wählen',{disabled:site.defaultShift===id})+'</article>').join('');
  return heading('Team · '+site.people.length+' · '+assigned+' im Dienst',site.people.length?'Bei voller Besetzung '+money(monthlyPayroll(site))+' pro Monat':'')+'<div class="cards list">'+(crew||'<div class="card"><p>Du arbeitest an diesem Standort noch allein.</p></div>')+'</div>'+
    '<details class="card job-more" data-keep="staff-shifts"><summary>Schichtplan</summary><p>'+shiftNote+'</p><div class="cards">'+duty+'</div></details>'+
    heading('Bewerbungen','Die Bewerberliste ändert sich im Lauf der Spieltage.')+'<div class="cards">'+offers+'</div>';
}
function transferCost(site,lane) { return Math.round((lane==='raw'?95:110)*1.48**site.storage[lane]); }
function transferFormMarkup(site) {
  const choices=g.sites.filter(branch=>branch!==site);
  if(!choices.length) return '<p>Umlagerungen sind möglich, sobald du einen zweiten Standort betreibst.</p>';
  const target=choices.find(branch=>branch.id===transferForm.destination)??choices[0];
  const types=transferForm.lane==='raw'?MATERIALS:PRODUCTS;
  const entry=transferForm.key in types?transferForm.key:Object.keys(types)[0];
  return '<form id="transfer-form" class="stack"><div class="inline">'+
    '<label class="field">Ziel<select name="destination" data-form="destination">'+choices.map(branch=>option(branch.id,REGIONS[branch.id].name,branch===target)).join('')+'</select></label>'+
    '<label class="field">Bestand<select name="lane" data-form="lane">'+option('raw','Material',transferForm.lane==='raw')+option('goods','Fertige Ware',transferForm.lane==='goods')+'</select></label>'+
    '<label class="field">Artikel<select name="key" data-form="key">'+Object.keys(types).map(key=>option(key,(types[key].name??types[key][0])+' · '+site[transferForm.lane][key]+' verfügbar',key===entry)).join('')+'</select></label>'+
    '<label class="field">Menge<input type="number" name="qty" min="1" step="1" max="9999" data-form="qty" value="'+safe(transferForm.qty)+'" required></label></div>'+
    '<p id="quote"></p><button type="submit" class="primary" id="send-transfer">Umlagerung beauftragen</button></form>';
}
function refreshQuote() {
  const form=el('transfer-form');
  if(!form||pane!=='warehouse') return;
  const fields=new FormData(form);
  const ticket=transferQuote(g,findSite(),g.sites.find(site=>site.id===fields.get('destination')),fields.get('lane'),fields.get('key'),fields.get('qty'));
  el('quote').textContent=ticket?money(ticket.fee)+' Fracht · Ankunft '+clock(ticket.due):'Menge, verfügbare Ware und Platz am Ziel prüfen.';
  el('send-transfer').disabled=!ticket||spendingRoom(g)<ticket.fee;
}
function renderWarehouse(site) {
  const material=Object.entries(MATERIALS).map(([key,item])=>'<tr><td>'+item[0]+'</td><td>'+site.raw[key]+'</td><td>'+money(materialQuote(g,site,key))+'</td><td>'+button('buy',key,'Bis zu 6 kaufen',{css:'small',disabled:!room(g,site,'raw')||spendingRoom(g)<materialQuote(g,site,key)})+'</td></tr>').join('');
  const finished=Object.entries(PRODUCTS).map(([key,recipe])=>'<tr><td>'+recipe.name+'</td><td>'+Object.values(site.queue).reduce((s,queue)=>s+queue[key],0)+'</td><td>'+site.goods[key]+'</td><td>'+button('ship',key,'Versenden',{css:'small',disabled:!site.goods[key]||(!site.wholesale&&!site.demand[key]&&site.deal?.p!==key)})+'</td></tr>').join('');
  const trips=g.transfers.map(item=>'<div class="news-line"><span>'+REGIONS[item.from].name+' → '+REGIONS[item.to].name+' · '+item.qty+' '+(item.lane==='raw'?MATERIALS[item.key][0]:PRODUCTS[item.key].name)+'</span><small class="muted">'+timeLeft(item.due-g.t)+'</small></div>').join('');
  const lots=Object.entries(site.shop.stock).map(([key,item])=>'<tr><td>'+STOCK[key].name+'</td><td>'+number(item.qty)+' '+STOCK[key].unit+'</td><td>'+money(item.value)+'</td></tr>').join('');
  const pool=unit=>stat(unit,number(orderStockUsed(site,unit))+' / '+number(sheetCapacity(site,unit)))+meter(orderStockUsed(site,unit)/sheetCapacity(site,unit));
  const buffer=bufferedOrders(site).sort((a,b)=>a.due-b.due);
  const waiting=buffer.map(job=>'<div class="news-line"><span>'+safe(BY_ORDER[job.spec].title)+' · '+safe(orderStatus(job))+'</span>'+button('hall-ticket',job.id,'Auftrag öffnen',{css:'small subtle'})+'</div>').join('');
  return procurementPanel(site)+heading('Auftragslager','Separater Lagerbereich für Kundenaufträge')+
    '<article class="card stack">'+pool('Bogen')+pool('m')+stat('Chargenplätze',buffer.length+' / '+orderBufferCapacity(site))+meter(buffer.length/orderBufferCapacity(site),buffer.length>=orderBufferCapacity(site))+waiting+
    (lots?'<div class="table-wrap"><table><thead><tr><th>Bedruckstoff</th><th>Restmenge</th><th>Bestandswert</th></tr></thead><tbody>'+lots+'</tbody></table></div>':'<p>Material wird bei der Fertigungsplanung des Auftrags beschafft.</p>')+'</article>'+
    heading('Lagerware','Zwischenlager und Fertigwaren belegen zusammen den Warenplatz für Lagerware. Eingehende Umlagerungen reservieren Platz.')+
    '<div class="cards"><article class="card stack"><h3>Materiallager</h3>'+stat('Bestand / Kapazität',occupied(site,'raw')+' / '+capacity(site,'raw'))+stat('Noch frei',String(room(g,site,'raw')))+meter(occupied(site,'raw')/capacity(site,'raw'))+
    '<div class="table-wrap"><table><thead><tr><th>Material</th><th>Platz</th><th>Preis/E.</th><th>Einkauf</th></tr></thead><tbody>'+material+'</tbody></table></div>'+
    '<div class="inline">'+button('storage','raw',money(transferCost(site,'raw'))+' · ausbauen',{disabled:spendingRoom(g)<transferCost(site,'raw')})+(g.playerDispatch?'':button('automation','buy',site.buy?'Auto-Einkauf für Lagerdruck an':'Auto-Einkauf für Lagerdruck aus',{css:'subtle'}))+'</div></article>'+
    '<article class="card stack"><h3>Warenlager</h3>'+stat('Bestand / Kapazität',occupied(site,'goods')+' / '+capacity(site,'goods'))+stat('Noch frei',String(room(g,site,'goods')))+meter(occupied(site,'goods')/capacity(site,'goods'))+
    '<div class="table-wrap"><table><thead><tr><th>Produkt</th><th>In Arbeit</th><th>Fertig</th><th>Versand</th></tr></thead><tbody>'+finished+'</tbody></table></div>'+
    '<div class="inline">'+button('storage','goods',money(transferCost(site,'goods'))+' · ausbauen',{disabled:spendingRoom(g)<transferCost(site,'goods')})+button('dock','',money(90*site.dock)+' · Rampe ausbauen',{disabled:spendingRoom(g)<90*site.dock})+'</div></article></div>'+
    heading('Umlagerung','Verschicke Material oder Fertigware an einen anderen Standort. Ankunft und Kosten richten sich nach Strecke und Menge.')+
    '<div class="cards"><article class="card stack"><h3>Transport beauftragen</h3>'+transferFormMarkup(site)+'</article><article class="card"><h3>Unterwegs</h3>'+(trips||'<p>Gerade sind keine Transporte unterwegs.</p>')+'</article></div>';
}
function districtHours(region) {
  const hour=value=>String(value).padStart(2,'0')+':00';
  return region.quiet?hour(region.quiet[1])+'–'+hour(region.quiet[0])+' Uhr':'Auch nachts erlaubt';
}
function renderRegions() {
  const key=regionFocus??findSite().id;
  const region=REGIONS[key], cost=expansionPrice(region);
  const owned=g.sites.find(branch=>branch.id===key);
  const map='<div class="city-map" role="group" aria-label="Satellitenansicht der Stadt">'+Object.entries(REGIONS).map(([id,district])=>{
    const active=g.sites.some(branch=>branch.id===id);
    return '<button type="button" class="map-dot" data-act="focus-region" data-key="'+id+'" data-focus="map-'+id+'" aria-pressed="'+(id===key)+'" aria-label="'+district.name+(active?' · eigener Standort':' · zum Kauf')+'" style="left:'+district.x+'%;top:'+district.y+'%;--pin:'+district.color+'"><i></i>'+district.name+'</button>';
  }).join('')+'</div>';
  const status=owned?(owned.lease?'Gemietet':'Eigentum'):'Zum Kauf';
  const price=!owned?stat('Halle und Grundstück',money(region.price))+stat(region.permit[0],money(region.permit[1]))+stat('Kaufpreis gesamt',money(cost)):'';
  const action=owned?'<div class="inline">'+button('site',key,'Halle öffnen',{primary:true})+button('site-active',key,owned.active?'Standort pausieren':'Standort fortsetzen',{css:'subtle'})+(owned.lease?button('buyout',key,'Miete ablösen · '+money(buyoutPrice(owned)),{disabled:spendingRoom(g)<buyoutPrice(owned)}):'')+'</div>':
    '<div class="stack">'+button('region',key,'Halle kaufen · '+money(cost),{primary:true,disabled:spendingRoom(g)<cost})+
    (spendingRoom(g)<cost?'<small class="bad">Im verfügbaren Budget fehlen '+money(cost-spendingRoom(g))+'.</small>':'')+'</div>';
  return '<div class="region-layout">'+map+'<article class="card stack region-card"><div class="card-title"><div><div class="kicker">'+region.district+'</div><h3>'+region.name+'</h3></div>'+pill(status,owned?'live':'')+'</div><p>'+region.info+'</p><div class="stats">'+price+
    stat('Betriebskosten je Stunde',money(owned?siteFixed(owned):region.fixed))+stat('Druckbetrieb',districtHours(region))+
    stat('Material- / Warenplätze',region.raw+' / '+region.goods)+stat('Starke Nachfrage',region.focus.map(p=>PRODUCTS[p].name).join(', '))+
    stat('Konkurrenz',RIVALS[key][0])+'</div>'+action+'</article></div>';
}
function renderMarket(site) {
  const rivals=competition(g,site,RIVALS[site.id][1]);
  const pulse=marketPulse(g,site);
  const run=site.shop.campaign?.until>g.t;
  const campaign=run?'<p>'+CAMPAIGNS[site.shop.campaign.kind][0]+' läuft bis '+clock(site.shop.campaign.until)+'.</p>':Object.entries(CAMPAIGNS).map(([key,item])=>button('campaign',key,item[0]+' · '+money(item[1]),{disabled:spendingRoom(g)<item[1]})).join('');
  const priceCards=Object.entries(PRODUCTS).map(([key,recipe])=>{
    const levels=[.8,.9,1,1.1,1.2,1.3];
    const prices=levels.map(rate=>option(rate,Math.round(rate*100)+' % vom Basispreis',rate===site.prices[key])).join('');
    const active=site.deal?.p===key;
    return '<article class="card stack"><div class="card-title"><h3>'+recipe.name+'</h3>'+pill(site.demand[key]+' Nachfrage')+'</div><p>'+productSteps(key)+'</p><div class="stats">'+stat('Marktverkauf je Palette',money(sellPrice(g,site,key)))+stat('Restposten',money(sellPrice(g,site,key,true)))+stat('Fertig im Lager',String(site.goods[key]))+'</div>'+
      selectChange('price',key,'Preisstrategie',prices)+(active?pill('Für Auftrag reserviert','alert'):'')+'</article>';
  }).join('');
  const active=site.deal;
  const deals=active?'<article class="card stack"><h3>'+active.name+'</h3><p>'+PRODUCTS[active.p].name+' · noch '+timeLeft(active.due-g.t)+'</p>'+stat('Geliefert',active.delivered+' / '+active.qty)+stat('Auszahlung',money(active.reward))+meter(active.delivered/active.qty)+'</article>':
    dealOffers(g,site).map((offer,i)=>'<article class="card stack"><h3>'+offer.name+'</h3><p>'+offer.qty+' Paletten '+PRODUCTS[offer.p].name+' · '+offer.hours+' Spielstunden</p>'+stat('Bei Erfüllung',money(offer.reward))+stat('Bei Verspätung',money(offer.penalty))+button('deal',i,'Auftrag annehmen',{primary:true})+'</article>').join('');
  const sales=!g.playerDispatch&&site.people.some(person=>person.role==='sales')?'<article class="card stack"><h3>Vertrieb</h3>'+button('team-sales','',site.shop.autoSales===false?'Auftragsannahme aktivieren':'Auftragsannahme pausieren',{css:'small'})+'</article>':'';
  return livingPanel(site)+customerPanel(site)+'<div class="cards">'+sales+'<article class="card stack"><h3>Konkurrenz im Viertel</h3>'+pill(pulse.name,'live')+'<p>'+pulse.text+'</p>'+stat('Konkurrent',rivals.name)+stat('Schwerpunkt',PRODUCTS[rivals.specialty].name)+stat('Preisindex',Math.round(rivals.listed*100)+' %')+(rivals.sale?'<p>Preisaktion läuft. Kunden vergleichen in diesem Segment genauer.</p>':'')+'</article><article class="card stack"><h3>Lokale Akquise</h3><p>Werbung kostet sofort. Für einige Spielstunden steigen Auftragschancen und Nachfrage.</p><div class="inline">'+campaign+'</div></article></div>'+
    heading('Lagerverkauf')+'<div class="inline">'+(g.playerDispatch?'':button('automation','sell',site.sell?'Auto-Versand an':'Auto-Versand aus'))+button('automation','wholesale',site.wholesale?'Restpostenverkauf an':'Restpostenverkauf aus',{css:'subtle'})+'</div>'+
    heading('Regionale Nachfrage','Sie erholt sich stündlich. Höhere Preise bremsen die Nachfrage, Vertriebskräfte verbessern Preis und Absatz.')+'<div class="cards">'+priceCards+'</div>'+
    heading('Großaufträge','Auszahlung bei vollständiger Lieferung.')+'<div class="cards">'+deals+'</div><div class="market-contacts">'+button('shadow','','Hinterzimmer',{css:'small subtle'})+'</div>';
}
function financeCharts(game) {
  let balance=game.cash;
  const recent=game.ledger.slice(0,32);
  const points=[{at:game.t,balance}];
  for(const entry of recent) {
    balance=moneyRound(balance-entry.amount);
    points.push({at:entry.t,balance});
  }
  points.reverse();
  const low=Math.min(0,...points.map(point=>point.balance));
  const high=Math.max(0,...points.map(point=>point.balance));
  const span=high-low||1;
  const zero=(0-low)/span*100;
  const bars=points.length>1?points.map(point=>{
    const height=Math.max(.6,Math.abs(point.balance)/span*100);
    const bottom=point.balance>=0?zero:Math.max(0,zero-height);
    return '<span class="'+(point.balance<0?'negative':'positive')+'" style="--foot:'+bottom.toFixed(2)+'%;--size:'+height.toFixed(2)+'%" title="'+
      safe(clock(point.at)+' · '+money(point.balance))+'"></span>';
  }).join(''):'';
  const groups=[
    ['Material und Produktion',['supplies','energy','setup','prepress','postpress','waste']],
    ['Standort und Versorgung',['fixed','electricity','water','overhead']],
    ['Personal',['payroll','hiring']],
    ['Investitionen',['capex']],
    ['Zinsen und Steuern',['interest','tax','financing']]
  ].map(([label,keys])=>({label,amount:moneyRound(keys.reduce((sum,key)=>sum-(game.total[key]??0),0))}));
  const top=Math.max(1,...groups.map(item=>item.amount));
  return '<div class="cards finance-charts"><figure class="card finance-chart"><figcaption><h3>Kontostand im Verlauf</h3><strong>'+signed(game.cash)+'</strong></figcaption>'+
    (bars?'<div class="cash-bars" style="--zero:'+zero.toFixed(2)+'%" role="img" aria-label="'+safe('Kontostand von '+money(points[0].balance)+' bis '+money(game.cash))+ '">'+bars+'</div>'+
      '<div class="chart-caption"><span>'+clock(points[0].at)+'</span><span>Letzte '+recent.length+' Buchungen</span></div>':'<p class="muted">Die ersten Buchungen erscheinen hier.</p>')+
    '</figure><figure class="card finance-chart"><figcaption><h3>Größte Kostenblöcke</h3><small>Seit Gründung</small></figcaption>'+
    groups.map(({label,amount})=>'<div class="expense-bar"><div><span>'+label+'</span><strong>'+money(amount)+'</strong></div>'+
      '<i style="--fill:'+Math.max(0,amount/top*100).toFixed(2)+'%" aria-hidden="true"></i></div>').join('')+'</figure></div>';
}
function renderMoney(site) {
  const finance=ensureFinance(g);
  const bill=finance.taxBills.at(-1);
  const payroll=payrollForecast(g);
  const payday=monthPayment(g.t);
  const funding=moneyRound(payroll-g.cash);
  const revenue=(g.total.revenue||0)+(g.total.contract||0)+(g.total.orderRevenue||0)+(g.total.shadowRevenue||0);
  const expenses=Object.keys(ACCOUNT).filter(key=>!['loan','repay','cardDraw','cardRepay','revenue','contract','orderRevenue','shadowRevenue'].includes(key));
  const receivables=g.sites.flatMap(branch=>branch.shop.jobs.filter(job=>job.phase==='invoice').map(job=>({branch,job}))).sort((a,b)=>a.job.invoice-b.job.invoice);
  const costs=expenses.reduce((s,key)=>s-(g.total[key]||0),0);
  const rows=g.ledger.slice(0,44).map(item=>'<tr><td>'+clock(item.t)+'</td><td>'+(item.site?REGIONS[item.site].name:'Unternehmen')+'</td><td>'+ACCOUNT[item.type]+'</td><td>'+signed(item.amount)+'</td></tr>').join('');
  const taxEstimate=moneyRound((operatingResult(g)-finance.taxBase-payrollAccrued(g))*TAX_RATE);
  const nextAssessment=(Math.floor(monthAt(g.t)/12)+1)*YEAR-8*HOUR;
  const locationRates=Object.entries(operatingRates(site)).map(([key,value])=>stat(ACCOUNT[key]+' / Betriebsstunde',money(value))).join('');
  const receiptRows=receivables.map(({branch,job})=>'<div class="receivable-row">'+
    stat(safe(BY_ORDER[job.spec].client)+' · '+REGIONS[branch.id].name+' · '+clock(job.invoice),money(job.price-(job.partnerBalance??0)))+
    button('payment-wait',branch.id+'/'+job.id,'Bis Zahlung warten',{css:'small',disabled:!speed&&g.cash>=0})+
    button('factor-at',branch.id+'/'+job.id,'Vorfinanzieren',{css:'small subtle'})+'</div>').join('');
  return industryPanels(Career.brief(),'finance')+'<div class="cards finance-overview"><article class="card stack"><h3>Kasse und Kredit</h3>'+stat('Kontostand',signed(g.cash))+
    stat('Überziehungslinie',money(overdraftLimit(g)))+stat('Für Ausgaben verfügbar',money(spendingRoom(g)))+stat('Offener Kredit',money(g.debt))+
    stat('Freier Kreditrahmen',money(Math.max(0,loanLimit(g)-g.debt)))+stat('Zinsen je Betriebsstunde',money(interest(g)))+
    '<div class="inline">'+button('borrow','',g.debt>=loanLimit(g)?'Kreditrahmen ausgeschöpft':money(Math.min(150,loanLimit(g)-g.debt))+' aufnehmen',{primary:true,disabled:g.debt>=loanLimit(g)})+
    button('repay','','Bis zu 150 € tilgen',{disabled:!g.debt||g.cash<1})+'</div></article>'+
    '<article class="card stack"><h3>Monatsgehälter</h3>'+stat('Aufgelaufen',money(payrollAccrued(g)))+stat('Voraussichtlich fällig',money(payroll))+stat('Nächste Abbuchung',businessDate(payday))+
    (payroll>0&&funding>0?'<p class="bad">Mit dem heutigen Kassenstand fehlen '+money(funding)+'.</p>':'')+
    (finance.lastPayroll?'<small>Zuletzt abgebucht '+money(finance.lastPayroll.total)+' am '+businessDate(finance.lastPayroll.at)+'</small>':'')+'</article>'+
    '<article class="card stack"><h3>Finanzamt</h3>'+
    (bill?stat('Bescheid für Jahr '+bill.year,money(bill.amount))+stat(bill.paid===null?'Fällig am':'Abgerechnet am',businessDate(bill.paid??bill.due)):'')+
    stat('Nächster Jahresabschluss',businessDate(nextAssessment))+stat('Steuerschätzung laufendes Jahr',money(Math.max(0,taxEstimate)))+
    '<small>Im Spiel gelten 25 % auf den positiven Betriebsgewinn aus Erlösen und laufenden Kosten. Fälligkeit sieben Spieltage nach Jahresabschluss.</small></article></div>'+
    '<article class="card stack"><h3>Offene Forderungen</h3>'+
    (receiptRows?stat('Nach Partnerrestzahlungen',money(receivables.reduce((sum,{job})=>sum+job.price-(job.partnerBalance??0),0)))+receiptRows:'<p>Derzeit sind keine Rechnungen offen.</p>')+'</article>'+financeCharts(g)+
    '<details class="card job-more" data-keep="finance-costs"><summary>Betriebskosten und Ergebnis</summary><div class="cards"><section class="stack"><h3>Unternehmen</h3>'+stat('Umsatz',money(revenue))+
    expenses.filter(key=>g.total[key]).map(key=>stat(ACCOUNT[key],money(-g.total[key]))).join('')+stat('Zahlungssaldo ohne Kredite',signed(revenue-costs))+'</section>'+
    '<section class="stack"><h3>'+REGIONS[site.id].name+'</h3>'+locationRates+stat('Standortkosten je Betriebsstunde gesamt',money(siteFixed(site)))+
    stat('Gehälter pro Monat bei aktueller Besetzung',money(monthlyPayroll(site)))+stat('Saldo seit Eröffnung',signed(count(site.total)))+
    stat('Kundenaufträge abgeschlossen',String(site.shop.completed))+stat('Paletten versandt',number(site.shipped))+'</section></div></details>'+
    '<details class="card job-more" data-keep="finance-entries"><summary>Buchungen</summary><div class="table-wrap"><table><thead><tr><th>Zeit</th><th>Standort</th><th>Buchung</th><th>Betrag</th></tr></thead><tbody>'+
    (rows||'<tr><td colspan="4">Noch keine Buchungen</td></tr>')+'</tbody></table></div></details>';
}
const screens={ planning:renderPlanning, career:renderCareer, director:renderDirector, studio:renderStudio, layout:layoutCard,machines:renderMachines,staff:renderStaff,warehouse:renderWarehouse,regions:renderRegions,market:renderMarket,money:renderMoney };

function render(force=false) {
  if(!force&&Date.now()<holdRenderUntil)return;
  if(viewMode!=='play'||!g)return;
  const site=findSite();
  presentHeader(site);
  renderShiftRecap();
  el('desk-pane').hidden=pane!=='desk';
  el('hall-pane').hidden=pane!=='hall';
  el('other-pane').hidden=['hall','desk'].includes(pane);
  if(pane==='hall') renderHall(site);
  else if(pane==='desk') {
    const control=document.activeElement;
    if(force||!(control&&el('desk-pane').contains(control)&&/INPUT|SELECT/.test(control.tagName)))mount('desk-pane',renderDesk(site));
  }
  else {
    const control=document.activeElement;
    const typing=control&&el('other-pane').contains(control)&&/INPUT|SELECT/.test(control.tagName);
    if(force||!typing) {
      const [title,detail]=headlines[pane];
      mount('other-pane',(pane==='layout'?'':heading(title,detail))+(pane==='career'?goalsPanel()+characterPanel():pane==='director'?emergencyPanel():'')+screens[pane](site));
    }
    if(pane==='warehouse') refreshQuote();
  }
  if(g.notice) { alertUser(g.notice);g.notice=''; }
}

const journeyNames={hall:['Werkhalle','Factory floor'],desk:['Aufträge','Orders'],planning:['Produktionsplan','Planning'],layout:['Grundriss','Floor plan'],director:['Betriebsleitung','Management'],studio:['Vorstufenstudio','Prepress studio'],career:['Karriere','Career'],machines:['Maschinen','Machines'],staff:['Personal','Staff'],warehouse:['Lager','Warehouse'],regions:['Standorte','Locations'],market:['Markt','Market'],money:['Finanzen','Finance']};
function renderJourney(){
  const en=Career.language()==='en',select=el('journey-select'),back=el('journey-back'),forward=el('journey-forward');
  if(!select)return;
  const lang=en?'en':'de';
  if(select.dataset.lang!==lang){select.replaceChildren(...Object.entries(journeyNames).map(([key,names])=>new Option(names[en?1:0],key)));select.dataset.lang=lang;}
  select.value=pane;select.setAttribute('aria-label',en?'Choose area':'Bereich wechseln');
  el('journey-label').textContent=en?'Current area':'Aktueller Bereich';
  el('journey-nav').setAttribute('aria-label',en?'Page history':'Seitenverlauf');
  back.textContent=en?'← Back':'← Zurück';forward.textContent=en?'Forward →':'Weiter →';
  back.disabled=journeyIndex<=0;forward.disabled=journeyIndex>=journey.length-1;
}
function scrollToJourney(){
  if(matchMedia('(max-width:760px), (max-width:950px) and (max-height:500px) and (pointer:coarse)').matches){
    window.scrollTo({top:window.scrollY+el('journey-anchor').getBoundingClientRect().top,behavior:'instant'});
  }else window.scrollTo({top:0,behavior:'instant'});
}
function switchPane(key,historyMove=false) {
  if(!Object.hasOwn(journeyNames,key))return;
  if(key!==pane)setSiteFigures(false);
  if(!historyMove){journeyScrollToken++;journeyPointerScroll=null;}
  if(!historyMove){
    if(journeyOwner!==g||journey[journeyIndex]?.key!==pane){journeyOwner=g;journey=[{key:pane,y:window.scrollY}];journeyIndex=0;}
    if(key!==pane){
      journey[journeyIndex].y=window.scrollY;
      journey.splice(journeyIndex+1);journey.push({key,y:0});
      if(journey.length>50)journey.shift();journeyIndex=journey.length-1;
    }
  }
  detailOpen=key in screens&&!['layout','career','director','studio','planning'].includes(key);
  pane=key;
  render(true);
  if(!historyMove)scrollToJourney();
}
function moveJourney(delta){
  const next=journeyIndex+delta;
  if(next<0||next>=journey.length)return;
  const savedPointer=journeyPointerScroll;journeyPointerScroll=null;
  journey[journeyIndex].y=savedPointer&&savedPointer.owner===g&&savedPointer.index===journeyIndex?savedPointer.y:window.scrollY;
  journeyIndex=next;const entry=journey[next],owner=g,token=++journeyScrollToken;
  switchPane(entry.key,true);
  const restore=()=>{if(token===journeyScrollToken&&owner===g&&viewMode==='play'&&journey[journeyIndex]===entry&&pane===entry.key)window.scrollTo({top:entry.y,behavior:'instant'});};
  // Reapply after layout/ResizeObserver/translation settles; never restore a superseded page.
  restore();requestAnimationFrame(()=>{restore();requestAnimationFrame(restore);});
}
// Accessible in-flow disclosure, closed before navigation and profile changes.
function setSiteFigures(open){
  const toggle=el('site-figures-toggle'),panel=el('site-figures-panel');
  if(!toggle||!panel)return;
  toggle.setAttribute('aria-expanded',String(Boolean(open)));
  panel.hidden=!open;
}
el('site-figures-toggle').addEventListener('click',()=>setSiteFigures(el('site-figures-panel').hidden));
document.addEventListener('keydown',event=>{
  const toggle=el('site-figures-toggle'),panel=el('site-figures-panel');
  if(event.key!=='Escape'||panel.hidden||(!toggle.contains(document.activeElement)&&!panel.contains(document.activeElement)))return;
  event.preventDefault();setSiteFigures(false);toggle.focus({preventScroll:true});
});
el('journey-select').addEventListener('change',event=>switchPane(event.target.value));
el('journey-nav').addEventListener('pointerdown',event=>{
  const button=event.target.closest('button[data-act^="journey-"]');
  if(!button||button.disabled)return;
  journeyPointerScroll={owner:g,index:journeyIndex,y:window.scrollY};
  // Native pointer focus must not scroll the sticky history controls into the page.
  event.preventDefault();
  // Touch navigation does not need programmatic focus: mobile browsers can pan the
  // viewport to the focused sticky control even when preventScroll is requested.
  if(event.pointerType!=='touch')button.focus({preventScroll:true});
});
el('journey-nav').addEventListener('pointercancel',()=>{journeyPointerScroll=null;});
for(const type of ['wheel','pointerdown','keydown'])window.addEventListener(type,()=>{journeyScrollToken++;journeyPointerScroll=null;},{passive:true,capture:true});
const mastForJourney=document.querySelector('.mast');
if(typeof ResizeObserver==='function'&&mastForJourney)new ResizeObserver(()=>document.documentElement.style.setProperty('--mast-height',mastForJourney.offsetHeight+'px')).observe(mastForJourney);
function advanceManual(role,key,operator=0) {
  if(operator===0&&findSite()?.shop.founderRetired)return;
  const site=findSite();
  task={role,key:role,worker:operator,press:role==='print'?Number(key):null,
    fixture:role==='finish'?placedForFinish(site,key,'store'):null,until:Date.now()+4800};
  if(!g.started) { g.started=true;speed=1; }
}
function invest(site,type,key) {
  if(type==='machine'&&PRESSES[key]&&spendingRoom(g)>=PRESSES[key].price) {
    book(g,'capex',-PRESSES[key].price,site);addPress(g,site,key);report(g,site,PRESSES[key].name+' gekauft. Stellplatz im Grundriss wählen.');
  }
  if(type==='finish-machine'&&FINISH[key]&&spendingRoom(g)>=FINISH[key].price) {
    book(g,'capex',-FINISH[key].price,site);site.machines[key]++;report(g,site,FINISH[key].name+' gekauft. Stellplatz im Grundriss wählen.');
  }
  if(type==='storage'&&['raw','goods'].includes(key)) {
    const cost=transferCost(site,key);
    if(spendingRoom(g)>=cost) { book(g,'capex',-cost,site);site.storage[key]++; }
  }
  if(type==='dock'&&spendingRoom(g)>=90*site.dock) { book(g,'capex',-90*site.dock,site);site.dock++; }
}
function forecastOperatingCost(game,until) {
  if(!Number.isFinite(until)||until<=game.t)return 0;
  let cost=0;
  for(let boundary=(currentHour(game)+1)*HOUR;boundary<=until+1e-7;boundary+=HOUR) {
    if(nextShiftAfterClose(game,boundary-.001)!==null)continue;
    cost+=totalFixed(game);
    cost+=interest(game,game.cash-cost);
  }
  const payday=monthPayment(game.t);
  if(payday<=until+1e-7) {
    const laterMonths=Math.max(0,monthAt(until)-monthAt(payday));
    cost+=payrollForecast(game,payday)+laterMonths*game.sites.reduce((sum,site)=>sum+monthlyPayroll(site),0);
  }
  cost+=(game.finance?.taxBills??[]).reduce((sum,bill)=>sum+(bill.paid===null&&bill.due<=until?bill.amount:0),0);
  return moneyRound(cost);
}
function waitForPayment(site,id) {
  const job=site.shop.jobs.find(item=>item.id===id);
  if(job?.phase!=='invoice'||!Number.isFinite(job.invoice)||!speed&&g.cash>=0)return;
  const until=job.invoice;
  while(job.phase==='invoice'&&g.t<until-1e-7)runShiftStep(Math.min(.5,until-g.t),{notify:false,stopAt:until,freezeProduction:!speed});
  if(job.phase==='invoice'&&g.t>=until-1e-7)settleInvoice(g,site,job);
  
}
function waitForOrder(site,id) {
  const job=site.shop.jobs.find(item=>item.id===id);
  const blocked=job&&orderTaskBlock(g,site,job);
  const press=job?.task&&getOrderPress(site,job);
  const until=blocked&&(job.task?.founderCover||job.task?.founder&&!job.task.automatic)&&!founderHours(g).here?founderHours(g).nextOpen:blocked?(press?.service&&!repairWaiting(g,site,press)?Math.max(g.t+.3,press.offline):(currentHour(g)+1)*HOUR):job?.task?.end??(job?.phase==='invoice'?job.invoice:NaN);
  fastForward(until);
}
function fastForward(until,pauseAtClosing=false) {
  if(!speed||!Number.isFinite(until)||until<=g.t)return;
  while(g.t<until-1e-7) {
    const stepSize=Math.min(.3,until-g.t)+(pauseAtClosing?0:.000001);
    if(runShiftStep(stepSize,{stopAt:pauseAtClosing?until:Infinity}))break;
  }
  if(pauseAtClosing&&nextShiftAfterClose(g,g.t)!==null)speed=0;
}
function selectFixture(site,key) {
  if(!fixtures(site).some(item=>item.id===key))return;
  const known=site.layout.places[key];
  layoutTool.id=key;layoutTool.r=known?.r??0;layoutTool.suggestion=null;
  if(known){layoutTool.x=known.x;layoutTool.y=known.y;}
}
function commitFixture(site,x,y,r) {
  const fixture=fixtures(site).find(item=>item.id===layoutTool.id);
  if(fixture&&placementCells(fixture,{x,y,r}).some(cell=>view3D.occupied?.(site,...cell))) {
    alertUser('Die Stellfläche ist gerade von Personal belegt.');
    return;
  }
  const issue=moveFixture(site,layoutTool.id,x,y,r);
  if(issue)alertUser(issue);
  else {
    const name=fixtures(site).find(item=>item.id===layoutTool.id).name;
    layoutTool.suggestion=null;layoutTool.id=null;
    alertUser(name+' steht am neuen Platz.');
  }
}
document.addEventListener('dragstart',event=>{
 const card=event.target.closest?.('[data-plan-job]');if(!card||pane!=='planning'||!event.dataTransfer)return;
 event.dataTransfer.setData('text/plain',card.dataset.planJob);event.dataTransfer.effectAllowed='move';holdRenderUntil=Date.now()+10000;
});
document.addEventListener('dragover',event=>{if(pane==='planning'&&event.target.closest?.('[data-plan-drop]'))event.preventDefault()});
document.addEventListener('dragend',()=>{holdRenderUntil=0});
document.addEventListener('drop',event=>{
 const lane=event.target.closest?.('[data-plan-drop]');if(!lane||pane!=='planning'||!g||g.careerEnded)return;
 event.preventDefault();holdRenderUntil=0;
 const site=findSite(),job=site.shop.jobs.find(j=>j.id===Number(event.dataTransfer?.getData('text/plain')));
 if(!setJobPriority(site,job,lane.dataset.planDrop==='on'))alertUser(opsText('Maximal zwei Prioritätsaufträge.','Two priority jobs at most.'));
 render(true);autosave();
});
document.addEventListener('pointerdown',event=>{
  if(event.target.closest('button[data-act], summary'))holdRenderUntil=Date.now()+1000;
});
document.addEventListener('pointercancel',()=>{holdRenderUntil=0;});
document.addEventListener('click',event=>{
  holdRenderUntil=0;
  const target=event.target.closest('button[data-act]');
  if(!target||target.disabled)return;
  const {act,key}=target.dataset;
  if(pauseBlocked(act)||awayBlocked(act))return;
  if(act==='new'&&Career.resume())return;
  if(act==='load'){Career.accounts();return;}
  if(act==='save'){autosave();Career.accounts();return;}
  if(g?.careerEnded&&viewMode==='play'&&!['menu','tab','detail-nav','theme','close','journey-back','journey-forward'].includes(act)){alertUser('Die Geschäftsführung wurde abberufen.');return;}
  if(act==='theme') {
    themePreference=document.documentElement.dataset.theme==='dark'?'light':'dark';
    try { localStorage.setItem(THEME_KEY,themePreference); } catch {}
    applyTheme();return;
  }
  if(act==='close') { el('dialog').close();return; }
  if(act==='menu') { leave();return; }
  if(act==='exit') { leave('exit');return; }
  if(act==='new') {
    dialog('Neue Druckerei gründen','<form id="new-form" class="stack"><label class="field">Firmenname<input name="companyName" maxlength="45" required value="Hafendruck" autofocus></label><label class="field">Schwierigkeit<select name="difficulty"><option value="normal">Normal</option><option value="hard">Manager</option><option value="hardcore">Hardcore</option></select></label><p class="muted">Du startest ohne Gebäude, Maschinen oder Personal. Die erste Aufgabe ist die Suche nach einem geeigneten Mietobjekt.</p><button class="primary" type="submit">Gebäude suchen</button></form>');
    return;
  }
  if(act==='load') { showLoad();return; }
  if(act==='delete-save') {
    const label=key==='all'?'Alle Spielstände':key==='legacy'&&oldSave()?'Bisheriger Spielstand':saves().find(slot=>slot.id===key)?.label;
    if(label)dialog('Spielstände löschen','<p><strong>'+safe(label)+'</strong> '+(key==='all'?'werden':'wird')+' dauerhaft entfernt.</p><div class="inline">'+
      button('load','','Abbrechen')+button('delete-save-confirmed',key,'Endgültig löschen',{css:'warn'})+'</div>');
    return;
  }
  if(act==='delete-save-confirmed') {
    if(deleteSaveSlot(key))showLoad();
    return;
  }
  if(act==='credits') {
    dialog('Credits','<p>Druckerei Simulator · Wirtschaftssimulation</p><p class="muted">Konzept, Programmierung und 3D-Modelle für dieses Browserspiel. Die dargestellten Firmen und Personen sind fiktiv.</p><p class="muted">Fachliche Grundlagen · <a href="https://www.cip4.org/print-automation/jdf" target="_blank" rel="noopener noreferrer">CIP4-Auftragsworkflow</a>, <a href="https://fogra.org/zertifizieren/medienvorstufe/contract-proof-creation" target="_blank" rel="noopener noreferrer">Fogra Contract Proof</a> und <a href="https://www.fespa.com/en/news-media/understanding-print-technologies-from-inkjet-screen-to-flexo-offset/" target="_blank" rel="noopener noreferrer">FESPA Druckverfahren</a>.</p><p class="muted">Inspiration für Standortentscheidungen · <a href="https://www.gog.com/en/game/pizza_connection_2" target="_blank" rel="noopener noreferrer">Pizza Connection 2</a></p>');
    return;
  }
  if(act==='load-slot') {
    if(key==='legacy') { const legacy=oldSave();if(legacy)start(migrateLegacy(legacy)); }
    else {
      const slot=saves().find(item=>item.id===key);
      if(slot) start(slot.game,slot.auto?slot.id:makeID(),slot.auto&&slot.idle?(Date.now()-slot.savedAt)/1000:0);
    }
    return;
  }
  if(act==='rent-first'&&viewMode==='found'&&rentFirstSite(g,key)) {
    ensureShop(g);showScreen('play');autosave(false);window.scrollTo(0,0);return;
  }
  if(viewMode!=='play'||!g) return;
  const site=findSite();
  const press=site.presses.find(item=>item.id===Number(key));
  const stationRole={buy:'buy',print:'print',finish:'finish',ship:'ship'}[act];
  if(g.playerDispatch&&stationRole) {
    const reason=dispatchReason(g,site,stationRole,selectedOperator);
    if(reason){alertUser(reason);return;}
  } else if(site.shop.founderRetired&&stationRole&&!availableWorker(g,site,stationRole)) {
    alertUser('Wartet auf '+ROLES[stationRole][0]+'. Der Chef arbeitet nur noch in der Geschäftsführung.');
    return;
  }
  switch(act) {
    case 'dispatch-mode':
      if(key==='manual'||key==='auto')switchDispatchMode(key==='manual');
      break;
    case 'hall-person': {
      if(!g.playerDispatch)break;
      const person=site.people.find(member=>member.id===Number(key));
      const blocked=person&&personalControlBlock(g,person);
      if(blocked){alertUser(person.name+' · '+blocked);return;}
      if(key==='0'||person)selectedOperator=Number(key);
      break;
    }
    case 'recap-close': shiftRecap=null;break;
    case 'save': showSave();return;
    case 'mobile-pause':
      speed=speed?0:1;g.started=true;if(!speed)task=null;
      break;
    case 'speed':
      if([0,1,3,6].includes(Number(key))) {
        speed=Number(key);g.started=true;if(!speed)task=null;
      }
      break;
    case 'tab': switchPane(key);return;
    case 'journey-back': moveJourney(-1);return;
    case 'journey-forward': moveJourney(1);return;
    case 'hall-offers': dialog('Aufträge annehmen',orderCatalogue(site));return;
    case 'hall-ticket':
      g.shop.selected[site.id]=Number(key);
      switchPane('desk');
      return;
    case 'hall-station': {
      if(key==='office'){switchPane('desk');return;}
      if(key==='breakroom'){switchPane('staff');return;}
      const routes={raw:'warehouse',store:'warehouse',receipt:'warehouse',in:'warehouse',out:'desk',dispatch:'desk',prepress:'desk',qa:'desk'};
      const phases={prepress:['preflight','correction','proof','approval'],qa:['qa','remedy'],dispatch:['dispatch','invoice'],out:['dispatch','invoice']};
      const queue=site.shop.jobs.filter(job=>!['paid','cancelled'].includes(job.phase)).sort((a,b)=>queueRank(site,a)-queueRank(site,b)||a.due-b.due);
      const nearby=queue.find(job=>phases[key]?.includes(job.phase)||(key==='p'+job.press&&['ctp','makeready','print','remedy'].includes(job.phase))||(key.startsWith('f-')&&job.phase==='finish'&&key===(job.finishFixture??placedForFinish(site,BY_ORDER[job.spec].route[job.parts],job.where))));
      if(nearby) {
        g.shop.selected[site.id]=nearby.id;
        render(true);
        el('workbench').querySelector('.bench-work button:not([disabled]), .bench-work select')?.focus();
        return;
      }
      if(key.startsWith('p')&&/^p\d+$/.test(key)) {
        const machine=site.presses.find(item=>'p'+item.id===key);
        if(machine)dialog(PRESSES[machine.model].name,pressCard(site,machine)+button('floor-open',key,'Im Grundriss versetzen'));
      } else if(key.startsWith('f-'))switchPane('machines');
      else if(routes[key])switchPane(routes[key]);
      return;
    }
    case 'detail-nav':
      detailOpen=!detailOpen;
      break;
    case 'floor-open': selectFixture(site,key);switchPane('layout');return;
    case 'floor-select': selectFixture(site,key);break;
    case 'floor-clear': layoutTool.id=null;layoutTool.suggestion=null;break;
    case 'floor-rotate': layoutTool.r=1-layoutTool.r;layoutTool.suggestion=null;break;
    case 'floor-suggest': {
      const floor=FLOOR_SPECS[site.id],material=site.layout.places.raw;
      const near=material?[Math.min(floor.width-2,material.x+3),material.y]:[Math.floor(floor.width/3),Math.floor(floor.height/2)];
      if(layoutTool.id)layoutTool.suggestion=findSpace(site,layoutTool.id,near);
      if(!layoutTool.suggestion)alertUser('Aktuell ist keine durchgehend erreichbare Stellfläche frei.');
      break;
    }
    case 'floor-apply': if(layoutTool.suggestion) {const p=layoutTool.suggestion;commitFixture(site,p.x,p.y,p.r);}break;
    case 'floor-place': {
      const [x,y]=key.split(',').map(Number);
      layoutTool.x=x;layoutTool.y=y;
      if(layoutTool.id)commitFixture(site,x,y,layoutTool.r);
      else {
        const existing=fixtures(site).find(item=>site.layout.places[item.id]&&placementCells(item,site.layout.places[item.id]).some(cell=>equalCell(cell,[x,y])));
        if(existing)selectFixture(site,existing.id);
      }
      break;
    }
    case 'hall-routes': target.setAttribute('aria-pressed',String(view3D.routes()));return;
    case 'hall-perspective': target.setAttribute('aria-pressed',String(view3D.perspective()));return;
    case 'camera':
      if(key==='reset') view3D.reset();
      else if(key==='left'||key==='right') view3D.rotate(key==='left'?-.18:.18);
      else view3D.zoom(key==='in'?.16:-.16);
      return;
    case 'site':
      if(g.sites.some(branch=>branch.id===key)) { g.selected=key;selectedOperator=findSite().shop.founderRetired?null:0;task=null;resetLayoutTool();switchPane('hall'); }
      break;
    case 'focus-region':
      if(Object.hasOwn(REGIONS,key)) {regionFocus=key;render(true);}
      return;
    case 'region':
      if(expand(g,key)) {ensureShop(g);selectedOperator=0;task=null;regionFocus=key;resetLayoutTool();}
      break;
    case 'buyout': {const branch=g.sites.find(item=>item.id===key);if(branch)buyout(g,branch);break;}
    case 'campaign': startCampaign(g,site,key);break;
    case 'site-active': {
      const branch=g.sites.find(other=>other.id===key);
      if(branch) branch.active=!branch.active;
      break;
    }
    case 'buy': if(buyRaw(g,site,key,6,crewRates(g,site))) advanceManual('buy',key,g.playerDispatch?selectedOperator:0);break;
    case 'print': if(printBatch(g,site,press)) advanceManual('print',key,g.playerDispatch?selectedOperator:0);break;
    case 'finish': if(finishBatch(g,site,key)) advanceManual('finish',key,g.playerDispatch?selectedOperator:0);break;
    case 'ship': if(ship(g,site,key||undefined)) advanceManual('ship',key,g.playerDispatch?selectedOperator:0);break;
    case 'machine':case 'finish-machine':case 'storage':case 'dock': invest(site,act,key);break;
    case 'press-on': if(press&&!press.reserved)press.on=!press.on;break;
    case 'machine-service': {
      const [id,mode]=key.split('/');
      const machine=site.presses.find(item=>item.id===Number(id));
      if(!servicing(g,site,machine,mode,selectedOperator))alertUser(g.playerDispatch&&mode==='internal'?
        'Wähle eine verfügbare Figur der Betriebstechnik. Prüfe auch das Budget.':'Service nicht verfügbar.');
      else {
        if(el('dialog').open)el('dialog').close();
        alertUser('Service eingeplant.');
      }
      break;
    }
    case 'maintenance-menu':
      if(press)dialog('Wartungsfenster',Object.keys(SHIFTS).filter(shift=>shift!=='legacy').map(shift=>button('maintenance-plan',press.id+'/'+shift,SHIFTS[shift].name+' · '+SHIFTS[shift].hours)).join(''));
      return;
    case 'maintenance-plan': {
      const [id,shift]=key.split('/');
      const machine=site.presses.find(item=>item.id===Number(id));
      if(planMaintenance(g,machine,shift))el('dialog').close();
      break;
    }
    case 'maintenance-cancel':
      if(press){delete press.maintenancePlan;if(el('dialog').open)el('dialog').close();}
      break;
    case 'service-wait':
      if(press&&!repairWaiting(g,site,press)) {
        fastForward(press.offline);
        if(el('dialog').open)el('dialog').close();
      }
      break;
    case 'auto-repair': site.shop.autoRepair=!site.shop.autoRepair;break;
    case 'order-board': g.shop.selected[site.id]=0;break;
    case 'order-custom': dialog('Eigenes Angebot',customForm());return;
    case 'factor-at': {
      const [branchId,id]=String(key).split('/');
      const branch=g.sites.find(item=>item.id===branchId);
      if(branch&&factorInvoice(g,branch,branch.shop.jobs.find(job=>job.id===Number(id))))alertUser('Rechnung abzüglich Gebühr ausgezahlt.');
      break;
    }
    case 'factor':
      if(factorInvoice(g,site,site.shop.jobs.find(item=>item.id===Number(key))))alertUser('Rechnung abzüglich Gebühr ausgezahlt.');
      break;
    case 'prep-pack': {
      if(g.playerDispatch)return;
      const job=site.shop.jobs.find(item=>item.id===Number(key));
      if(job?.phase!=='preflight'||job.task)break;
      const issue=staffedAction(g,site,job,'preflight');
      if(issue)alertUser(issue);
      else if(job)job.prepPack=true;
      break;
    }
    case 'order-new': {
      const offer=orderBids.get(site.id+'/'+key)??100;
      if(!newOrder(g,site,key,offer)) {
        if(!orderAvailable(g,site).some(spec=>spec.id===key)&&el('dialog').open)dialog('Aufträge annehmen',orderCatalogue(site));
        alertUser(orderAvailable(g,site).some(spec=>spec.id===key)?'Angebot abgelehnt. Der Preis ist zu hoch.':'Anfrage ist abgelaufen oder bereits vergeben.');
      }
      else if(el('dialog').open)el('dialog').close();
      break;
    }
    case 'living-retain': case 'living-decline': if(!livingRetention(g,site,site.people.find(x=>x.id===Number(key)),act==='living-retain'))alertUser(opsText('Angebot nicht mehr verfügbar.','Offer no longer available.'));break;
    case 'pwa-install': if(pwaInstallEvent){const event=pwaInstallEvent;pwaInstallEvent=null;event.prompt().catch(()=>{});}break;
    case 'world-action': if(!worldAction(g,site,key))alertUser(opsText('Aktion derzeit nicht möglich.','Action unavailable.'));break;
    case 'living-action': if(!livingAction(g,site,key))alertUser(opsText('Aktion derzeit nicht möglich.','Action unavailable.'));break;
    case 'supplier-order': {const [sku,kind]=String(key).split('/');if(!orderSupplies(g,site,sku,kind))alertUser(opsText('Bestellung nicht möglich.','Purchase unavailable.'));break;}
    case 'staff-training': {const person=site.people.find(x=>x.id===Number(key));if(!trainEmployee(g,site,person,person?.role))alertUser(opsText('Schulung derzeit nicht möglich.','Training unavailable.'));break;}
    case 'job-priority': {const job=site.shop.jobs.find(j=>j.id===Number(key));if(!setJobPriority(site,job,!job?.priority))alertUser(Career.language()==='en'?'Two priority jobs per site at most.':'Maximal zwei Prioritätsaufträge je Standort.');break;}
    case 'order-select':
      if(site.shop.jobs.some(item=>item.id===Number(key)))g.shop.selected[site.id]=Number(key);
      break;
    case 'order-cancel': {
      const job=site.shop.jobs.find(item=>item.id===Number(key));
      if(job)dialog('Auftrag stornieren','<p>Die Vertragsgebühr beträgt '+money(Math.ceil(job.price*.07))+'. Der Standort verliert Kundenvertrauen.</p>'+
        (job.partnerBalance?'<p>Der Restbetrag für die bereits geleistete Partnerproduktion wird fällig: '+money(job.partnerBalance)+'.</p>':'')+
        button('cancel-confirm',job.id,'Stornierung bestätigen',{css:'warn'}));
      return;
    }
    case 'cancel-confirm':
      if(cancelJob(g,site,site.shop.jobs.find(item=>item.id===Number(key))))el('dialog').close();
      break;
    case 'shadow': {
      const heat=site.shop.heat||0;
      const offers=SHADOW.map((offer,index)=>'<article class="card stack"><h3>'+offer.name+'</h3><p>'+offer.text+'</p>'+stat('Auszahlung',money(offer.price))+stat('Prüfungsrisiko','+'+offer.risk)+button('shadow-deal',index,'Annehmen',{css:'warn',disabled:site.shop.shadowUntil>g.t} )+'</article>').join('');
      dialog('Hinterzimmer','<p>Fragwürdige Geschäfte können deine Kasse auffüllen. Betriebsprüfungen können Sanktionen und Rufverlust auslösen.</p>'+stat('Prüfungsrisiko',String(heat))+(site.shop.shadowUntil>g.t?'<p>Neue Angebote ab '+clock(site.shop.shadowUntil)+'.</p>':'')+offers);
      return;
    }
    case 'shadow-deal':
      if(shadowDeal(g,site,Number(key)))el('dialog').close();
      break;
    case 'production-start': {
      const [id,path]=key.split('/');
      const job=site.shop.jobs.find(item=>item.id===Number(id));
      const issue=startProduction(g,site,job,path);
      if(issue)alertUser(issue);
      break;
    }
    case 'staff-wait': fastForward(g.t+HOUR/4,true);break;
    case 'decision-wait': {
      const job=site.shop.jobs.find(item=>item.id===Number(key));
      const limit=g.t+2*HOUR;
      while(job&&(job.prepPack||job.production)&&!orderTaskBlock(g,site,job)&&!handoffWait(g,site,job)&&g.t<limit) {
        const press=getOrderPress(site,job);
        if(!job.task&&['makeready','print'].includes(job.phase)&&pressStartBlock(g,site,press))break;
        if(runShiftStep(Math.min(.3,limit-g.t)))break;
      }
      
      break;
    }
    case 'production-manual': {
      const job=site.shop.jobs.find(item=>item.id===Number(key));
      if(job){job.manualProduction=true;delete job.production;delete job.prepPack;delete job.productionIssue;}
      break;
    }
    case 'order-do': {
      const [id,action]=key.split('/');
      const job=site.shop.jobs.find(item=>item.id===Number(id));
      const problem=job?staffedAction(g,site,job,action,selectedOperator):'Auftrag nicht gefunden.';
      if(problem===null) {
        alertUser('Gerade ist niemand für „'+ROLES[jobWorkRole(job,action)][0]+'“ verfügbar. Prüfe Besetzung und Pausen.');
        return;
      }
      if(problem){alertUser(problem);return;}
      else if(!site.shop.founderRetired&&(!job.task?.automatic||job.task.founderCover)) {
        const role=action==='stock'?'buy':jobWorkRole(job,action);
        if(role)task={role,key:action,press:job.press,fixture:job.finishFixture,trip:job.task?.trip,started:Date.now(),until:Date.now()+4800};
      }
      break;
    }
    case 'reassign-job': {
      const order=site.shop.jobs.find(job=>job.id===Number(key));
      const role=order?.task&&jobWorkRole(order,order.task.key);
      if(!role||!g.playerDispatch)return;
      const reason=dispatchReason(g,site,role,selectedOperator,order);
      if(reason){alertUser(reason);return;}
      setTaskOperator(order,role,selectedOperator);
      break;
    }
    case 'order-wait': waitForOrder(site,Number(key));break;
    case 'payment-wait': {
      const [siteId,id]=String(key).split('/');
      const branch=g.sites.find(item=>item.id===siteId);
      if(branch)waitForPayment(branch,Number(id));
      break;
    }
    case 'director-disaster': Career.decide('disaster',key);break;
    case 'director-goals': Career.decide('goals',key);break;
    case 'director-character': {const id=String(key),before=Career.characterBrief();if(id.startsWith('class-')){const choice=before.classes.find(x=>x.id===id.slice(6));if(!choice?.enabled||!confirm(choice.name+' — '+opsText('Dauerhaft für diese Karriere wählen?','Choose permanently for this career?')))break;}Career.decide('character',key);const after=Career.characterBrief();if(after.classId!==before.classId)alertUser(opsText('Charakter gewählt: ','Character selected: ')+after.name);else if(after.points<before.points)alertUser(opsText('Attribut verbessert.','Attribute upgraded.'));break;}
    case 'director-keystone': case 'director-industry': case 'director-focus': case 'director-skill': case 'director-ceo': case 'director-biz': Career.decide(act.slice(9),key);break;
    case 'studio-event': resolveStudioEvent(g,site);break;
    case 'studio-start': studioStart(g,site,Number(key));break;
    case 'studio-train': studioTrain(g,site,key);break;
    case 'shift-default': if(key in SHIFTS&&key!=='legacy')site.defaultShift=key;break;
    case 'stock-production': site.stockProduction=site.stockProduction===false;break;
    case 'automation': if(['buy','sell','wholesale'].includes(key))site[key]=!site[key];break;
    case 'hire': if(hire(g,site,Number(key)))site.shop.staffProduction=true;break;
    case 'team-sales': site.shop.autoSales=site.shop.autoSales===false;break;
    case 'talk': if(intervene(g,site,Number(key))) task={role:'break',until:Date.now()+4400};break;
    case 'fire': {
      const person=site.people.find(member=>member.id===Number(key));
      if(person) dialog('Personalentscheidung','<p>'+safe(person.name)+' entlassen? Das bis jetzt aufgelaufene Gehalt wird am nächsten Zahltag ausgezahlt.</p>'+button('confirm-fire',site.id+'/'+person.id,'Entlassung bestätigen',{css:'warn'}));
      return;
    }
    case 'confirm-fire': {
      const [where,id]=key.split('/');
      const branch=g.sites.find(item=>item.id===where);
      if(branch) branch.people=branch.people.filter(person=>person.id!==Number(id));
      el('dialog').close();break;
    }
    case 'deal':
      if(!site.deal) {
        const offer=dealOffers(g,site)[Number(key)];
        if(offer) {site.deal=offer;report(g,site,'Auftrag angenommen · '+PRODUCTS[offer.p].name+'.');}
      }
      break;
    case 'borrow': {
      if(drawCredit(g))alertUser('Kredit ausgezahlt. Der offene Betrag kostet Zinsen.');
      break;
    }
    case 'repay': {
      const amount=Math.max(0,Math.min(150,g.debt,Math.floor(g.cash)));
      g.debt-=amount;book(g,'repay',-amount);break;
    }
    default:return;
  }
  render(true);
  autosave();
});
document.addEventListener('change',event=>{
  const control=event.target;
  if(viewMode!=='play'||!g)return;
  const site=findSite();
  if(control.dataset.form) {
    transferForm[control.dataset.form]=control.value;
    if(control.dataset.form==='lane') { transferForm.key=control.value==='raw'?'paper':'flyer';render(true); }
    refreshQuote();return;
  }
  const {change,key}=control.dataset;
  if(!change)return;
  if(change==='recipe') {
    const press=site.presses.find(machine=>machine.id===Number(key));
    if(!changeRecipe(g,site,press,control.value)) alertUser('Der Produktwechsel konnte nicht bezahlt werden.');
  }
  if(change==='role'&&control.value in ROLES) {
    const person=site.people.find(member=>member.id===Number(key));
    if(person) person.role=control.value;
  }
  if(change==='shift'&&control.value in SHIFTS) {
    const person=site.people.find(member=>member.id===Number(key));
    if(person)person.shift=control.value;
  }
  if(change==='move') {
    const branch=g.sites.find(other=>other.id===control.value&&other!==site);
    const person=site.people.find(member=>member.id===Number(key));
    if(person&&branch) {
      site.people=site.people.filter(member=>member!==person);
      branch.people.push(person);
      report(g,branch,person.name+' wechselt zum Standort '+REGIONS[branch.id].name+'.');
    }
  }
  if(change==='price'&&key in PRODUCTS&&[.8,.9,1,1.1,1.2,1.3].includes(Number(control.value))) {
    site.prices[key]=Number(control.value);
  }
  if(change==='bench-order'&&site.shop.jobs.some(job=>job.id===Number(control.value)))g.shop.selected[site.id]=Number(control.value);
  if(change==='operator'&&g.playerDispatch) {
    const person=site.people.find(member=>member.id===Number(control.value));
    if(control.value==='0'||person&&onShift(person,g.t)&&!personalControlBlock(g,person))selectedOperator=Number(control.value);
  }
  if(change==='graphics'&&['auto','eco','high'].includes(control.value)){document.documentElement.dataset.graphics=control.value;try{localStorage.setItem('druckereimanager-graphics',control.value)}catch{}}
  if(change==='dispatch-policy'&&!g.careerEnded)setDispatchPolicy(site,control.value);
  if(change==='idle-route'&&Object.hasOwn(IDLE_ROUTES,control.value))site.shop.idleRoute=control.value;
  if(change==='order-press') {
    const job=site.shop.jobs.find(item=>item.id===Number(key));
    if(job&&control.value)choosePress(site,job,control.value);
  }
  if(change==='order-mode'&&control.value in RUN_MODES) {
    const job=site.shop.jobs.find(item=>item.id===Number(key));
    if(job&&['plan','print'].includes(job.phase)&&!job.task)job.mode=control.value;
  }
  if(change==='order-layout'&&['best','normal','rotated'].includes(control.value)) {
    const job=site.shop.jobs.find(item=>item.id===Number(key));
    if(job?.phase==='plan'&&!job.task)job.orientation=control.value;
  }
  if(change==='floor-product'&&control.value in BY_ORDER)layoutTool.spec=control.value;
  if(change==='order-bid'&&[90,95,100,105,110].includes(Number(control.value))) {
    const bid=Number(control.value);
    orderBids.set(site.id+'/'+key,bid);
    const spec=orderAvailable(g,site).find(item=>item.id===key);
    const margin=control.closest('.offer')?.querySelector('[data-offer-margin]');
    if(spec&&margin)margin.innerHTML=offerMargin(spec,bid,partnerOrderBudget(g,site,spec).total);
  }
  if(change==='order-site') {
    const destination=g.sites.find(branch=>branch.id===control.value);
    const job=site.shop.jobs.find(item=>item.id===Number(key));
    if(transferJob(g,site,destination,job))g.selected=destination.id;
  }
  render(true);autosave();
});
document.addEventListener('keydown',event=>{
  if(viewMode==='play'&&g&&event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.repeat&&!document.querySelector('dialog[open]')&&!/INPUT|SELECT|TEXTAREA/.test(event.target.tagName)&&!event.target.isContentEditable){const key=event.key.toLowerCase(),dest=({'1':'hall','2':'desk','3':'money','4':'career'})[key];if(dest){event.preventDefault();switchPane(dest);return}if(key==='p'&&!g.careerEnded){event.preventDefault();speed=speed?0:1;g.started=true;if(!speed)task=null;render(true);autosave();return}}
  if(pane!=='layout'||!event.target.dataset.floorCell||viewMode!=='play')return;
  const movement={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[event.key];
  if(!movement)return;
  event.preventDefault();
  const site=findSite(),floor=FLOOR_SPECS[site.id];
  const [x,y]=event.target.dataset.key.split(',').map(Number);
  layoutTool.x=Math.min(floor.width-1,Math.max(0,x+movement[0]));
  layoutTool.y=Math.min(floor.height-1,Math.max(0,y+movement[1]));
  render(true);
  el('other-pane').querySelector('[data-key="'+layoutTool.x+','+layoutTool.y+'"]')?.focus();
});
document.addEventListener('input',event=>{
  if(event.target.id==='archive-filter')filterArchive(event.target.value);
  if(event.target.dataset.form==='qty') {
    transferForm.qty=event.target.value;
    refreshQuote();
  }
});
document.addEventListener('submit',event=>{
  if(!['new-form','save-form','transfer-form','custom-order-form'].includes(event.target.id)) return;
  event.preventDefault();
  const fields=new FormData(event.target);
  if(event.target.id==='new-form') {
    const name=String(fields.get('companyName')).trim().slice(0,45);
    if(name){Career.setMode(fields.get("difficulty"));start(newFounding(name,makeWorldSeed()));}
  } else if(event.target.id==='save-form') {
    const name=String(fields.get('label')).trim().slice(0,50);
    if(name&&storeSlot(makeID(),name)) { el('dialog').close();alertUser('Speicherstand angelegt.'); }
    else if(name) alertUser(saveMessage);
  } else if(event.target.id==='custom-order-form'&&viewMode==='play') {
    const job=quoteCustom(g,findSite(),String(fields.get('template')),Number(fields.get('copies')),String(fields.get('title')??''),Number(fields.get('percent')),String(fields.get('color')??''));
    if(job) {el('dialog').close();render(true);autosave(); }
    else alertUser('Angebot nicht angenommen. Prüfe Auflage und Preis.');
  } else if(g) {
    const from=findSite(),to=g.sites.find(branch=>branch.id===fields.get('destination'));
    if(transfer(g,from,to,fields.get('lane'),fields.get('key'),fields.get('qty'))) {
      render(true);autosave();
    } else alertUser('Die Umlagerung passt nicht in das Ziellager oder ist zu teuer.');
  }
});
document.addEventListener('visibilitychange',()=>{
  if(viewMode!=='play'||!g)return;
  if(document.hidden) { hiddenAt=Date.now();autosave(); }
  else if(hiddenAt) {
    const result=speed?offline((Date.now()-hiddenAt)/1000):null;
    hiddenAt=0;
    if(result)shiftRecap=result;
    
    render(true);autosave();
  }
});
window.addEventListener('pagehide',()=>{ if(viewMode==='play'&&g)autosave(); });
const view3D=createFactoryView(el('factory'),el('factory-overlay'),()=>{
  const site=findSite();
  return { g,site,speed,operator:selectedOperator,action:speed&&task?.until>Date.now()?task:null,voice:site?.voice?.until>g?.t?site.voice:null };
},(site,id,cell)=>{
  if(!speed){alertUser('Starte die Schicht, um Figuren zu bewegen.');return false;}
  if(!cell){alertUser('Wähle ein freies Hallenfeld.');return false;}
  if(!site.active){alertUser('Dieser Standort ist pausiert.');return false;}
  if(id===0) {
    if(!founderHours(g).here||site.shop.jobs.some(job=>job.task?.founderCover)){
      alertUser('Der Chef ist gerade nicht frei.');return false;
    }
  } else {
    const person=site.people.find(member=>member.id===id);
    const reason=person?dispatchReason(g,site,person.role,id):'Diese Figur ist nicht mehr am Standort.';
    if(reason){alertUser(reason);return false;}
  }
  return true;
});
setInterval(()=>{
  if(viewMode!=='play'||!g||document.hidden||!speed)return;
  for(let i=0;i<speed;i++) {
    const jumped=runShiftStep(.2);
    if(jumped)break;
  }
  render();
},200);
setInterval(()=>{ if(viewMode==='play'&&g&&!document.hidden)autosave(); },5000);

