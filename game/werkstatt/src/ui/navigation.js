'use strict';
// UI history only. Legacy runtime adapters: g, pane, viewMode, render, el, Career.
// UI-only page history; never serialized in a save or shared between profiles.
let journey=[], journeyIndex=-1, journeyOwner=null;
let journeyScrollToken=0, journeyPointerScroll=null;
const journeyNames={hall:['Werkhalle','Factory floor'],desk:['Aufträge','Orders'],planning:['Produktionsplan','Planning'],layout:['Grundriss','Floor plan'],director:['Betriebsleitung','Management'],studio:['Vorstufenstudio','Prepress studio'],career:['Karriere','Career'],machines:['Maschinen','Machines'],staff:['Personal','Staff'],warehouse:['Lager','Warehouse'],regions:['Standorte','Locations'],market:['Markt','Market'],money:['Finanzen','Finance']};
function renderJourney(){
  const en=Career.language()==='en',select=el('journey-select'),back=el('journey-back'),forward=el('journey-forward');
  if(!select)return;
  const lang=en?'en':'de';
  if(select.dataset.lang!==lang){select.replaceChildren(...Object.entries(journeyNames).map(([key,names])=>new Option(names[en?1:0],key)));select.dataset.lang=lang;}
  select.value=pane;select.setAttribute('aria-label',en?'Choose area':'Bereich wechseln');
  el('journey-label').textContent=en?'Current area':'Aktueller Bereich';
  el('journey-nav').setAttribute('aria-label',en?'Game navigation':'Spielnavigation');
  back.textContent='←';forward.textContent='→';back.setAttribute('aria-label',en?'Back':'Zurück');forward.setAttribute('aria-label',en?'Forward':'Weiter');back.title=back.getAttribute('aria-label');forward.title=forward.getAttribute('aria-label');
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
function installJourneyNavigation(){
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
const navigationForLayout=el('journey-nav');
if(typeof ResizeObserver==='function'&&navigationForLayout)new ResizeObserver(()=>{if(navigationForLayout.offsetHeight)document.documentElement.style.setProperty('--navigation-height',navigationForLayout.offsetHeight+'px');}).observe(navigationForLayout);
}
