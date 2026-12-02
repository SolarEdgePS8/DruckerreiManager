'use strict';

const STOCK = {
  gloss135:{ name:'Bilderdruck matt 135 g/m²', unit:'Bogen', price:.077, pack:250, width:320, height:450, grain:'SB', taxon:'paper' },
  silk170:{ foldSensitive:true, name:'Bilderdruck seidenmatt 170 g/m²', unit:'Bogen', price:.113, pack:250, width:320, height:450, grain:'BB', taxon:'paper' },
  uncoated90:{ name:'Offsetpapier 90 g/m²', unit:'Bogen', price:.065, pack:500, width:320, height:450, grain:'SB', taxon:'paper' },
  offset135:{ name:'Bilderdruck matt 135 g/m² · B2', unit:'Bogen', price:.135, pack:500, width:500, height:700, grain:'BB', taxon:'paper' },
  banner180:{ name:'Posterpapier 180 g/m² · Rolle 610 mm', unit:'m', price:.72, pack:50, width:610, height:1000, grain:'Rolle', taxon:'roll' },
  labelFilm:{ name:'PP-Haftfolie weiß · Rolle 330 mm', unit:'m', price:.55, pack:100, width:330, height:1000, grain:'Rolle', taxon:'adhesive' },
  board300:{ name:'Faltschachtelkarton 300 g/m² · B2', unit:'Bogen', price:.27, pack:250, width:500, height:700, grain:'BB', taxon:'board' }
};
const ORDER_SPECS = [
  { id:'cafe', title:'Neueröffnung', client:'Café Morgenrot', p:'flyer', size:'A6', box:[105,148], copies:500, color:'4/4 CMYK', pages:2, stock:'gloss135', up:8, legal:['toner','tonerPro'], route:['cut'], file:'bleed', proof:'soft', budget:159, hours:7, pay:0, tolerance:[4,.26], briefing:'500 Flyer für die Eröffnung. Beidseitig farbig, bündig geschnitten. Abholung heute.' },
  { id:'atelier', title:'Ausstellungsfolder', client:'Atelier Quarz', p:'brochure', size:'A5 offen A4', box:[297,210], copies:600, color:'4/4 CMYK', pages:4, stock:'silk170', up:2, legal:['toner','tonerPro'], route:['cut','fold'], file:'profile', proof:'soft', budget:308, hours:10, pay:4, tolerance:[3.5,.22], briefing:'Ein Vierseiter mit Einbruchfalz. Die Laufrichtung soll parallel zum Falz liegen.' },
  { id:'letter', title:'Einladung zur Lesung', client:'Buchhandlung Lesezeichen', p:'flyer', size:'DIN lang', box:[210,99], copies:1200, color:'4/4 CMYK', pages:2, stock:'uncoated90', up:5, legal:['toner','tonerPro'], route:['cut'], file:'font', proof:'soft', budget:251, hours:9, pay:3, tolerance:[4,.24], briefing:'Einladung auf ungestrichenem Papier. Kleine Textzeilen müssen sauber lesbar bleiben.' },
  { id:'poster', title:'Stadtplakate', client:'Kino Nord', p:'poster', size:'A2', box:[420,594], copies:120, color:'4/0 CMYK', pages:1, stock:'banner180', up:2, legal:['inkjet'], route:['cut'], file:'resolution', proof:'soft', budget:365, hours:10, pay:5, tolerance:[4.5,.35], briefing:'Sichtdistanz und Bildauflösung sind vereinbart. Poster einzeln zuschneiden.' },
  { id:'offset', title:'Programmflyer in Auflage', client:'Kulturamt West', p:'flyer', size:'A5', box:[148,210], copies:4800, color:'4/4 CMYK', pages:2, stock:'offset135', up:8, legal:['offset'], route:['cut'], file:'overprint', proof:'contract', budget:780, hours:15, pay:8, tolerance:[3,.16], briefing:'Der Kunde verlangt einen verbindlichen Farbproof. Vier Platten je Seite und einen zweiten Bogendurchgang für den Widerdruck einplanen.' },
  { id:'label', title:'Etiketten auf Rolle', client:'Mosterei Fink', p:'label', size:'85 × 65 mm', box:[85,65], copies:6000, color:'4/0 CMYK', pages:1, stock:'labelFilm', up:36, legal:['flexo'], route:['die'], file:'contour', proof:'soft', budget:625, hours:13, pay:8, tolerance:[4,.25], briefing:'Weiße Haftfolie. Stanzkontur und Wickelrichtung sind Teil der Freigabe.' },
  { id:'carton', title:'Faltschachteln für Proben', client:'Labor Seidenblatt', p:'carton', size:'Flachzuschnitt 210 × 170 mm', box:[210,170], copies:1800, color:'4/0 CMYK', pages:1, stock:'board300', up:6, legal:['offset'], route:['die','fold'], file:'contour', proof:'contract', budget:710, hours:16, pay:9, tolerance:[3.2,.18], briefing:'Erst stanzen und rillen, danach falzen. Sichtflächen und Stanzregister werden geprüft.' },
  { id:'reprint', title:'Aktionsflyer kurzfristig', client:'Markthalle am Kai', p:'flyer', size:'A6', box:[105,148], copies:1000, color:'4/4 CMYK', pages:2, stock:'gloss135', up:8, legal:['toner','tonerPro'], route:['cut'], file:null, proof:'soft', budget:213, hours:8, pay:4, tolerance:[4,.24], briefing:'Kleinauflage mit engem Termin. Das Layout wurde als druckfertige Datei geliefert.' }
];
const EXTRA_PRODUCTS=[
  ['karte','Postkarten','flyer','silk170',148,105,600,['cut'],184,['toner','tonerPro']],
  ['menu','Speisekarten','brochure','silk170',297,210,240,['cut','fold'],227,['toner','tonerPro']],
  ['tickets','Eintrittskarten','flyer','uncoated90',140,55,1000,['cut'],218,['toner','tonerPro']],
  ['flyerB2','Werbebeilagen','flyer','offset135',210,297,5000,['cut'],785,['offset']],
  ['sticker','Aufkleberbogen','sticker','labelFilm',65,65,2400,['die'],410,['flexo']],
  ['vinyl','Werbefolie','poster','banner180',420,590,120,['cut'],489,['inkjet']],
  ['calendar','Wandkalender','brochure','silk170',297,210,150,['cut'],434,[]],
  ['book','Bücher mit Klebebindung','brochure','silk170',148,210,300,['cut'],750,[]],
  ['textile','Textildruck','poster','banner180',300,250,100,[],428,[]],
  ['mug','Bedruckte Tassen','poster','banner180',190,80,144,[],510,[]],
  ['corrugated','Verpackungen aus Wellpappe','carton','board300',210,170,700,['die','fold'],674,[]],
  ['special','Sonderprodukt nach Beschreibung','flyer','gloss135',210,297,500,[],360,[]]
].map(([id,title,p,stock,w,h,copies,route,budget,legal])=>({ id,title,p,stock,box:[w,h],copies,route,budget,legal,
  size:w+' × '+h+' mm',color:'4/0 CMYK',pages:1,up:2,client:'Freier Angebotsmarkt',file:null,proof:'soft',hours:11,pay:3,tolerance:[4,.25],
  briefing:legal.length?'Auflage und Angebotspreis kannst du festlegen.':'Spezialproduktion über ein Partnerwerk.' }));
const BY_ORDER=Object.fromEntries([...ORDER_SPECS,...EXTRA_PRODUCTS].map(spec=>[spec.id,spec]));
const PREFLIGHT = {
  bleed:['Anschnitt fehlt','Die Gestaltung endet an der TrimBox. Beim Schnitt kann ein weißer Rand stehen bleiben.','Korrigierte Datei anfordern'],
  profile:['Ausgabebedingung weicht ab','Das gelieferte Farbprofil passt nicht zur geplanten Druckbedingung. Die Vorstufe braucht eine abgestimmte Konvertierung.','Farbkonvertierung abstimmen'],
  font:['Schrift nicht eingebettet','Die gelieferten Daten könnten am RIP mit einer Ersatzschrift ausgegeben werden.','PDF mit eingebetteter Schrift anfordern'],
  resolution:['Bildauflösung zu niedrig','Ein Motiv liegt unter der vereinbarten effektiven Auflösung für dieses Format.','Höher aufgelöstes Motiv anfordern'],
  overprint:['Weiß steht auf Überdrucken','Das weiße Logo könnte bei der Ausgabe verschwinden. Korrigiere die Einstellung und prüfe die Separationsvorschau erneut.','Überdrucken korrigieren'],
  contour:['Stanzkontur fehlt','Die Kontur fehlt als vereinbarte separate Sonderfarbe. Format und Kontur müssen erneut abgeglichen werden.','Korrigierte Stanzkontur anfordern']
};
const OP_NAMES={cut:'Schneiden',fold:'Falzen',die:'Stanzen und Rillen'};
const ORDER_PHASE = {
  preflight:['Vorstufe','PDF prüfen'], correction:['Vorstufe','Korrekturdaten'], proof:['Freigabe','Proof'], approval:['Freigabe','Kundenfreigabe'],
  plan:['Fertigungsplanung','Maschine und Material'], ctp:['Fertigungsplanung','Druckformen'], makeready:['Druck','Einrichten'], print:['Druck','Auflage drucken'],
  finish:['Weiterverarbeitung','Weiterverarbeitung'], qa:['Qualität','Endkontrolle'], remedy:['Qualität','Abweichung behandeln'],
  dispatch:['Versand','Verpacken und ausliefern'], invoice:['Abrechnung','Rechnung offen'], paid:['Abrechnung','Bezahlt'], cancelled:['Abrechnung','Storniert']
};
const ORDER_STEPS=['Vorstufe','Freigabe','Fertigungsplanung','Druck','Weiterverarbeitung','Qualität','Versand','Abrechnung'];
const RUN_MODES={ careful:['Kontrolliert',.83,.018,1.16], standard:['Standard',1,.035,1], rush:['Express',1.38,.082,.78] };
const JOB_COLORS=['1/0 Schwarz','1/1 Schwarz','4/0 CMYK','4/4 CMYK','5/0 CMYK + Weiß','5/0 CMYK + Sonderfarbe'];
function jobColors(spec) {
  const sides=/^(\d+)\/(\d+)/.exec(spec.color);
  return {front:Number(sides?.[1]??4),back:Number(sides?.[2]??0),white:spec.color.includes('Weiß'),spot:spec.color.includes('Sonderfarbe')};
}
function pressSupports(spec,model) {
  if(!spec.legal.includes(model))return false;
  const tech=PRESS_TECH[model], media=STOCK[spec.stock], colors=jobColors(spec);
  return tech.units>=Math.max(colors.front,colors.back)&&(!colors.white||tech.white)&&(!colors.spot||tech.spot)&&
    (!colors.back||(tech.duplex!=='none'&&!colors.white&&!colors.spot))&&Boolean(tech.roll)===(media.unit==='m')&&
    media.width<=tech.width&&(tech.roll||media.height<=tech.length);
}
function pressPasses(spec,model) {
  return jobColors(spec).back&&PRESS_TECH[model].duplex==='second-pass'?2:1;
}
const WORK_ROLES={ctp:'prepress',crease:'finish',preflight:'prepress',correct:'prepress',proof:'prepress',makeready:'print',print:'print',finish:'finish',qa:'quality',dispatch:'ship'};
const customerCorrection=job=>!['profile','overprint'].includes(BY_ORDER[job.spec].file);
const jobWorkRole=(job,key)=>key==='correct'&&customerCorrection(job)?null:WORK_ROLES[key];
const PREP_ACTIONS={preflight:'preflight',correction:'correct',proof:'proof',approval:'approval'};
function prepressBudget(spec) {
  const correction=['profile','overprint'].includes(spec.file);
  const contract=spec.proof==='contract';
  return {cost:4+(contract?24:4)+(correction?7:0),minutes:5+(contract?15:5)+12+(correction?10:spec.file?18:0)};
}
function prepOffer(job) { return prepressBudget(BY_ORDER[job.spec]); }
const SHOP_COST={prepress:'Vorstufe und Proof',postpress:'Auftragsbezogene Verarbeitung',service:'Wartung und Service',downtime:'Stillstandskosten',waste:'Entsorgung',orderRevenue:'Auftragseingänge',marketing:'Werbung und Akquise'};
const JOB_LABELS={...SHOP_COST,...ACCOUNT,assignedLabor:'Auftrag zugeordnete Arbeitszeit',internalFreight:'Interne Transportzeit'};
Object.assign(ACCOUNT,SHOP_COST);
const RIVALS = {
  hafen:['Kai & Kante Druck','flyer',.96], mitte:['Citycopy Zentrum','poster',1.04], west:['Westbogen Druck','brochure',.94],
  nord:['Etikettenwerk Nord','label',.91], sued:['Terminal Printservices','carton',.97]
};
const CAMPAIGNS={ quarter:['Stadtteilwerbung',28,4,.16], trade:['Gewerbekunden-Akquise',63,7,.26] };
const SHADOW=[
  {name:'Fragwürdige Sammlerauflage',text:'Ein Mittelsmann will eine Auflage mit ungeklärten Rechten und einen Vorschuss ohne reguläre Abrechnung.',price:165,risk:34},
  {name:'Material ohne Herkunftsnachweis',text:'Ein Zwischenhändler bietet einen zweifelhaften Warenposten mit schneller Auszahlung an.',price:115,risk:28}
];
function shadowDeal(g,site,index) {
  const offer=SHADOW[index],state=site.shop;
  if(!offer||state.shadowUntil>g.t)return false;
  state.heat=Math.min(130,(state.heat||0)+offer.risk);
  state.shadowCount=(state.shadowCount||0)+1;
  state.shadowUntil=g.t+2*HOUR;
  if(!state.auditAt)state.auditAt=g.t+3*HOUR;
  book(g,'shadowRevenue',offer.price,site);
  report(g,site,offer.name+' · Auszahlung '+offer.price+' €, erhöhtes Prüfungsrisiko.');
  return true;
}
Object.assign(ACCOUNT,{shadowRevenue:'Schattenumsatz',sanctions:'Sanktionen'});
function factorInvoice(g,site,job) {
  if(job?.phase!=='invoice'||job.invoice<=g.t)return false;
  worldSettle(g,site,job);
  const fee=moneyRound(job.price*.065);
  job.factorFee=fee;job.invoice=g.t;
  book(g,'financing',-fee,site);
  settleInvoice(g,site,job);
  return true;
}
ACCOUNT.financing='Rechnungsvorfinanzierung';

// Optional Living Industry campaign: versioned inside the native world, not a second game.
const LIVING_NEWS=[
 ['Die Kaffeemaschine fordert einen Tarifvertrag.','The coffee machine demands a collective agreement.','coffee'],
 ['Datei final_final_WIRKLICH_final.pdf ist wieder nicht final.','final_final_REALLY_final.pdf is not final again.','it'],
 ['Der Kunde möchte 100% Recycling und 0% Preisaufschlag.','The customer wants 100% recycled stock and 0% markup.','energy'],
 ['Der Wettbewerber hat eine neue Maschine. Sie passt nicht durch seine Tür.','The rival bought a new press. It does not fit through the door.','rival'],
 ['Ein Meeting zur Reduzierung von Meetings wurde einberufen.','A meeting to reduce meetings has been scheduled.','staff'],
 ['Der Auditor hat den Ordner mit den Auditordnern gefunden.','The auditor found the folder containing the audit folders.','quality']
];
// The new world sub-schema is optional in all existing v2 workshop saves.
const WORLD_MARKETS=[{id:'ch',de:'Schweiz',en:'Switzerland',currency:'CHF',rate:106,cost:1200},{id:'gb',de:'Großbritannien',en:'United Kingdom',currency:'GBP',rate:117,cost:1500},{id:'us',de:'USA',en:'United States',currency:'USD',rate:92,cost:1900}];
const WORLD_RIVALS=[{name:'Bogen & Bohne',focus:'flyer'},{name:'Etikett Express (fast pünktlich)',focus:'label'},{name:'CMYK & Söhne',focus:'carton'}];
function worldState(g,create=false){
 const l=g.living;if(!l?.enabled)return null;
 if(!l.world&&create){const day=sameDay(g.t);l.world={v:1,day,market:{},firms:WORLD_RIVALS.map((_,i)=>({cash:5000+i*1800,staff:2+i,presses:1,price:100,share:20+i*5,owned:false,review:0,revenue:0,costs:0})),halls:{},season:{start:day,paid:0,clean:0,completed:0,prestige:0,history:[]}};}
 return l.world??null
}
function validateWorld(w){
 if(w===undefined)return true;const n=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
 if(!w||w.v!==1||!n(w.day,1,1e7)||!w.market||typeof w.market!=='object'||Array.isArray(w.market)||!w.halls||typeof w.halls!=='object'||Array.isArray(w.halls)||!Array.isArray(w.firms)||w.firms.length!==3||!w.season)return false;
 if(!Object.entries(w.market).every(([k,v])=>WORLD_MARKETS.some(m=>m.id===k)&&v&&n(v.rate,60,160)&&n(v.orders,0,1e7)))return false;
 if(!Object.entries(w.halls).every(([k,v])=>Object.hasOwn(REGIONS,k)&&v&&n(v.level,0,3)&&n(v.due,0,1e7)&&(v.level<3||v.due===0)))return false;
 if(!w.firms.every(r=>r&&n(r.cash,-1000000,100000000)&&n(r.staff,1,12)&&n(r.presses,1,5)&&n(r.price,82,118)&&n(r.share,5,45)&&typeof r.owned==='boolean'&&n(r.review,0,1e7)&&n(r.revenue,0,1e12)&&n(r.costs,0,1e12)))return false;
 const s=w.season;return n(s.start,1,1e7)&&n(s.paid,0,1e7)&&n(s.clean,0,s.paid)&&n(s.completed,0,1e6)&&n(s.prestige,0,5)&&Array.isArray(s.history)&&s.history.length<=8&&s.history.every(r=>r&&n(r.day,1,1e7)&&n(r.paid,0,1e7)&&n(r.clean,0,r.paid)&&typeof r.pass==='boolean')
}
function worldFx(g,id){const m=WORLD_MARKETS.find(x=>x.id===id);if(!m)return 100;return worldState(g)?.market[id]?.rate??m.rate}
function worldForeignOffers(g,site){
 const w=worldState(g);if(!w)return [];
 const day=sameDay(g.t),week=Math.floor((day-1)/7),base=ORDER_SPECS.find(x=>x.id==='cafe');
 return WORLD_MARKETS.filter(m=>w.market[m.id]).map(m=>{
  const id='world-export-'+site.id+'-'+m.id+'-'+week,fx=worldFx(g,m.id),foreign=650+worldRoll(g.worldSeed??13,m.id,week)%351;
  return {...base,id,client:m.de+' · International Print',title:'Export · '+m.currency+' '+foreign,copies:1800+worldRoll(g.worldSeed??13,week,m.id,'copies')%8*100,budget:Math.round(foreign*fx/100),hours:30,pay:8,file:null,starter:false,publicOffer:true,expiresAt:(week+1)*7*24*HOUR,serviceContract:'reliable',foreignMarket:m.id,foreignRate:fx,foreignAmount:foreign}
 });
}
function worldSettle(g,site,job){
 const spec=BY_ORDER[job.spec],w=worldState(g);if(!w||!spec?.foreignMarket||job.fxResult||!WORLD_MARKETS.some(m=>m.id===spec.foreignMarket)||!Number.isFinite(spec.foreignRate)||spec.foreignRate<=0)return;
 const rate=worldFx(g,spec.foreignMarket),ratio=Math.max(.85,Math.min(1.15,rate/spec.foreignRate)),old=job.price;
 job.price=moneyRound(old*ratio);job.fxResult={rate,amount:moneyRound(job.price-old)};
 if(w.market[spec.foreignMarket])w.market[spec.foreignMarket].orders++;
}
function worldProperty(site){return Math.max(0,Math.min(3,Math.floor(Number(site.livingHall)||0)))}
function worldActions(g,site){
 const w=worldState(g);if(!g.living?.enabled)return [];
 const day=sameDay(g.t),h=w?.halls[site.id]??{level:worldProperty(site),due:0},s=w?.season??{completed:0,prestige:0};
 const out=WORLD_MARKETS.map(m=>({key:'export-'+m.id,de:'Vertrieb eröffnen: '+m.de,en:'Open sales office: '+m.en,cost:m.cost,enabled:!w?.market[m.id]&&site.shop.completed>=3}));
 out.push({key:'hall',de:'Hallenanbau (3 Tage)',en:'Hall extension (3 days)',cost:1800*(h.level+1),enabled:h.level<3&&!h.due});
 for(let i=0;i<3;i++){const r=w?.firms[i];out.push({key:'review-'+i,de:'Due Diligence: '+WORLD_RIVALS[i].name,en:'Due diligence: '+WORLD_RIVALS[i].name,cost:200,enabled:Boolean(r&&!r.owned&&(!r.review||day-r.review>7)&&site.shop.completed>=5)});out.push({key:'takeover-'+i,de:'Tochtergesellschaft übernehmen: '+WORLD_RIVALS[i].name,en:'Acquire subsidiary: '+WORLD_RIVALS[i].name,cost:r?Math.max(2500,Math.round(Math.max(0,r.cash)*.5+r.presses*800+r.staff*250)):0,enabled:Boolean(r&&!r.owned&&r.review&&day-r.review<=7&&site.shop.completed>=5)});}
 out.push({key:'season-prestige',de:'Saison-Meisterschaft beanspruchen',en:'Claim season mastery',cost:1500*(s.prestige+1),enabled:s.prestige<5&&s.completed>s.prestige});
 return out.map(a=>({...a,enabled:Boolean(a.enabled&&g.cash>=a.cost)}))
}
function worldAction(g,site,key){
 const a=worldActions(g,site).find(x=>x.key===key&&x.enabled);if(!a)return false;
 const w=worldState(g,true),day=sameDay(g.t);
 book(g,['hall','season-prestige'].includes(key)||key.startsWith('export-')||key.startsWith('takeover-')?'capex':'overhead',-a.cost,site);
 if(key.startsWith('export-')){const id=key.slice(7);w.market[id]={rate:WORLD_MARKETS.find(m=>m.id===id).rate,orders:0}}
 else if(key==='hall'){w.halls[site.id]??={level:worldProperty(site),due:0};w.halls[site.id].due=day+3}
 else if(key.startsWith('review-'))w.firms[Number(key.slice(7))].review=day;
 else if(key.startsWith('takeover-')){const r=w.firms[Number(key.slice(9))];r.owned=true;r.review=0;}
 else if(key==='season-prestige')w.season.prestige++;
 return true
}
function worldDay(g){
 const w=worldState(g,true),day=sameDay(g.t);if(!w||w.day>=day)return;w.day=day;
 for(const [id,m] of Object.entries(w.market)){const base=WORLD_MARKETS.find(x=>x.id===id).rate;m.rate=Math.max(60,Math.min(160,base+worldRoll(g.worldSeed??13,id,day,'fx')%17-8))}
 for(const site of g.sites){const h=w.halls[site.id];if(h?.due&&day>=h.due){h.level++;h.due=0;site.livingHall=h.level;report(g,site,'Hallenanbau fertig. Der Bauleiter hat sogar die Tür eingeplant. / Extension complete; the door was included.');}}
 if(day%7===0){
  for(const [i,r] of w.firms.entries()){
   const roll=worldRoll(g.worldSeed??13,'firm',i,day),orders=Math.min(r.presses*4+r.staff,Math.max(1,Math.floor(r.share*(118-r.price)/65)+(roll%4)));
   const revenue=Math.round(orders*85*r.price/100),costs=orders*36+r.staff*95+r.presses*120;
   r.cash=Math.max(-1000000,Math.min(100000000,r.cash+revenue-costs));r.revenue=Math.min(1e12,r.revenue+revenue);r.costs=Math.min(1e12,r.costs+costs);
   if(r.owned){book(g,'contract',revenue);book(g,'overhead',-costs);}
   else{r.price=Math.max(82,Math.min(118,r.price+(r.cash<1500?-3:roll%7-3)));r.share=Math.max(5,Math.min(45,r.share+(r.price<95?2:r.price>108?-2:roll%3-1)));if(r.cash>9000&&r.presses<5&&roll%3===0){r.cash-=2200;r.presses++;}if(r.cash>6500&&r.staff<12&&roll%5===0){r.cash-=400;r.staff++;}if(r.cash<0&&r.staff>1)r.staff--;}
  }
 }
 const season=w.season;if(day-season.start>=28){const pass=season.paid>=12+season.completed*3&&season.clean>=Math.ceil(season.paid*.7);season.history.unshift({day,paid:season.paid,clean:season.clean,pass});season.history=season.history.slice(0,8);if(pass)season.completed++;season.start=day;season.paid=0;season.clean=0;}
}
function worldMarketFactor(g,product){const w=worldState(g);if(!w)return 1;const rivals=w.firms.filter((r,i)=>!r.owned&&WORLD_RIVALS[i].focus===product);return rivals.length?Math.max(.85,Math.min(1.08,1-rivals.reduce((n,r)=>n+(r.share-25)*.004+(100-r.price)*.002,0))):1}
function worldPrestige(g){return 1+.01*(worldState(g)?.season.prestige??0)}
function livingNew(g){return {v:1,enabled:true,day:sameDay(g.t),sites:{},news:[],medals:0,lastMedalWeek:0,weekPaid:0,weekClean:0,weekRevenue:0,weekGoal:0}}
function livingSite(g,site,create=false){
 const l=g.living;if(!l?.enabled)return null;
 if(!l.sites[site.id]&&create)l.sites[site.id]={pv:0,security:0,research:0,cert:0,contract:0,contractUntil:0,staffDay:0,usedWeek:0,rivalShare:50,rivalCapital:10000,integrated:0,incidentUntil:0,energy:100};
 return l.sites[site.id]??null;
}
function livingValidate(l){
 if(l===undefined)return true;
 if(!validateWorld(l?.world))return false;
 const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 if(!l||l.v!==1||l.enabled!==true||!integer(l.day,1,1e7)||!l.sites||Array.isArray(l.sites)||Object.keys(l.sites).some(k=>!Object.hasOwn(REGIONS,k))||!Array.isArray(l.news)||l.news.length>12||!l.news.every(x=>integer(x.day,1,1e7)&&integer(x.index,0,LIVING_NEWS.length-1)))return false;
 for(const [k,max] of Object.entries({medals:1e6,lastMedalWeek:1e7,weekPaid:1e7,weekClean:1e7,weekRevenue:1e12,weekGoal:100}))if(!integer(l[k],0,max))return false;
 return Object.values(l.sites).every(s=>s&&Object.entries({pv:3,security:3,research:3,cert:3,contract:3,contractUntil:1e7,staffDay:1e7,usedWeek:1e7,rivalShare:85,rivalCapital:100000,integrated:1,incidentUntil:1e7,energy:145}).every(([k,max])=>integer(s[k],0,max))&&s.rivalShare>=15&&s.energy>=75)
}
function livingEnergy(g,site){const s=livingSite(g,site);return s?Math.max(.55,s.energy/100*(1-s.pv*.10)):1}
function livingRisk(g,site){const s=livingSite(g,site);return s&&s.incidentUntil>sameDay(g.t)?.90:1}
function livingMarket(g,site){const s=livingSite(g,site);return s?Math.max(.80,Math.min(1.12,1+(50-s.rivalShare)*.004+s.integrated*.04)):1}
function livingPrice(g,site){const s=livingSite(g,site);return s?Math.max(.90,Math.min(1.08,1+(50-s.rivalShare)*.002)):1}
function livingStaff(g,person){return person.livingSickUntil>g.t?0:1}
function livingRetention(g,site,person,accept){
 if(!g.living?.enabled||!person||!site.people.includes(person)||!person.livingOffer||person.livingOffer<sameDay(g.t))return false;
 if(accept){person.livingRaise=Math.min(3,(person.livingRaise??0)+.5);remember(g,person,'Lohnzuschlag vereinbart / Raise agreed');feel(g,person,'proud',2*HOUR)}else{person.livingNotice=sameDay(g.t)+3;remember(g,person,'Gegenangebot abgelehnt / Counteroffer declined');feel(g,person,'worried',2*HOUR)}
 delete person.livingOffer;return true
}
function livingPaid(g,site,job){
 if(!g.living?.enabled)return;const l=g.living;l.weekPaid++;l.weekRevenue=Math.min(1e12,l.weekRevenue+Math.round(job.price));if(job.delivered<=job.due&&job.quality?.pass&&!job.failed)l.weekClean++;
 const w=worldState(g,true);w.season.paid++;if(job.delivered<=job.due&&job.quality?.pass&&!job.failed)w.season.clean++;
 const s=livingSite(g,site,true);s.rivalShare=Math.max(15,s.rivalShare-(job.delivered<=job.due?1:0));
}
function livingDay(g){
 const l=g.living;if(!l?.enabled)return;const day=sameDay(g.t);if(day<=l.day)return;
 l.day=day;worldDay(g);const week=Math.floor((day-1)/7)+1;
 if((day-1)%7===0){if(l.weekGoal&&l.weekPaid>=l.weekGoal&&l.weekClean>=Math.ceil(l.weekPaid*.7)&&l.lastMedalWeek!==week-1){l.medals++;l.lastMedalWeek=week-1;book(g,'contract',Math.min(600,150*l.weekGoal));}
 l.weekPaid=0;l.weekClean=0;l.weekRevenue=0;l.weekGoal=Math.min(12,2+Math.floor(week/3));}
 for(const site of g.sites){
  const s=livingSite(g,site,true),roll=worldRoll(g.worldSeed??13,site.id,day,'living');
  s.energy=75+roll%71;
  if(day%7===0){s.rivalShare=Math.max(15,Math.min(85,s.rivalShare+((roll>>>8)%13)-5));s.rivalCapital=Math.max(0,Math.min(100000,s.rivalCapital+Math.round((s.rivalShare-45)*110)));if(s.rivalCapital<2000)s.rivalShare=Math.max(15,s.rivalShare-8);}
  if(day>=8&&roll%17===0&&s.security<3&&s.incidentUntil<=day){s.incidentUntil=day+1;book(g,'overhead',-Math.round(250*(1-s.security*.25)),site);report(g,site,'IT-Störung: Das Passwort stand auf dem Monitor. / IT incident: the password was on the monitor.');}
  const idle=site.people.filter(p=>!site.shop.jobs.some(j=>j.task?.worker===p.id)&&!site.presses.some(m=>m.technician===p.id)&&!p.training);
  for(const p of idle){if(p.livingOffer&&p.livingOffer<day){delete p.livingOffer;p.livingNotice=day+3}if(p.livingNotice&&p.livingNotice<=day){site.people=site.people.filter(x=>x!==p);report(g,site,p.name+' · Wechsel zum Wettbewerber / Joined a rival');s.rivalShare=Math.min(85,s.rivalShare+2);}}
  const eligible=idle.filter(p=>site.people.includes(p)&&!p.livingOffer&&!p.livingNotice&&(p.livingRaise??0)<3);
  if(day>=15&&eligible.length&&roll%23===0){const p=eligible[(roll>>>10)%eligible.length];p.livingOffer=day+2;remember(g,p,'Abwerbeangebot: mehr Geld, weniger Meetings. / Rival offer: more money, fewer meetings.');}
  const remaining=idle.filter(p=>site.people.includes(p));
  if(day>=8&&remaining.length&&roll%13===0){const p=remaining[(roll>>>12)%remaining.length];p.livingSickUntil=g.t+8*HOUR;remember(g,p,'Krankmeldung / Sick leave');}
 }
 if(day%3===0){l.news.unshift({day,index:worldRoll(g.worldSeed??13,'living-news',day)%LIVING_NEWS.length});l.news=l.news.slice(0,12);}
}
function livingTender(g,site){
 const s=livingSite(g,site);if(!s||!s.contract||s.contractUntil<sameDay(g.t))return null;
 const week=Math.floor((sameDay(g.t)-1)/7),base=ORDER_SPECS.find(x=>x.id==='cafe');
 const id='living-tender-'+site.id+'-'+week;
 if(g.sites.some(b=>b.shop.jobs.some(j=>j.spec===id)))return null;
 const copies=1000*s.contract;
 return {...base,id,client:'Karton & Kaviar / Key Account',title:'Rahmenvertrag · '+copies+' / Framework order',copies,budget:Math.round(base.budget*(1.4+s.contract*.65)),hours:14+s.contract*2,pay:4,file:null,starter:false,publicOffer:true,expiresAt:(week+1)*7*24*HOUR,serviceContract:'reliable'};
}
function livingActions(g,site){
 const s=livingSite(g,site);if(!g.living?.enabled)return [{key:'enable',de:'Living Industry aktivieren',en:'Activate Living Industry',cost:0,enabled:true}];
 const a=s??{pv:0,security:0,research:0,cert:0,contract:0,contractUntil:0,staffDay:0,usedWeek:0,rivalCapital:10000,integrated:0};
 const day=sameDay(g.t),week=Math.floor((day-1)/7)+1;
 const list=[
 ['pv','Photovoltaik / Energiestufe','Solar / energy tier',1800*(a.pv+1),a.pv<3],
 ['security','IT-Sicherheit & Backups','IT security & backups',900*(a.security+1),a.security<3],
 ['research','Forschung: Prozessoptimierung','R&D: process optimisation',1300*(a.research+1),a.research<3],
 ['cert','Qualitätsprogramm / Zertifizierung','Quality programme / certification',1000*(a.cert+1),a.cert<3&&site.shop.completed>=3*(a.cert+1)],
 ['contract','Großkunden-Rahmenvertrag (28 Tage)','Key account contract (28 days)',350*(Math.min(3,a.contract+1)),a.contractUntil<day&&site.shop.completed>=2],
 ['staff','Mitarbeitergespräch & Obstkorb','Staff meeting & fruit basket',120,site.people.length>0&&a.staffDay!==day],
 ['used','Gebrauchtmaschine: Digitaldruck','Used press: digital printing',Math.round(PRESSES.toner.price*.72),a.usedWeek!==week],
 ['acquire','Wettbewerber-Integration (Anlagenpaket)','Rival integration (asset package)',Math.round(PRESSES.tonerPro.price*.85),!a.integrated&&a.rivalCapital<9000&&site.shop.completed>=10]
 ];return list.map(([key,de,en,cost,enabled])=>({key,de,en,cost,enabled:Boolean(enabled&&g.cash>=cost)}))
}
function livingAction(g,site,key){
 if(!livingActions(g,site).some(a=>a.key===key&&a.enabled))return false;
 if(key==='enable'){g.living=livingNew(g);worldState(g,true);g.living.weekGoal=2;for(const b of g.sites)livingSite(g,b,true);return true;}
 const s=livingSite(g,site,true),a=livingActions(g,site).find(a=>a.key===key),day=sameDay(g.t);
 book(g,['pv','security','research','used','acquire'].includes(key)?'capex':'overhead',-a.cost,site);
 if(['pv','security','research','cert'].includes(key))s[key]++;
 else if(key==='contract'){s.contract=Math.min(3,s.contract+1);s.contractUntil=day+27}
 else if(key==='staff'){s.staffDay=day;for(const p of site.people){remember(g,p,'Obstkorb ist kein Gehaltsersatz. / Fruit is not a pay rise.');if(!p.training)practice(g,p,p.role,2);feel(g,p,'proud',HOUR*2)}}
 else if(key==='used'||key==='acquire'){addPress(g,site,key==='used'?'toner':'tonerPro');const press=site.presses.at(-1);press.wear=25+worldRoll(g.worldSeed??13,site.id,day,'used')%36;press.on=false;s.usedWeek=Math.floor((day-1)/7)+1;if(key==='acquire'){s.integrated=1;s.rivalCapital=0;s.rivalShare=15}}
 return true
}
function competition(g,site,p) {
  const rival=RIVALS[site.id];
  const index=Object.keys(RIVALS).indexOf(site.id);
  const state=livingSite(g,site);
  const sale=(currentHour(g)+index*3)%11>=8||Boolean(state&&state.rivalCapital<6000&&state.rivalShare>20);
  const listed=(rival[2]-(sale?.11:0))*(p===rival[1]?.94:1.04)*livingPrice(g,site)*worldMarketFactor(g,p);
  const push=site.shop?.campaign&&site.shop.campaign.until>g.t?CAMPAIGNS[site.shop.campaign.kind][3]:0;
  return {name:rival[0],specialty:rival[1],sale,listed,push,impact:p===rival[1]?Math.min(1,(sale?.81:.94)/(typeof Career!=='undefined'?Career.rivalFactor():1))*livingMarket(g,site)*worldMarketFactor(g,p):Math.min(1.12,livingMarket(g,site)*worldMarketFactor(g,p))};
}
function startCampaign(g,site,kind) {
  const item=CAMPAIGNS[kind];
  if(!item||site.shop.campaign?.until>g.t||spendingRoom(g)<item[1])return false;
  book(g,'marketing',-item[1],site);
  site.shop.campaign={kind,until:g.t+item[2]*HOUR};
  report(g,site,item[0]+' läuft bis '+item[2]+' Spielstunden.');
  return true;
}

function ensureShop(g) {
  g.shop ??= {next:1, selected:{}, onboarding:true};
  g.shop.templates ??= {};
  for(const [key,spec] of Object.entries(g.shop.templates))BY_ORDER[key]=spec;
  for(const site of g.sites) {
    site.shop ??= { jobs:[], stock:{}, completed:0, reputation:100, workAuto:false };
    site.defaultShift ??= 'early';
    site.lease ??= 0;
    site.shop.heat ??= 0;
    site.shop.autoRepair ??= true;
    for(const person of site.people) {
      if(person.skills.length<7) person.skills=[...person.skills.slice(0,5),Math.max(1,person.skills[0]-1),Math.max(1,person.skills[2]-1)];
      if(person.skills.length<8)person.skills.push(Math.max(1,person.skills[1]-1));
    }
    for(const person of site.people)if(person.skills.length<9)person.skills.push(Math.max(1,person.base));
    for(const job of site.shop.jobs)if(job.task?.key==='correct'&&customerCorrection(job)) {
      job.task.worker=null;
      job.task.automatic=null;
      job.task.founder=false;
      job.task.founderCover=false;
    }
    for(const press of site.presses) {
      press.wear ??= 0;
      press.offline ??= 0;
      press.fault ??= '';
      press.reserved ??= null;
    }
    if(typeof initLayout==='function')initLayout(site);
  }
}

function activeOrder(g,site) {
  return site.shop.jobs.find(job=>job.id===g.shop.selected[site.id])??
    site.shop.jobs.find(job=>!['paid','cancelled'].includes(job.phase))??site.shop.jobs.at(-1)??null;
}
const IDLE_ROUTES={
  balanced:'Kapazität und Liefertermin',
  own:'Auf eigene Presse warten',
  partner:'Partnerwerk bevorzugen'
};
function queueRepeatOrder(g,site,job) {
  const spec=ORDER_SPECS.find(item=>item.id===job.spec)??(BY_ORDER[job.spec]?.publicOffer?BY_ORDER[job.spec]:null);
  if(!spec||job.delivered>job.due||!job.quality?.pass||job.failed)return;
  site.shop.repeatOrders??={};
  const relationship=spec.publicOffer?spec.client:spec.id;
  if(site.shop.repeatOrders[relationship])return;
  const id='repeat-'+site.id+'-'+spec.id;
  const copies=Math.ceil(spec.copies*1.3/10)*10;
  const followUp={...spec,id,title:'Folgeauftrag · '+spec.title,copies,budget:Math.round(spec.budget*1.23),hours:spec.hours+1,file:null,
    briefing:'Der Kunde bestellt nach guter Lieferung erneut. Auflage und Liefertermin wurden angepasst.',repeat:true,publicOffer:false};
  delete followUp.serviceContract;delete followUp.foreignMarket;delete followUp.foreignRate;delete followUp.foreignAmount;
  g.shop.templates[id]=followUp;
  BY_ORDER[id]=followUp;
  site.shop.repeatOrders[relationship]={id,ready:g.t+(job.fastFollowup?.5:2)*HOUR,taken:false};
  report(g,site,spec.client+' hat einen Folgeauftrag angekündigt.');
}
const MARKET_PULSES=[
  {name:'Veranstaltungswoche',text:'Kultur und Gastronomie fragen mehr Flyer und Plakate an.',demand:{flyer:1.36,poster:1.44},materials:1,boost:['flyer','poster']},
  {name:'Engpass beim Papierhandel',text:'Neue Materialkäufe kosten 12 % mehr. Vorräte werden wertvoller.',demand:{},materials:1.12,boost:[]},
  {name:'Aktion im Einzelhandel',text:'Etiketten, Sticker und Verpackungen sind gefragt.',demand:{label:1.45,sticker:1.38,carton:1.26},materials:1,boost:['label','sticker','carton']},
  {name:'Günstige Anlieferung',text:'Materialien kosten 10 % weniger. Die Nachfrage bleibt stabil.',demand:{},materials:.90,boost:[]},
  {name:'Ruhiger Werbemarkt',text:'Weniger Kleindrucksachen. Größere Aufträge sind weiterhin verfügbar.',demand:{flyer:.70,brochure:.86},materials:1,boost:['carton','label']},
  {name:'Neue Kampagnen im Viertel',text:'Broschüren und Werbebeilagen kommen häufiger auf die Auftragsbörse.',demand:{brochure:1.45,flyer:1.14},materials:1,boost:['brochure','flyer']},
  {name:'Messewoche',text:'Messen fragen mehr Folder, Flyer und großformatige Plakate an.',demand:{brochure:1.28,flyer:1.16,poster:1.42},materials:1,boost:['brochure','flyer','poster']},
  {name:'Konjunkturdelle',text:'Weniger spontane Werbeaufträge. Etiketten- und Verpackungsabrufe bleiben stabil.',demand:{flyer:.82,brochure:.88,poster:.84,label:.96,carton:.96},materials:.97,boost:['label','carton']}
];
const QUIET_MARKET={name:'Stabile Nachfrage',text:'Preise und Nachfrage liegen im üblichen Bereich.',demand:{},materials:1,boost:[]};
const PRINT_CUSTOMERS={
  cafe:['Café','Bäckerei','Rösterei','Eiscafé','Bistro'],
  atelier:['Atelier','Galerie','Designbüro','Kunstverein','Fotostudio'],
  letter:['Buchhandlung','Lesekreis','Literaturhaus','Bibliothek','Buchcafé'],
  poster:['Programmkino','Kulturhaus','Musikclub','Theater','Filmverein'],
  offset:['Kulturamt','Stadtmarketing','Agentur','Messebüro','Veranstaltungsbüro'],
  label:['Mosterei','Feinkost','Manufaktur','Imkerei','Brauerei'],
  carton:['Labor','Kosmetikatelier','Seifenmanufaktur','Probierwerk','Werkstofflabor'],
  reprint:['Markthalle','Kaufhaus','Ladenkollektiv','Wochenmarkt','Stadtteilbüro']
};
const CUSTOMER_NAMES=['Goldblatt','Am Alten Kai','Korn & Küste','Morgenstern','Finkennest','Lichtbogen','Kupferhain','Wellenwerk','Nordwind','Wilde Mohnblüte','Silberweg','Eckstein','Birkenhof','Kranich','Hafenlicht','Klee & Kante','Kiesel','Westfenster','Schwalbe','Rosenmond','Mittagsrot','Kleine Brücke','Blauer Hof','Grau & Grün','Heidewerk','Parkbogen','Lindenwinkel','Sonnenufer','Atlas','Kranhaus','Ankerpunkt','Efeu'];
const ORDER_TITLE_VARIANTS={
  cafe:['Flyer zur Eröffnung','Flyer für die Wochenaktion','Handzettel fürs Straßenfest','Flyer zur neuen Speisekarte'],
  atelier:['Ausstellungsfolder','Folder zur Vernissage','Programmfolder','Einbruchfalz für den Tag der offenen Tür'],
  letter:['Einladungen zur Lesung','Einladungen zum Literaturabend','Einladungen für Stammkunden','Karten für die Herbstlesung'],
  poster:['Stadtplakate','Plakate für die Veranstaltungsreihe','Aushänge fürs Monatsprogramm','Plakate für die Premiere'],
  offset:['Programmflyer in Auflage','Werbebeilage für die Infopost','Programmbeilage für die Messe','Stadtteilprogramm'],
  label:['Etiketten auf Rolle','Rollenetiketten für die Saisonware','Produktetiketten für eine neue Serie','Haftetiketten für das Sortiment'],
  carton:['Faltschachteln für Proben','Faltschachteln für ein Probierpaket','Schachteln für Kleinserien','Verpackungen für Musterware'],
  reprint:['Eilige Aktionsflyer','Nachdruck für das Wochenende','Handzettel für die Sonderaktion','Nachauflage für den Marktstand']
};
function marketPulse(g,site) {
  if(g.worldSeed===undefined)return QUIET_MARKET;
  const day=sameDay(g.t)-1;
  const cycle=Math.floor(day/MARKET_PULSES.length);
  const rank=(id,week)=>worldRoll(g.worldSeed,site.id,'markt',week,id);
  const draw=week=>MARKET_PULSES.map((_,id)=>id).sort((a,b)=>rank(a,week)-rank(b,week)||a-b);
  const sequence=draw(cycle);
  if(cycle&&sequence[0]===draw(cycle-1).at(-1))[sequence[0],sequence[1]]=[sequence[1],sequence[0]];
  return MARKET_PULSES[sequence[day%MARKET_PULSES.length]];
}
const SERVICE_CONTRACTS={express:{bonus:.12,penalty:.12,hours:.80},quality:{bonus:.10,penalty:.10,hours:1.10},reliable:{bonus:.07,penalty:.07,hours:1}};
function contractTerms(spec){return SERVICE_CONTRACTS[spec?.serviceContract]||null;}
function settleServiceContract(g,site,job,late){
 const spec=BY_ORDER[job.spec],terms=contractTerms(spec);if(!terms||job.serviceResult)return;
 const success=!late&&(spec.serviceContract==='quality'?job.quality?.pass&&!job.failed:spec.serviceContract==='reliable'?!job.failed:true);
 const amount=moneyRound(job.price*(success?terms.bonus+(typeof Career!=='undefined'?Career.advancedBonus('service'):0):-terms.penalty));
 job.price=Math.max(0,moneyRound(job.price+amount));job.serviceResult={success:Boolean(success),amount};
 site.shop.reputation=Math.max(65,Math.min(120,site.shop.reputation+(success?1:-2)));
 orderEvent(g,site,job,success?'Servicevertrag erfüllt · Bonus '+amount+' €':'Servicevertrag verfehlt · Abzug '+(-amount)+' €');
}
const DISPATCH_POLICIES=['deadline','value','short'];
function activeDispatch(job){return !['paid','invoice','cancelled'].includes(job.phase)}
function dispatchPolicy(site){return DISPATCH_POLICIES.includes(site.shop.dispatchPolicy)?site.shop.dispatchPolicy:'deadline'}
function setDispatchPolicy(site,policy){if(!DISPATCH_POLICIES.includes(policy))return false;site.shop.dispatchPolicy=policy;return true}
function setJobPriority(site,job,on){
 if(!job||!site.shop.jobs.includes(job)||!activeDispatch(job))return false;
 if(on&&site.shop.jobs.filter(j=>activeDispatch(j)&&j.priority===true&&j!==job).length>=2)return false;
 job.priority=!!on;return true
}
function dispatchOrder(g,site,jobs){
 const policy=dispatchPolicy(site);
 const key=job=>{
  const protectedJob=job.due-g.t<=2*HOUR||g.t-job.day>=4*HOUR;
  const size=Math.max(1,BY_ORDER[job.spec]?.copies||500);
  return [protectedJob?0:1,protectedJob?job.due:job.priority===true?0:1,protectedJob?0:policy==='value'?-job.price:policy==='short'?size:job.due,job.due,job.id]
 };
 return [...jobs].map(job=>({job,k:key(job)})).sort((a,b)=>{for(let i=0;i<a.k.length;i++){const n=a.k[i]-b.k[i];if(n)return n}return 0}).map(x=>x.job)
}
function dispatchOverview(g,site){
 const active=site.shop.jobs.filter(activeDispatch);
 const rows=dispatchOrder(g,site,active).map(job=>({id:job.id,phase:job.phase,priority:job.priority===true,due:job.due,late:job.due<g.t,urgent:job.due-g.t<=2*HOUR,blocked:Boolean(job.productionIssue||job.phase==='remedy'||orderTaskBlock(g,site,job)||handoffWait(g,site,job)),title:BY_ORDER[job.spec]?.title||String(job.id)}));
 return {policy:dispatchPolicy(site),rows,active:active.length,urgent:rows.filter(r=>r.urgent).length,blocked:rows.filter(r=>r.blocked).length,priority:rows.filter(r=>r.priority).length,receivables:site.shop.jobs.filter(j=>j.phase==='invoice').reduce((n,j)=>n+j.price,0)}
}
function rollingOffers(g,site) {
  const window=Math.floor(g.t/(6*HOUR));
  const pulse=marketPulse(g,site);
  const seed=g.worldSeed;
  const rank=spec=>(pulse.boost.includes(spec.p)?0:1)+(worldRoll(seed,site.id,window,spec.id,'position')/0x100000000);
  const basic=ORDER_SPECS.find(base=>base.id==='cafe');
  const pool=[basic,...ORDER_SPECS.filter(spec=>spec!==basic).sort((a,b)=>rank(a)-rank(b))];
  return pool.slice(0,5).map((base,index)=>{
    const roll=key=>worldRoll(seed,site.id,window,base.id,key);
    const groups=PRINT_CUSTOMERS[base.id];
    const surname=CUSTOMER_NAMES[roll('kunde')%CUSTOMER_NAMES.length];
    const client=groups[roll('betrieb')%groups.length]+' '+surname;
    const copies=base.id==='cafe'?350+roll('auflage')%8*50:Math.round(base.copies*(.87+roll('auflage')%26/100)/10)*10;
    const budget=Math.round(base.budget*(.87+.13*copies/base.copies+roll('budget')%14/100));
    const hours=Math.max(base.id==='cafe'?6:5,base.hours+(roll('frist')%4)-1);
    const pay=base.pay?Math.max(2,base.pay+(roll('zahlung')%3)-1):0;
    const title=ORDER_TITLE_VARIANTS[base.id][roll('titel')%4];
    const fileRoll=roll('datei')%5;
    const file=fileRoll<=1?null:fileRoll===2&&!['label','carton'].includes(base.id)?'bleed':base.file;
    const briefing=base.briefing.replace(String(base.copies)+' ',copies+' ').replace(String(base.copies).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+' ',new Intl.NumberFormat('de-DE').format(copies)+' ');
    const serviceContract=sameDay(g.t)>=3&&index===3?['express','quality','reliable'][Math.floor(window/2)%3]:undefined;
    const terms=SERVICE_CONTRACTS[serviceContract];
    return {...base,id:'lead-'+seed+'-'+site.id+'-'+window+'-'+base.id,client,copies,budget,hours:terms?Math.max(5,Math.round(hours*terms.hours)):hours,pay,title,briefing,file,publicOffer:true,expiresAt:(window+1)*6*HOUR,starter:base.id==='cafe',...(terms?{serviceContract}:{})};
  });
}
function orderAvailable(g,site) {
  const repeat=Object.values(site.shop.repeatOrders??{}).filter(entry=>!entry.taken&&entry.ready<=g.t).map(entry=>BY_ORDER[entry.id]).filter(Boolean);
  const open=g.worldSeed===undefined?ORDER_SPECS:rollingOffers(g,site);
  const claimed=new Set(g.sites.flatMap(branch=>(branch.shop?.jobs??[]).map(job=>job.spec)));
  const tender=livingTender(g,site);
  return [...repeat,...(tender?[tender]:[]),...worldForeignOffers(g,site),...open].filter(spec=>typeof Career==='undefined'||!Career.disasterCustomerBlocked(site,spec.client)).filter(spec=>spec.publicOffer?!claimed.has(spec.id):
    !site.shop.jobs.some(job=>job.spec===spec.id&&!['paid','cancelled'].includes(job.phase)));
}
function partnerPrice(g,site,spec) {
  const modern=spec.pricingVersion===2||(spec.publicOffer&&!Object.hasOwn(g.shop.templates??{},spec.id));
  const share=modern?.60+Math.min(.16,spec.budget/8000):.49;
  return moneyRound((22+spec.budget*share)*REGIONS[site.id].quote*(site.shop.reputation>=105?.95:1)*(typeof Career!=='undefined'?Career.advancedFactor('partner'):1));
}
const partnerDeposit=price=>moneyRound(price*.65);
const dispatchFee=spec=>spec.pay?9:5;
function partnerOrderBudget(g,site,spec) {
  const production=partnerPrice(g,site,spec);
  const charges=prepressBudget(spec).cost+3+dispatchFee(spec);
  return {required:moneyRound(partnerDeposit(production)+charges),total:moneyRound(production+charges)};
}
function settlePartner(g,site,job) {
  if(!job.partnerBalance)return;
  book(g,'postpress',-job.partnerBalance,site);
  job.partnerBalance=0;
}
function effectiveOfferPrice(g,site,spec,percent=100){const sales=typeof Career==='undefined'?1:Career.salesFactor();const modern=spec.pricingVersion===2||(spec.publicOffer&&!Object.hasOwn(g.shop.templates??{},spec.id));return Math.round(offerPrice(spec,percent)*(modern?Math.min(1.20,sales):sales)*(typeof Career==='undefined'?1:Career.disasterFactor('sales',site)));}
function offerPrice(spec,percent=100) {
  const priceLevel=1.24+Math.min(.09,spec.budget/12000);
  return Math.round(spec.budget*percent*priceLevel/100);
}
function newOrder(g,site,id,percent=100,custom=null) {
  let spec=custom??orderAvailable(g,site).find(option=>option.id===id);
  if(!spec||(typeof Career!=='undefined'&&Career.disasterCustomerBlocked(site,spec.client))) return null;
  if(spec.publicOffer&&!Object.hasOwn(g.shop.templates??{},spec.id))spec={...spec,pricingVersion:2};
  const market=competition(g,site,spec.p);
  const ceiling=spec.budget*(spec.id==='cafe'||spec.starter?1:1.035+Math.min(.09,(site.shop.reputation-90)*.003)+(market.sale&&spec.p===market.specialty?-.045:0)+market.push*.19+(typeof Career!=='undefined'?Career.quoteHeadroom():0))*livingPrice(g,site);
  if(![90,95,100,105,110].includes(percent)||!Number.isFinite(ceiling)||Math.round(spec.budget*percent/100)>ceiling) return null;
  const price=effectiveOfferPrice(g,site,spec,percent);
  if(custom||spec.publicOffer){g.shop.templates[id]=spec;BY_ORDER[id]=spec;}
  const job={ id:g.shop.next++, spec:id, price, day:g.t, due:g.t+HOUR*spec.hours, phase:'preflight', task:null,
    press:null, mode:'standard', costs:{}, plan:0, quality:null, scrap:0, printLoss:0, impressions:0, printed:0, failed:0, parts:0, note:'', archive:[] };
  site.shop.jobs.push(job);
  if(spec.repeat) {
    const offer=Object.values(site.shop.repeatOrders??{}).find(entry=>entry.id===id);
    if(offer)offer.taken=true;
  }
  g.shop.selected[site.id]=job.id;
  return job;
}
function quoteCustom(g,site,template,copies,title,percent,color='') {
  const base=[...ORDER_SPECS,...EXTRA_PRODUCTS].find(item=>item.id===template);
  if(!base||!Number.isInteger(copies)||copies<50||copies>12000||![90,95,100,105,110].includes(percent))return null;
  if(color&&!JOB_COLORS.includes(color))return null;
  const id='custom-'+g.shop.next;
  const budget=Math.round(base.budget*(.35+.65*(copies/base.copies)**.78)*(color.startsWith('5/')?1.18:1));
  return newOrder(g,site,id,percent,{...base,id,budget,copies,color:color||base.color,title:title.trim().slice(0,55)||base.title,
    client:'Freier Angebotsmarkt',file:null,pay:2,hours:Math.max(base.hours,8+Math.ceil(copies/1300))});
}
function transferJob(g,from,to,job) {
  if(!to||to===from||!job||job.task||!['preflight','proof','approval','plan'].includes(job.phase))return false;
  if(job.priority&&to.shop.jobs.filter(j=>activeDispatch(j)&&j.priority===true).length>=2)job.priority=false;
  from.shop.jobs=from.shop.jobs.filter(item=>item!==job);
  job.press=null;
  to.shop.jobs.push(job);
  g.shop.selected[to.id]=job.id;
  orderEvent(g,to,job,'Auftrag an '+REGIONS[to.id].name+' übergeben.');
  return true;
}
function cancelJob(g,site,job) {
  if(!job||job.task||['invoice','paid','cancelled'].includes(job.phase))return false;
  releasePress(site,job);
  settlePartner(g,site,job);
  job.materialReservation=0;job.bufferHeld=false;job.phase='cancelled';
  book(g,'penalty',-Math.ceil(job.price*.07),site);
  site.shop.reputation=Math.max(65,site.shop.reputation-4);
  orderEvent(g,site,job,'Auftrag storniert. Vertragsgebühr und Rufverlust verbucht.');
  return true;
}
function orderCost(job,key,amount,g,site,charge=true) {
  if(!amount)return;
  const actual=charge?-book(g,key,-amount,site):amount;
  job.costs[key]=moneyRound((job.costs[key]||0)+actual);
}
function getOrderPress(site,job) {
  return site.presses.find(press=>press.id===job.press);
}
function choosePress(site,job,pressId) {
  if(job.phase!=='plan'||job.task)return false;
  const spec=BY_ORDER[job.spec];
  const press=site.presses.find(item=>item.id===Number(pressId)&&pressSupports(spec,item.model));
  if(!press||(typeof pressPlaced==='function'&&!pressPlaced(site,press)))return false;
  job.press=press.id;
  return true;
}
function setupLoss(press) {
  return {toner:5,tonerPro:5,offset:68,inkjet:3,flexo:19}[press.model];
}
function imposition(spec,orientation='best') {
  const stock=STOCK[spec.stock];
  if(stock.unit==='m')return {up:spec.up,orientation:'roll',columns:0,rows:0};
  const tiles=(size,extent)=>Math.max(0,Math.floor((extent-12-6+3)/(size+3)));
  const normal=[tiles(spec.box[0],stock.width),tiles(spec.box[1],stock.height)];
  const rotated=[tiles(spec.box[1],stock.width),tiles(spec.box[0],stock.height)];
  const normalUp=normal[0]*normal[1],rotatedUp=rotated[0]*rotated[1];
  const choice=orientation==='best'?(normalUp>=rotatedUp?'normal':'rotated'):orientation;
  const [columns,rows]=choice==='normal'?normal:rotated;
  return {up:Math.max(1,columns*rows),orientation:choice,columns,rows};
}
function estimate(site,job) {
  const spec=BY_ORDER[job.spec];
  const press=getOrderPress(site,job)??site.presses.find(item=>pressSupports(spec,item.model));
  const mode=RUN_MODES[job.mode];
  const imposed=imposition(spec,job.orientation);
  const base=Math.ceil(spec.copies/imposed.up);
  const setup=press?setupLoss(press):6;
  const waste=Math.ceil(base*mode[2])+setup;
  const material=moneyRound((base+waste)*STOCK[spec.stock].price);
  const colors=jobColors(spec);
  const passes=press?pressPasses(spec,press.model):1;
  const forms=press?.model==='offset'?(colors.front+colors.back)*8:press?.model==='flexo'?colors.front*7:0;
  const proof=spec.proof==='contract'?24:4;
  const pressRate=press?{toner:18,tonerPro:25,offset:54,inkjet:21,flexo:44}[press.model]:21;
  const machine=moneyRound(pressRate*(.28+base/12_000)*(passes>1&&press?.model==='offset'?1.55:1));
  const finish=spec.route.reduce((sum,op)=>sum+(site.machines[op]?6:26)+base*.016,0);
  const labor=moneyRound(20+base*.013);
  return {base,waste,setup,forms,passes,proof,material,machine,finish,imposed,labor,all:moneyRound(material+forms+proof+machine+finish+labor+8)};
}
function remainingStock(site,stock) {
  return site.shop.stock[stock]?.qty||0;
}
function sheetCapacity(site,unit='Bogen') {
  const base=capacity(site,'raw')+site.storage.raw*2;
  return base*(unit==='m'?25:100);
}
function orderStockUsed(site,unit) {
  return Object.entries(site.shop.stock).reduce((sum,[sku,entry])=>sum+(STOCK[sku]?.unit===unit?entry.qty:0),0);
}
function orderBufferCapacity(site) { return 3+Math.floor(capacity(site,'goods')/12); }
function bufferedOrders(site,except) {
  return site.shop.jobs.filter(job=>job!==except&&(job.bufferHeld||['finish','qa','remedy','dispatch'].includes(job.phase)));
}
function orderBufferUsed(site,except) { return bufferedOrders(site,except).length; }
function foldNeedsCrease(job) {
  const spec=BY_ORDER[job.spec], stock=STOCK[spec.stock];
  if(job.creased||!stock.foldSensitive||!spec.route.includes('fold'))return false;
  const orientation=job.imposition?.orientation??imposition(spec,job.orientation).orientation;
  const firstFoldAlongX=spec.box[0]<=spec.box[1];
  const foldAlongX=orientation==='rotated'?!firstFoldAlongX:firstFoldAlongX;
  return foldAlongX!==(stock.grain==='SB');
}
function stockForOrder(site,job) {
  const sku=BY_ORDER[job.spec].stock;
  const other=site.shop.jobs.filter(order=>job!==order&&BY_ORDER[order.spec].stock===sku).reduce((sum,order)=>sum+(order.materialReservation||0),0);
  return Math.max(0,remainingStock(site,sku)-other);
}
// Scheduled procurement is separate from the existing immediate emergency purchase.
const SUPPLIER_OPTIONS={economy:{factor:.90,hours:6},standard:{factor:1,hours:3},express:{factor:1.16,hours:.5}};
function pendingSupplies(site){return site.shop.inbound??[]}
function inboundReserved(site,unit){return pendingSupplies(site).reduce((n,x)=>n+(STOCK[x.sku]?.unit===unit?x.qty:0),0)}
function supplierQuote(g,site,sku,kind){
 const stock=STOCK[sku],terms=SUPPLIER_OPTIONS[kind];if(!stock||!terms)return null;
 const qty=stock.pack,cost=moneyRound(qty*stock.price*REGIONS[site.id].quote*marketPulse(g,site).materials*terms.factor);
 const actual=moneyRound(cost*(typeof Career!=='undefined'?Career.costFactor('supplies',site):1));
 return {sku,kind,qty,cost,actual,due:g.t+terms.hours*HOUR*(typeof Career!=='undefined'?Career.advancedFactor('supplytime')*Career.disasterFactor('delivery',site):1)};
}
function orderSupplies(g,site,sku,kind){
 const q=supplierQuote(g,site,sku,kind);if(!q||pendingSupplies(site).length>=12)return false;
 const unit=STOCK[sku].unit;
 if(orderStockUsed(site,unit)+inboundReserved(site,unit)+q.qty>sheetCapacity(site,unit))return false;
 if(spendingRoom(g)+(typeof Career!=='undefined'?Career.cardAvailable():0)<q.actual)return false;
 const value=-book(g,'supplies',-q.cost,site);
 (site.shop.inbound??=[]).push({...q,value});
 return true;
}
function supplierTick(g,site){
 if(!site.shop.inbound?.length)return;
 const waiting=[];
 for(const q of site.shop.inbound){
  if(q.due>g.t){waiting.push(q);continue}
  const entry=site.shop.stock[q.sku]??{qty:0,value:0};entry.qty+=q.qty;entry.value=moneyRound(entry.value+q.value);site.shop.stock[q.sku]=entry;
  recordDock(g,site,'loading','material',STOCK[q.sku].name);
  report(g,site,STOCK[q.sku].name+' · Lieferung eingetroffen.');
 }
 site.shop.inbound=waiting;
}
function buySheetStock(g,site,job,expedite=false) {
  const spec=BY_ORDER[job.spec], stock=STOCK[spec.stock], calc=estimate(site,job);
  const inHand=stockForOrder(site,job);
  const qty=expedite?Math.max(stock.pack,Math.ceil((calc.base+calc.waste-inHand)/stock.pack)*stock.pack):stock.pack;
  const cost=moneyRound(qty*stock.price*REGIONS[site.id].quote*marketPulse(g,site).materials*(expedite?1.16:1));
  const reserved=orderStockUsed(site,stock.unit)+inboundReserved(site,stock.unit);
  const shelf=sheetCapacity(site,stock.unit);
  if(spendingRoom(g)+(typeof Career!=='undefined'?Career.cardAvailable():0)<cost*(typeof Career!=='undefined'?Career.costFactor('supplies',site):1)||reserved+qty>shelf)return false;
  const entry=site.shop.stock[spec.stock]??{qty:0,value:0};
  entry.qty+=qty;entry.value+=-book(g,'supplies',-cost,site);site.shop.stock[spec.stock]=entry;
  recordDock(g,site,'loading','material',stock.name);
  return true;
}
function useStock(g,site,job,qty) {
  const sku=BY_ORDER[job.spec].stock;
  const entry=site.shop.stock[sku];
  if(!entry||stockForOrder(site,job)<qty)return false;
  const value=qty*entry.value/entry.qty;
  entry.qty-=qty;entry.value=Math.max(0,entry.value-value);
  job.materialReservation=Math.max(0,(job.materialReservation||0)-qty);
  orderCost(job,'supplies',value,g,site,false);
  return true;
}
function schedule(g,job,key,minutes,site,fasterRole=null) {
  const worker=fasterRole&&job.staffManaged?availableWorker(g,site,fasterRole):null;
  const rate=worker?(.42+learnedSkill(worker,fasterRole)*.185)*available(g,worker):fasterRole?crewRates(g,site)[fasterRole]:0;
  const factor=1+Math.min(1.4,rate*.23);
  const run=Math.max(.7,minutes/(1+.15*((site.presses.find(p=>p.id===job.press)?.careerLevel||1)-1))*studioFactor(site,key,g.t)/(g.careerRate||1)*HOUR/60/factor);
  const trip=typeof orderTravel==='function'?orderTravel(site,job,key):{meters:0,minutes:0,next:job.where};
  job.task={key,start:g.t,end:g.t+run+trip.minutes*HOUR/60,work:run,trip,founder:Boolean(g.founderSchedule&&jobWorkRole(job,key))};
  if(fasterRole) {
    const workers=site.people.filter(member=>member.role===fasterRole&&onShift(member,g.t)&&available(g,member)>0);
    const hourly=worker?shiftWage(worker):workers.length?workers.reduce((sum,member)=>sum+shiftWage(member),0)/workers.length:24;
    job.task.imputed=moneyRound(hourly*run/HOUR);
  }
}
function orderEvent(g,site,job,text) {
  job.note=text;
  job.archive.unshift({ t:g.t, text });
  if(job.archive.length>12)job.archive.pop();
}
function productionQuote(g,site,job,press) {
  const spec=BY_ORDER[job.spec], calc=estimate(site,{...job,press:press?.id??null});
  const setup=press?{toner:6,tonerPro:7,offset:29,inkjet:12,flexo:24}[press.model]:0;
  const rate=press?{toner:440,tonerPro:720,offset:3600,inkjet:190,flexo:2400}[press.model]:1;
  const finish=spec.route.map(op=>({op,inside:installedFinish(site,op)>0}));
  const partner=partnerPrice(g,site,spec);
  return {partner,partnerAdvance:partnerDeposit(partner),partnerMinutes:Math.ceil(56+Math.min(105,spec.copies/95)),
    own:moneyRound(calc.material*marketPulse(g,site).materials*(typeof Career!=='undefined'?Career.costFactor('supplies',site):1)+calc.forms+calc.machine+5+3+(spec.pay?9:5)+finish.reduce((sum,it)=>sum+(it.inside?4+calc.base*.017:26+calc.base*.065),0)),
    ownMinutes:Math.ceil(setup+(calc.forms?17:0)+Math.max(7,Math.ceil((calc.base+calc.waste)/rate*60))*calc.passes/RUN_MODES[job.mode][1]+
      finish.reduce((sum,it)=>sum+(it.inside?6:30)+calc.base/48,0)+14+flowPreview(site,job.spec).distance*.11),
    outside:finish.filter(it=>!it.inside).map(it=>it.op),need:calc.base+calc.waste};
}
function startProduction(g,site,job,path) {
  if(job?.phase!=='plan'||job.task)return 'Der Auftrag ist noch nicht produktionsbereit.';
  if(site.shop.staffProduction&&site.people.length&&!job.manualProduction)job.staffManaged=true;
  if(path==='partner') {
    const issue=orderAction(g,site,job,'partner');
    if(!issue&&!g.playerDispatch)job.production={path,allowedOutside:[]};
    return issue;
  }
  if(path!=='own')return 'Unbekannter Produktionsweg.';
  const spec=BY_ORDER[job.spec];
  const ready=machine=>pressSupports(spec,machine.model)&&pressPlaced(site,machine)&&!pressStartBlock(g,site,machine)&&(!machine.reserved||machine.reserved===job.id);
  const press=site.presses.find(machine=>machine.id===job.press&&ready(machine))??site.presses.find(ready);
  if(!press)return 'Keine passende, einsatzbereite Maschine.';
  if(orderBufferUsed(site,job)>=orderBufferCapacity(site))return 'Das Auftragszwischenlager ist voll.';
  const quote=productionQuote(g,site,job,press);
  choosePress(site,job,press.id);
  if(stockForOrder(site,job)<quote.need) {
    if(pendingSupplies(site).some(q=>q.sku===spec.stock)&&stockForOrder(site,job)+pendingSupplies(site).filter(q=>q.sku===spec.stock).reduce((n,q)=>n+q.qty,0)>=quote.need)return 'Materiallieferung unterwegs. Expresskauf weiterhin manuell möglich.';
    const issue=orderAction(g,site,job,'stock');
    if(issue)return issue;
  }
  const issue=orderAction(g,site,job,'plan');
  if(!issue&&!g.playerDispatch)job.production={path,allowedOutside:quote.outside};
  return issue;
}
function refreshFounderRole(g,site) {
  if(!g.founderAssistance||site.shop.founderRetired)return;
  const presses=site.presses.filter(press=>pressPlaced(site,press)).length;
  const finishing=Object.keys(FINISH).reduce((sum,operation)=>sum+installedFinish(site,operation),0);
  const shifts=new Set(site.people.filter(person=>person.role!=='bench').map(person=>person.shift??'legacy'));
  const required={supervisor:1,prepress:1,print:presses,finish:finishing,quality:1,ship:1,buy:1,maintenance:presses?1:0};
  if(!presses||!shifts.size)return;
  if(![...shifts].every(shift=>Object.entries(required).every(([role,amount])=>
    site.people.filter(person=>person.role===role&&[shift,'legacy'].includes(person.shift??'legacy')).length>=amount)))return;
  site.shop.founderRetired=true;
  report(g,site,'Die Produktion ist vollständig besetzt. Der Chef übergibt die Arbeit dauerhaft an das Team.');
}
function canFounderCover(g,site,role,job) {
  if(!g.founderAssistance||site.shop.founderRetired||!site.active||!founderHours(g).here)return false;
  const roster=site.people.filter(person=>person.role===role&&onShift(person,g.t)).length;
  const inUse=site.shop.jobs.filter(item=>item!==job&&item.task?.automatic===role&&item.task.worker&&(!g.playerDispatch||item.task.dispatchedByPlayer)).length;
  const machineRole=role==='print'||role==='finish';
  if(roster&&(!machineRole||inUse<roster))return false;
  return !g.sites.some(branch=>branch.shop?.jobs.some(item=>item!==job&&item.task?.founderCover&&(!g.playerDispatch||item.task.dispatchedByPlayer)));
}
function dispatchReason(g,site,role,id,except=null,repair=null) {
  if(!site.active)return 'An diesem Standort ist die Produktion pausiert.';
  if(id===0)return canFounderCover(g,site,role,except)?'':'Der Chef kann diesen Einsatz gerade nicht übernehmen.';
  const person=site.people.find(member=>member.id===id);
  if(!person)return 'Wähle zuerst eine Figur in der Werkhalle.';
  if(!canStaffRole(site,person,role))return person.name+' ist für „'+ROLES[role][0]+'“ nicht eingeteilt.';
  const personalBlock=g.playerDispatch&&personalControlBlock(g,person);
  if(personalBlock)return person.name+' ist gerade nicht verfügbar · '+personalBlock;
  if(!onShift(person,g.t)||available(g,person)<=.45)return person.name+' ist gerade nicht verfügbar.';
  if(site.shop.jobs.some(job=>job!==except&&job.task?.worker===id&&(!g.playerDispatch||job.task.dispatchedByPlayer))||
    site.presses.some(press=>press!==repair&&press.technician===id&&(!g.playerDispatch||press.serviceByPlayer))) {
    return person.name+' ist bereits im Einsatz.';
  }
  return '';
}
function setTaskOperator(job,role,id) {
  job.task.dispatchedByPlayer=true;
  job.task.automatic=role;
  job.task.worker=id||null;
  job.task.founderCover=id===0;
  job.task.founder=false;
}
function staffedAction(g,site,job,action,operator=null) {
  const role=jobWorkRole(job,action);
  if(g.playerDispatch&&role) {
    const reason=dispatchReason(g,site,role,operator,job);
    if(reason)return reason;
    job.staffManaged=true;
    const issue=orderAction(g,site,job,action);
    if(!issue&&job.task)setTaskOperator(job,role,operator);
    return issue;
  }
  if(!role||!job.staffManaged&&!g.founderAssistance)return orderAction(g,site,job,action);
  const worker=availableWorker(g,site,role);
  const founder=!worker&&canFounderCover(g,site,role,job);
  if(!worker&&!founder)return null;
  const issue=orderAction(g,site,job,action);
  if(!issue&&job.task) {
    job.task.automatic=role;
    job.task.worker=worker?.id??null;
    job.task.founderCover=founder;
  }
  return issue;
}
function handoffWait(g,site,job) {
  if((!job.staffManaged&&!g.founderAssistance)||job.task)return '';
  let action=job.production?job.phase:job.prepPack?PREP_ACTIONS[job.phase]:null;
  if(action==='finish'&&job.production.allowedOutside.includes(BY_ORDER[job.spec].route[job.parts]))action='outsource';
  const role=jobWorkRole(job,action);
  return role&&!availableWorker(g,site,role)&&!canFounderCover(g,site,role,job)?'Wartet auf '+ROLES[role][0]:'';
}
function advanceProduction(g,site,job) {
  const route=job.production;
  if(!route||job.task||!site.active)return;
  const phase=job.phase;
  if(['invoice','paid','cancelled','remedy'].includes(phase)){delete job.production;return;}
  let action=phase;
  if(phase==='finish') {
    const op=BY_ORDER[job.spec].route[job.parts];
    if(route.allowedOutside.includes(op))action='outsource';
    else if(op==='fold'&&foldNeedsCrease(job)&&job.staffManaged)action='crease';
    else if(op==='fold'&&foldNeedsCrease(job)) {
      job.productionIssue='Falz quer zur Laufrichtung. Rillen oder extern vergeben.';
      job.resumeProduction=route;
      delete job.production;
      return;
    } else if(finishingLocks(site,op)>=installedFinish(site,op)&&installedFinish(site,op)>0)return;
  }
  if(['makeready','print'].includes(phase)) {
    if(pressStartBlock(g,site,getOrderPress(site,job)))return;
    if(phase==='print'&&orderBufferUsed(site,job)>=orderBufferCapacity(site))return;
    if(job.staffManaged&&stockForOrder(site,job)<orderMaterialNeeded(site,job)) {
      if(!buySheetStock(g,site,job,true)){job.productionIssue='Material oder Budget fehlt.';return;}
    }
  }
  const issue=staffedAction(g,site,job,action);
  if(issue===null)return;
  if(issue) {
    job.productionIssue=issue;
    job.retryCoordinationAt=g.t+HOUR/12;
    delete job.production;
    orderEvent(g,site,job,issue);
  } else delete job.productionIssue;
}
function orderMaterialNeeded(site,job) {
  const press=getOrderPress(site,job);
  if(!press)return 0;
  if(job.phase==='makeready')return setupLoss(press);
  return job.target+Math.ceil(job.target*(RUN_MODES[job.mode][2]+press.wear*.00033));
}
function orderAction(g,site,job,key) {
  if(!job||job.task||['paid','cancelled'].includes(job.phase)) return 'Für diesen Auftrag ist der Schritt gerade nicht möglich.';
  const emergency=typeof Career==='undefined'?'':Career.disasterBlocked(site,key);if(emergency)return emergency;
  const spec=BY_ORDER[job.spec], press=getOrderPress(site,job), calc=estimate(site,job);
  const moneyFor=cost=>spendingRoom(g)>=cost;
  const hasBuffer=()=>orderBufferUsed(site,job)<orderBufferCapacity(site);
  if(key==='stock') return buySheetStock(g,site,job,true)?'':'Zuwenig Liquidität oder Platz im Materiallager.';
  if(key==='preflight'&&job.phase==='preflight') {
    if(!moneyFor(4)) return 'Für die Vorstufe werden 4 € benötigt.';
    orderCost(job,'prepress',4,g,site);schedule(g,job,key,5,site,'prepress');return '';
  }
  if(key==='correct'&&job.phase==='correction') {
    const internal=!customerCorrection(job);
    if(internal&&!moneyFor(7))return 'Die Vorstufenkorrektur kostet 7 €.';
    if(internal)orderCost(job,'prepress',7,g,site);
    schedule(g,job,key,internal?10:18,site,internal?'prepress':null);return '';
  }
  if(key==='proof'&&job.phase==='proof') {
    if(!moneyFor(calc.proof))return 'Das Proofbudget reicht nicht.';
    orderCost(job,'prepress',calc.proof,g,site);schedule(g,job,key,spec.proof==='contract'?15:5,site);return '';
  }
  if(key==='approval'&&job.phase==='approval') {
    schedule(g,job,key,12,site);return '';
  }
  if(key==='partner'&&job.phase==='plan') {
    if(!hasBuffer())return 'Das Auftragszwischenlager ist voll.';
    const price=partnerPrice(g,site,spec);
    const deposit=partnerDeposit(price);
    if(!moneyFor(deposit))return 'Für die Anzahlung fehlen '+moneyRound(deposit-g.cash)+' €.';
    job.plan=moneyRound(price+count(job.costs)+3+dispatchFee(spec));
    orderCost(job,'postpress',deposit,g,site);
    job.bufferHeld=true;
    job.partnerBalance=moneyRound(price-deposit);
    orderCost(job,'postpress',job.partnerBalance,g,site,false);
    schedule(g,job,key,38+Math.min(105,spec.copies/95),site);
    return '';
  }
  if(key==='plan'&&job.phase==='plan') {
    if(!press||!pressSupports(spec,press.model))return 'Wähle eine kompatible Druckmaschine.';
    if(typeof pressPlaced==='function'&&!pressPlaced(site,press))return 'Die Maschine muss im Grundriss aufgestellt werden.';
    if(pressStartBlock(g,site,press))return 'Die gewählte Maschine steht nicht zur Verfügung.';
    if(press.reserved&&press.reserved!==job.id)return 'Die Maschine ist durch einen anderen Auftrag belegt.';
    if(stockForOrder(site,job)<calc.base+calc.waste)return 'Der Materialbestand reicht für Auflage und Zuschuss noch nicht.';
    job.plan=calc.all;
    job.target=calc.base;
    job.imposition=calc.imposed;
    job.materialReservation=calc.base+calc.waste;
    press.reserved=job.id;
    job.phase=calc.forms?'ctp':'makeready';
    orderEvent(g,site,job,'Material und Maschine disponiert. Ausschießen und RIP abgeschlossen.');
    return '';
  }
  if(key==='ctp'&&job.phase==='ctp') {
    if(!moneyFor(calc.forms))return 'Die Fertigung der Druckformen kann nicht bezahlt werden.';
    orderCost(job,'prepress',calc.forms,g,site);schedule(g,job,key,17,site);return '';
  }
  if(key==='makeready'&&job.phase==='makeready') {
    if(pressStartBlock(g,site,press))return 'Die Druckmaschine ist gerade nicht verfügbar.';
    if(!moneyFor(5)||!useStock(g,site,job,calc.setup))return 'Einrichtezuschuss oder Liquidität fehlt.';
    orderCost(job,'setup',5,g,site);job.scrap+=calc.setup;
    schedule(g,job,key,{toner:6,tonerPro:7,offset:29,inkjet:12,flexo:24}[press.model],site,'print');return '';
  }
  if(key==='print'&&job.phase==='print') {
    if(pressStartBlock(g,site,press))return 'Die Druckmaschine ist gerade nicht verfügbar.';
    if(!hasBuffer())return 'Das Auftragszwischenlager ist voll.';
    const base=job.target;
    const mode=RUN_MODES[job.mode];
    const loss=Math.ceil(base*(mode[2]+press.wear*.00033));
    const need=base+loss;
    const charge=moneyRound(calc.machine*(job.failed?.72:1));
    if(!moneyFor(charge)||!useStock(g,site,job,need))return 'Zu wenig Material oder Geld für den Auflagendruck.';
    job.bufferHeld=true;
    orderCost(job,'energy',charge,g,site);job.printLoss=loss;job.printed=0;job.good=0;job.remaining=base;
    const rate={toner:440,tonerPro:720,offset:3600,inkjet:190,flexo:2400}[press.model];
    const minutes=Math.max(7,Math.ceil(need/rate*60))*calc.passes/mode[1];
    schedule(g,job,key,minutes,site,'print');
    job.task.run={target:base,waste:loss,good:0,doneWaste:0,sides:jobColors(spec).back?2:1};
    return '';
  }
  if(key==='crease'&&job.phase==='finish'&&foldNeedsCrease(job)&&spec.route[job.parts]==='fold') {
    if(!moneyFor(14.5))return 'Die Rillarbeit kann nicht bezahlt werden.';
    orderCost(job,'postpress',14.5,g,site);schedule(g,job,key,14,site,'finish');return '';
  }
  if((key==='finish'||key==='outsource')&&job.phase==='finish') {
    const op=spec.route[job.parts];
    if(!op)return 'Keine offene Weiterverarbeitung.';
    const installed=typeof installedFinish==='function'?installedFinish(site,op):site.machines[op];
    if(key==='finish'&&!installed)return 'Das passende Aggregat fehlt oder ist nicht aufgestellt. Vergib den Arbeitsschritt extern.';
    if(key==='finish'&&finishingLocks(site,op)>=installed)return 'Die Maschine ist mit einem anderen Auftrag belegt.';
    const outside=key==='outsource';
    const rate=outside?moneyRound(26+job.target*.065):moneyRound(4+job.target*.017);
    if(!moneyFor(rate))return 'Die Weiterverarbeitung kann gerade nicht bezahlt werden.';
    orderCost(job,'postpress',rate,g,site);job.operation=op;
    if(!outside&&typeof availableFinishFixture==='function')job.finishFixture=availableFinishFixture(site,op,job.where??'raw');
    schedule(g,job,key,(outside?30:6)+job.target/48,site,outside?null:'finish');
    if(outside)recordDock(g,site,'delivery','partner',spec.title);return '';
  }
  if(key==='qa'&&job.phase==='qa') {
    if(!moneyFor(3))return 'Für die Endkontrolle werden 3 € benötigt.';
    orderCost(job,'postpress',3,g,site);schedule(g,job,key,6,site,'quality');return '';
  }
  if(key==='reprint'&&job.phase==='remedy') {
    if(!press||press.fault||press.offline>g.t||!press.on)return 'Behebe zuerst den Maschinenstillstand.';
    if(press.reserved&&press.reserved!==job.id)return 'Die Druckmaschine ist durch einen anderen Auftrag belegt.';
    if(!moneyFor(2))return 'Die Ausschussentsorgung kann nicht bezahlt werden.';
    orderCost(job,'waste',2,g,site);
    job.scrap+=job.target;
    job.parts=0;job.failed++;job.mode='careful';job.quality=null;job.phase='makeready';press.reserved=job.id;
    orderEvent(g,site,job,'Nachdruck eingeplant. Kontrollierter Lauf mit reduziertem Tempo.');
    return '';
  }
  if(key==='discount'&&job.phase==='remedy') {
    if(!job.quality||job.quality.blocker)return 'Die Ware lässt sich nicht mit Preisnachlass freigeben.';
    schedule(g,job,key,20,site);return '';
  }
  if(key==='dispatch'&&job.phase==='dispatch') {
    const amount=dispatchFee(spec);
    if(!moneyFor(amount))return 'Die Verpackung und der Versand können nicht bezahlt werden.';
    orderCost(job,'freight',amount,g,site);
    schedule(g,job,key,8,site,'ship');return '';
  }
  return 'Dieser Arbeitsschritt ist noch nicht verfügbar.';
}

function orderTaskBlock(g,site,job) {
  if(!job.task)return '';
  const emergency=typeof Career==='undefined'?'':Career.disasterBlocked(site,job.task.key);if(emergency)return emergency;
  if(g.playerDispatch&&jobWorkRole(job,job.task.key)&&!job.task.dispatchedByPlayer)return 'Für diesen Arbeitsschritt eine Figur zuteilen.';
  if(['makeready','print'].includes(job.task.key)) {
    const press=getOrderPress(site,job);
    const blocked=pressBlock(g,site,press);
    if(blocked)return blocked;
  }
  if(job.task.founder&&!job.task.automatic&&!founderHours(g).here)return 'Chef außer Haus · wieder da ab 08:00';
  if(job.task.automatic&&!site.active)return 'Standortautomatik pausiert';
  if(job.task.founderCover&&!founderHours(g).here)return 'Chef außer Haus · wieder da ab 08:00';
  if(g.playerDispatch&&job.task.automatic&&!job.task.founderCover) {
    const reason=dispatchReason(g,site,job.task.automatic,job.task.worker,job);
    if(reason)return reason;
  }
  if(job.task.automatic&&!job.task.worker&&!job.task.founderCover)return 'Wartet auf Personal in dieser Schicht';
  return '';
}
function canStaffRole(site,person,role) {
  if(person.role===role)return true;
  return Boolean(site.shop.staffProduction&&['prepress','print','finish','quality','ship'].includes(role)&&
    (site.people.length===1||!['maintenance','supervisor','bench','sales'].includes(person.role)));
}
function productionLead(g,site) {
  const leader=site.people.length===1?site.people[0]:site.people.find(person=>person.role==='supervisor'&&onShift(person,g.t)&&available(g,person)>.45);
  return leader&&onShift(leader,g.t)&&available(g,leader)>.45?leader:null;
}
function automaticSales(g,site) {
  if(site.shop.autoSales===false||g.t<(site.shop.nextSale??0))return;
  const rep=site.people.find(person=>person.role==='sales'&&onShift(person,g.t)&&available(g,person)>.45&&!site.shop.jobs.some(job=>job.task?.worker===person.id));
  if(!rep)return;
  site.shop.nextSale=g.t+HOUR;
  const fleet=site.presses.filter(press=>pressPlaced(site,press)&&!pressStartBlock(g,site,press));
  const capacity=Math.max(1,fleet.length);
  const jobs=site.shop.jobs.filter(job=>!['invoice','paid','cancelled'].includes(job.phase));
  if(jobs.length>=capacity||jobs.some(job=>job.due-g.t<HOUR))return;
  const offers=orderAvailable(g,site);
  const openPresses=fleet.filter(press=>!press.reserved);
  const siteReserve=siteFixed(site)+wageBill(site,g.t);
  const cashAvailable=spendingRoom(g)-siteReserve;
  const viable=offers.filter(spec=>prepressBudget(spec).cost<cashAvailable&&openPresses.some(press=>pressSupports(spec,press.model))||partnerOrderBudget(g,site,spec).required<=cashAvailable);
  if(orderBufferUsed(site)>=orderBufferCapacity(site))return;
  const prior=g.shop.selected[site.id];
  let job,offer;
  for(const candidate of viable){for(const bid of [100,95,90]){if(effectiveOfferPrice(g,site,candidate,bid)<partnerOrderBudget(g,site,candidate).total*1.08&&!openPresses.some(p=>pressSupports(candidate,p.model)))continue;job=newOrder(g,site,candidate.id,bid);if(job){offer=candidate;break;}}if(job)break;}
  if(!job)return;
  if(prior!=null)g.shop.selected[site.id]=prior;
  const level=learnedSkill(rep,'sales');
  const overpromised=(job.id*17+rep.seed*13)%20<Math.max(0,7-level);
  job.soldBy=rep.id;
  practice(g,rep,'sales',.55);
  if(overpromised) {
    feel(g,rep,'worried');
    job.standardDue=job.due;
    job.due=g.t+Math.min(job.due-g.t,1.15*HOUR);
    remember(g,rep,'Einen engen Termin für '+offer.title+' zugesagt.');
    orderEvent(g,site,job,'Der Vertrieb hat eine kürzere Lieferfrist zugesagt.');
  }
  report(g,site,rep.name+' hat '+offer.title+' angenommen'+(overpromised?' und einen sehr knappen Liefertermin zugesagt.':'.'));
}
function coordinateOrders(g,site) {
  if(g.playerDispatch||!site.active||(!site.shop.staffProduction&&!g.founderAssistance))return;
  if(site.shop.staffProduction)automaticSales(g,site);
  const lead=productionLead(g,site);
  const founder=!lead&&g.founderAssistance&&!site.shop.founderRetired&&founderHours(g).here;
  if(!lead&&!founder)return;
  const pending=dispatchOrder(g,site,site.shop.jobs.filter(activeDispatch));
  for(const job of pending) {
    if(job.manualProduction||job.retryCoordinationAt>g.t)continue;
    job.coordinator=lead?.id??0;
    if(job.task) {
      const role=jobWorkRole(job,job.task.key);
      if(role&&!job.task.automatic) {
        job.staffManaged=true;
        job.task.automatic=role;
        job.task.worker=availableWorker(g,site,role)?.id??null;
        job.task.founderCover=!job.task.worker&&canFounderCover(g,site,role,job);
      }
      continue;
    }
    if(job.prepPack||job.production)continue;
    job.staffManaged=true;
    if(PREP_ACTIONS[job.phase]) {
      delete job.resumePrepAfterCorrection;
      job.prepPack=true;
    } else if(job.phase==='plan') {
      if(!site.people.length)continue;
      const spec=BY_ORDER[job.spec];
      const installed=site.presses.filter(press=>pressSupports(spec,press.model)&&pressPlaced(site,press));
      const ready=installed.some(press=>!pressStartBlock(g,site,press)&&(!press.reserved||press.reserved===job.id));
      const strategy=site.shop.idleRoute??'balanced';
      if(installed.length&&!ready&&(strategy==='own'||strategy==='balanced'&&job.due-g.t>2*HOUR))continue;
      const route=ready&&strategy!=='partner'?'own':'partner';
      let issue=startProduction(g,site,job,route);
      if(issue&&strategy==='partner'&&ready)issue=startProduction(g,site,job,'own');
      if(issue){job.productionIssue=issue;job.retryCoordinationAt=g.t+HOUR/12;}
      else delete job.productionIssue;
    } else if(job.phase==='remedy') {
      const press=getOrderPress(site,job);
      const action=press&&(job.failed??0)<1?'reprint':job.quality&&!job.quality.blocker?'discount':'';
      if(action) {
        const issue=orderAction(g,site,job,action);
        if(issue)job.productionIssue=issue;
        else delete job.productionIssue;
      }
    } else {
      job.production=job.resumeProduction??{path:job.partner?'partner':'own',
        allowedOutside:BY_ORDER[job.spec].route.filter(op=>!installedFinish(site,op))};
      delete job.resumeProduction;
    }
  }
}
function availableWorker(g,site,role) {
  const taken=new Set(site.shop.jobs.map(job=>job.task?.worker));
  const candidates=site.people.filter(person=>canStaffRole(site,person,role)&&onShift(person,g.t)&&available(g,person)>.45&&!taken.has(person.id)&&
    !site.presses.some(press=>press.technician===person.id));
  const score=person=>(person.role===role?20:0)+learnedSkill(person,role)*available(g,person);
  return candidates.sort((a,b)=>score(b)-score(a)||a.id-b.id)[0];
}
function assignOrderWorkers(g,site) {
  if(g.playerDispatch)return;
  const busy=new Set();
  for(const job of site.shop.jobs) {
    const task=job.task;
    if(!task?.automatic)continue;
    if(task.founderCover&&site.shop.founderRetired)task.founderCover=false;
    const worker=site.people.find(person=>person.id===task.worker);
    if(!worker||!canStaffRole(site,worker,task.automatic)||!onShift(worker,g.t)||available(g,worker)<=.45||busy.has(worker.id))task.worker=null;
    else busy.add(worker.id);
    if(['makeready','print'].includes(task.key)&&pressBlock(g,site,getOrderPress(site,job))) {
      busy.delete(task.worker);
      task.worker=null;
      task.founderCover=false;
    }
  }
  if(!site.active)return;
  for(const job of dispatchOrder(g,site,site.shop.jobs.filter(activeDispatch))) {
    const task=job.task;
    if(!task?.automatic||task.worker)continue;
    if(['makeready','print'].includes(task.key)&&pressBlock(g,site,getOrderPress(site,job)))continue;
    const worker=availableWorker(g,site,task.automatic);
    if(worker){task.worker=worker.id;task.founderCover=false;}
    else if(!task.founderCover&&canFounderCover(g,site,task.automatic,job))task.founderCover=true;
  }
}
function updatePrintProgress(job,fraction) {
  const task=job.task;
  const run=task.run;
  if(!run)return;
  const waste=Math.floor(run.waste*fraction);
  const good=Math.floor(run.target*fraction);
  job.scrap+=waste-run.doneWaste;
  job.printed+=good-run.good+waste-run.doneWaste;
  job.impressions+=(good-run.good+waste-run.doneWaste)*run.sides;
  run.good=good;
  run.doneWaste=waste;
  job.good=good;
  job.remaining=run.target-good;
}
function finishingLocks(site,op) {
  return site.shop?.jobs.filter(job=>job.task?.key==='finish'&&job.operation===op).length||0;
}
function pressure(press,job) {
  return press.wear*(job.mode==='rush'?1.19:.76)+(job.mode==='rush'?24:0)-(job.failed?30:0);
}
function releasePress(site,job) {
  const press=getOrderPress(site,job);
  if(press?.reserved===job.id)press.reserved=null;
}
const PRESS_FAULTS={toner:'Papierstau im Anleger',tonerPro:'Papierstau im Anleger',offset:'Butzen im Druckbild',inkjet:'Streifen im Düsentest',flexo:'Bahnregister außerhalb Toleranz'};
const PRESS_DOWNTIME={toner:14,tonerPro:19,offset:36,inkjet:25,flexo:42};
function declareFault(g,site,press) {
  if(press.fault)return;
  press.fault=PRESS_FAULTS[press.model];
  press.stoppedAt=g.t;
  press.downtimeCost=0;
  press.downtimePending=0;
  const active=site.shop.jobs.find(job=>job.press===press.id&&job.task?.worker);
  const worker=active&&site.people.find(person=>person.id===active.task.worker);
  if(worker){feel(g,worker,'annoyed');chatter(g,site,worker,PRESSES[press.model].name+' steht. Ich notiere, bei welchem Bogen wir waren.',7);}
  report(g,site,PRESSES[press.model].name+' steht · '+press.fault+'.');
}
function stockWear(g,site,press,qty) {
  press.wear=Math.min(100,press.wear+(.72*qty+.15)*(typeof Career==='undefined'?1:Career.wearFactor()));
  if(press.wear>=88)declareFault(g,site,press);
}
function maintenanceCrew(g,site) {
  return site.people.filter(person=>person.role==='maintenance'&&onShift(person,g.t)&&available(g,person)>.45);
}
function servicing(g,site,press,mode='maint',operator=null) {
  if(!press)return false;
  if(g.playerDispatch&&mode==='internal'&&press.service&&repairWaiting(g,site,press)) {
    const next=maintenanceCrew(g,site).find(person=>person.id===operator&&!dispatchReason(g,site,'maintenance',operator,null,press));
    if(!next)return false;
    press.technician=next.id;
    press.serviceByPlayer=true;
    return true;
  }
  if(!press.fault&&site.shop.jobs.some(job=>job.press===press.id&&['print','makeready'].includes(job.task?.key)))return false;
  if(press.offline>g.t&&!(mode==='repair'&&repairWaiting(g,site,press)))return false;
  const repair=Boolean(press.fault);
  const internal=mode==='internal';
  if((mode===true||mode==='repair')&&!repair)return false;
  if(repair&&!internal&&mode!==true&&mode!=='repair')return false;
  const assigned=maintenanceCrew(g,site).find(member=>g.playerDispatch?
    member.id===operator&&!dispatchReason(g,site,'maintenance',operator):!site.presses.some(item=>item.technician===member.id));
  if(internal&&!assigned)return false;
  const price=internal?(repair?18:7):(repair?58:16);
  if(spendingRoom(g)<price)return false;
  const skill=assigned?learnedSkill(assigned,'maintenance'):2;
  const duration=internal?(repair?18:7)/(1+skill*.12):repair?22:8;
  book(g,'service',-price,site);
  press.offline=g.t+duration;
  press.service=repair?'repair':'maintenance';
  press.technician=internal?assigned.id:null;
  press.serviceByPlayer=Boolean(g.playerDispatch&&internal);
  return true;
}
function planMaintenance(g,press,shift) {
  const hours={early:6,late:14,night:22};
  if(!press||!(shift in hours)||!Object.hasOwn(hours,shift)||press.fault||press.service)return false;
  const hour=g.t/HOUR+8;
  let next=Math.floor(hour/24)*24+hours[shift];
  if(next<=hour)next+=24;
  press.maintenancePlan={at:(next-8)*HOUR,shift};
  return true;
}
function pressStartBlock(g,site,press) {
  return pressBlock(g,site,press)||(plannedMaintenanceDue(g,press)?'Wartungsfenster · wartet auf Betriebstechnik oder Budget':'');
}
function pressBlock(g,site,press) {
  if(!press)return 'Keine Maschine gewählt';
  const emergency=typeof Career==='undefined'?'':Career.disasterBlocked(site,'print');if(emergency)return emergency;
  if(press.service)return repairWaiting(g,site,press)?'Wartet auf Betriebstechnik':'Service läuft';
  if(press.fault)return press.fault;
  if(!press.on)return 'Ausgeschaltet';
  if(pressQuietHours(g,site))return 'Druckruhe im Viertel';
  return '';
}
function repairWaiting(g,site,press) {
  return Boolean(press.technician&&(g.playerDispatch&&!press.serviceByPlayer||
    !maintenanceCrew(g,site).some(member=>member.id===press.technician)));
}
function flushDowntime(g,site,press) {
  const charge=moneyRound(press.downtimePending||0);
  if(charge<=0)return;
  book(g,'downtime',-charge,site);
  press.downtimeCost=moneyRound((press.downtimeCost||0)+charge);
  press.downtimePending-=charge;
  const job=site.shop.jobs.find(item=>press.reserved===item.id);
  if(job)orderCost(job,'downtime',charge,g,site,false);
}
function serviceTick(g,site,dt,closed=false) {
  for(const press of site.presses) {
    if(closed&&press.service&&press.technician){press.offline+=dt;continue;}
    if(!closed&&press.fault) {
      press.stoppedAt??=g.t-dt;
      const elapsed=Math.max(0,Math.min(dt,g.t-press.stoppedAt));
      press.downtimePending=(press.downtimePending||0)+PRESS_DOWNTIME[press.model]*elapsed/HOUR;
      if(press.downtimePending>=.25)flushDowntime(g,site,press);
    }
    if(press.service&&repairWaiting(g,site,press)) {
      const substitute=!g.playerDispatch&&maintenanceCrew(g,site).find(member=>!site.presses.some(item=>item.technician===member.id));
      if(substitute)press.technician=substitute.id;
      else press.offline+=dt;
    }
    if(press.service&&!repairWaiting(g,site,press)&&g.t>=press.offline) {
      flushDowntime(g,site,press);
      const worker=site.people.find(person=>person.id===press.technician);
      if(worker){gainExperience(g,site,worker,press.service==='repair'?4:2,'maintenance');if(press.fault){feel(g,worker,'relieved');remember(g,worker,PRESSES[press.model].name+' repariert: '+press.fault);}}
      if(press.service==='repair'&&plannedMaintenanceDue(g,press))delete press.maintenancePlan;
      press.wear=press.service==='repair'?16:Math.max(0,press.wear-33);
      press.service='';press.fault='';press.offline=0;press.technician=null;press.stoppedAt=null;
      delete press.serviceByPlayer;
      report(g,site,PRESSES[press.model].name+' ist wieder einsatzbereit.');
    }
    if(!g.playerDispatch&&!closed&&!press.fault&&!press.service&&plannedMaintenanceDue(g,press)&&servicing(g,site,press,'internal')) {
      delete press.maintenancePlan;
      report(g,site,'Betriebstechnik beginnt das Wartungsfenster an '+PRESSES[press.model].name+'.');
    }
    if(!g.playerDispatch&&!closed&&press.fault&&!press.service&&site.shop.autoRepair&&servicing(g,site,press,'internal')) {
      report(g,site,'Betriebstechnik repariert '+PRESSES[press.model].name+'.');
    }
  }
}
function inspections(job,press) {
  const spec=BY_ORDER[job.spec];
  const mode=job.mode==='rush'?1.55:job.mode==='careful'?.72:1;
  const wear=Math.min(100,job.runWear??press.wear);
  const noise=((job.id*13+job.failed*5)%9)*.075;
  const quality=typeof Career!=='undefined'?Career.inspectionFactor()*Career.disasterFactor('quality',site):1;
  const delta=moneyRound((1.45+wear*.035+noise)*mode*quality);
  const register=moneyRound((.074+wear*.00155+noise*.04)*mode*quality);
  if(foldNeedsCrease(job)) {
    return {delta,register,pass:false,blocker:false,cause:'Falzbruch an der gestrichenen Oberfläche · Falz quer zur Laufrichtung'};
  }
  const blocked=delta>spec.tolerance[0]*1.6||register>spec.tolerance[1]*1.55;
  return { delta,register,pass:!blocked&&delta<=spec.tolerance[0]&&register<=spec.tolerance[1],blocker:blocked,
    cause:delta>spec.tolerance[0]?'Farbabweichung außerhalb der Auftragsvorgabe':register>spec.tolerance[1]?'Passer außerhalb der Auftragsvorgabe':'' };
}

function completeOrderTask(g,site,job) {
  const {key,imputed=0,trip,worker}=job.task;
  if(key==='print')updatePrintProgress(job,1);
  job.task=null;
  const spec=BY_ORDER[job.spec], press=getOrderPress(site,job);
  orderCost(job,'assignedLabor',imputed,g,site,false);
  if(trip?.meters) {
    job.where=trip.next;
    job.meters=(job.meters||0)+trip.meters;
    job.transportMinutes=(job.transportMinutes||0)+trip.minutes;
    orderCost(job,'internalFreight',trip.minutes*24/60,g,site,false);
  }
  const worked={preflight:['prepress',1],correct:['prepress',2],proof:['prepress',2],makeready:['print',2.5],print:['print',3],finish:['finish',2],qa:['quality',1.5],dispatch:['ship',1.5]}[key];
  const assigned=site.people.find(person=>person.id===worker);
  if(worked&&assigned)gainExperience(g,site,assigned,worked[1],worked[0]);
  if(key==='preflight') {
    job.phase=spec.file?'correction':'proof';
    orderEvent(g,site,job,spec.file?PREFLIGHT[spec.file][0]+' · Preflight hat eine Abweichung gefunden.':'Preflight abgeschlossen · PDF/X, Endformat, Schriften und Ausgabevorschau geprüft.');
  } else if(key==='correct') {
    if(job.resumePrepAfterCorrection){job.prepPack=true;delete job.resumePrepAfterCorrection;}
    job.phase='proof';orderEvent(g,site,job,'Korrekturdaten erneut geprüft. Version für den Proof freigegeben.');
  } else if(key==='proof') {
    job.phase='approval';orderEvent(g,site,job,spec.proof==='contract'?'Farbproof mit Kontrollkeil vorbereitet.':'Digitaler Ansichtsproof für Inhalt, Stand und Format vorbereitet.');
  } else if(key==='approval') {
    job.phase='plan';orderEvent(g,site,job,'Kundenfreigabe liegt vor. Die Datenversion ist verbindlich.');
  } else if(key==='ctp') {
    job.phase='makeready';orderEvent(g,site,job,'Druckformen sind fertig und für diesen Auftrag gebucht.');
  } else if(key==='makeready') {
    job.phase='print';orderEvent(g,site,job,'Einrichten abgeschlossen. Probedruck und Passer sind freigegeben.');
  } else if(key==='print'&&press) {
    press.wear=Math.min(100,press.wear+(3.8+job.printed/135+(job.mode==='rush'?5:0))*(typeof Career==='undefined'?1:Career.wearFactor()));
    job.runWear=press.wear;
    job.materialReservation=0;
    const strain=pressure(press,job);
    if(strain>=82&&job.failed<2) {
      declareFault(g,site,press);
      job.quality={delta:null,register:null,pass:false,blocker:true,cause:press.fault};
      job.phase='remedy';
      orderEvent(g,site,job,press.fault+' · Auflage gesperrt, Service erforderlich.');
    } else {
      job.phase='finish';
      releasePress(site,job);
      orderEvent(g,site,job,'Auflagendruck abgeschlossen · '+job.printed+' '+STOCK[spec.stock].unit+' verarbeitet.');
    }
  } else if(key==='crease') {
    job.creased=true;
    if(job.resumeProduction) {
      job.production=job.resumeProduction;
      delete job.resumeProduction;
      delete job.productionIssue;
    }
    orderEvent(g,site,job,'Rillung vorbereitet. Der Folder kann jetzt gefalzt werden.');
  } else if(key==='finish'||key==='outsource') {
    if(key==='outsource'&&job.resumeProduction) {
      job.production=job.resumeProduction;
      delete job.resumeProduction;
      delete job.productionIssue;
    }
    if(key==='outsource') {
      recordDock(g,site,'loading','partner',spec.title);
      job.outsourcedSteps??=[];
      if(!job.outsourcedSteps.includes(job.operation))job.outsourcedSteps.push(job.operation);
    }
    if(key==='outsource'&&job.operation==='fold'&&foldNeedsCrease(job))job.creased=true;
    job.parts++;
    job.phase=job.parts>=spec.route.length?'qa':'finish';
    orderEvent(g,site,job,OP_NAMES[job.operation]+(key==='outsource'?' beim Partnerwerk':' im eigenen Betrieb')+' abgeschlossen.');
  } else if(key==='partner') {
    job.partner=true;job.target=Math.ceil(spec.copies/spec.up);job.where='receipt';job.phase='qa';
    recordDock(g,site,'loading','partner',spec.title);
    orderEvent(g,site,job,'Das Partnerwerk hat geliefert. Die Ware liegt an der Annahme zur Endkontrolle.');
  } else if(key==='qa'&&(press||job.partner)) {
    job.quality=job.partner?{delta:1.9,register:.11,pass:true,blocker:false,cause:''}:inspections(job,press);
    if(assigned) {
      feel(g,assigned,job.quality.pass?'proud':'worried');
      if(!job.quality.pass)chatter(g,site,assigned,'Bei »'+spec.title+'« stimmt die Stichprobe nicht. Ich halte die Charge zurück.',7);
      else if((job.id+assigned.id)%3===0)chatter(g,site,assigned,'»'+spec.title+'« ist freigegeben. Die Ware kann zum Packtisch.',6);
    }
    if(assigned)remember(g,assigned,job.quality.pass?'Qualitätsprüfung bestanden: '+spec.title:'Qualitätsabweichung: '+job.quality.cause);
    job.phase=job.quality.pass?'dispatch':'remedy';
    orderEvent(g,site,job,job.quality.pass?'Stichprobe bestanden. Menge, Schnitt und Druckbild freigegeben.':job.quality.cause+' · Lieferung gesperrt.');
  } else if(key==='discount') {
    job.price=moneyRound(job.price*.9);
    site.shop.reputation=Math.max(65,site.shop.reputation-4);
    job.phase='dispatch';orderEvent(g,site,job,'Kunde nimmt die Abweichung mit 10 % Nachlass an.');
  } else if(key==='dispatch') {
    const late=g.t>job.due;
    const rep=site.people.find(person=>person.id===job.soldBy);
    if(rep&&late){feel(g,rep,'embarrassed');practice(g,rep,'sales',2);remember(g,rep,'Aus verspäteter Lieferung gelernt: '+spec.title);}
    if(late) {
      job.price=moneyRound(job.price*.92);
      site.shop.reputation=Math.max(65,site.shop.reputation-5);
    } else site.shop.reputation=Math.min(120,site.shop.reputation+2);
    settleServiceContract(g,site,job,late);
    recordDeliveryStreak(g,site,job,late,assigned);
    releasePress(site,job);
    job.bufferHeld=false;
    job.phase='invoice';job.invoice=g.t+spec.pay*HOUR;job.delivered=g.t;
    recordDock(g,site,'delivery',spec.pay?'shipment':'pickup',spec.title);
    orderEvent(g,site,job,late?'Verspätet eingeliefert. Rechnung mit 8 % Terminnachlass.':'Versand abgeschlossen. Rechnung gestellt.');
  }
}
function recordDeliveryStreak(g,site,job,late,person) {
  const clean=!late&&job.quality?.pass&&!job.failed;
  const before=site.shop.deliveryStreak??0;
  const streak=site.shop.deliveryStreak=clean?before+1:0;
  if(!clean)return;
  site.shop.bestDeliveryStreak=Math.max(site.shop.bestDeliveryStreak??0,streak);
  if(streak<3)return;
  job.fastFollowup=true;
  if(streak%3)return;
  const celebration=[
    'Der Packtisch beantragt einen Pokal. Aus Wellpappe, versteht sich.',
    'Die Uhr ist zufrieden. Sie hat nur leider kein Gesicht.',
    'Jemand hat „PÜNKTLICH“ auf den Becher geschrieben. Der Becher kam trotzdem zu spät.',
    'Konfetti verboten. Die Vorstufe hat aus Versehen Schnittmarken drangedruckt.'
  ][(streak/3-1)%4];
  report(g,site,streak+' pünktliche Lieferungen in Serie. '+celebration);
  if(person) {
    feel(g,person,'proud');
    remember(g,person,streak+' Lieferungen in Serie geschafft.');
    chatter(g,site,person,celebration,8);
  }
}
function customerHistory(site,client){return (site.shop.customers??[]).find(x=>x.client===client)}
function rememberCustomer(site,job){
 const client=BY_ORDER[job.spec]?.client;if(!client||client==='Freier Angebotsmarkt')return;
 const list=site.shop.customers??=[];let row=customerHistory(site,client);
 if(!row){row={client,orders:0,clean:0,late:0,revenue:0};list.push(row)}
 row.orders++;row.clean+=Number(job.delivered<=job.due&&Boolean(job.quality?.pass)&&!job.failed);row.late+=Number(job.delivered>job.due);row.revenue=moneyRound(row.revenue+job.price);row.last=job.paid;
 // Bounded overview; original order history remains intact.
 if(list.length>200)list.sort((a,b)=>b.last-a.last).splice(200);
}
function settleInvoice(g,site,job) {
  if(!job||job.phase!=='invoice'||!site.shop.jobs.includes(job)||!Number.isFinite(job.price)||job.price<0)return false;
  worldSettle(g,site,job);
  book(g,'orderRevenue',job.price,site);
  job.phase='paid';
  job.paid=g.t;
  livingPaid(g,site,job);
  rememberCustomer(site,job);
  settlePartner(g,site,job);
  site.shop.completed++;
  queueRepeatOrder(g,site,job);
  orderEvent(g,site,job,'Zahlung eingegangen · Auftrag abgeschlossen.');
  if(g.shop.onboarding)g.shop.onboarding=false;
  return true;
}
function orderTick(g,site,dt,closed=false) {
  if(!site.shop)return;
  const state=site.shop;
  supplierTick(g,site);
  staffTrainingTick(g,site);
  if(state.auditAt&&g.t>=state.auditAt) {
    state.auditAt=0;
    if(state.heat>=60||((state.shadowCount*17+Object.keys(REGIONS).indexOf(site.id)*9)%100)<state.heat/2) {
      const fine=85+Math.round(state.heat*1.65);
      book(g,'sanctions',-fine,site);
      state.reputation=Math.max(65,state.reputation-13);
      report(g,site,'Betriebsprüfung · '+fine+' € Sanktion und Rufverlust.');
    } else report(g,site,'Betriebsprüfung abgeschlossen. Das Risiko bleibt erhöht.');
    state.heat=Math.max(0,state.heat-15);
  }
  const stoppedAtStart=new Set(closed?[]:site.presses.filter(press=>pressBlock(g,site,press)).map(press=>press.id));
  serviceTick(g,site,dt,closed);
  if(!closed){refreshFounderRole(g,site);assignOrderWorkers(g,site);}
  const queue=!closed?dispatchOrder(g,site,site.shop.jobs.filter(j=>!['paid','cancelled'].includes(j.phase))):site.shop.jobs;
  for(const job of queue) {
    if(job.task) {
      const task=job.task;
      const pressWasStopped=['makeready','print'].includes(task.key)&&stoppedAtStart.has(job.press);
      const outside=['partner','outsource','approval','discount'].includes(task.key)||task.key==='correct'&&customerCorrection(job);
      const emergency=typeof Career==='undefined'?'':Career.disasterBlocked(site,task.key);
      const blocked=emergency||(closed?!outside:pressWasStopped||orderTaskBlock(g,site,job));
      if(blocked){task.end+=dt;task.start+=dt;}
      else {
        if(task.run)updatePrintProgress(job,Math.max(0,Math.min(1,(g.t-task.start)/(task.end-task.start))));
        if(g.t>=task.end)completeOrderTask(g,site,job);
      }
    }
    if(!closed&&!g.playerDispatch)advanceProduction(g,site,job);
    if(!closed&&!g.playerDispatch&&job.prepPack&&!job.task) {
      const next=PREP_ACTIONS[job.phase];
      if(!next)job.prepPack=false;
      else if(job.phase==='correction'&&!job.staffManaged&&BY_ORDER[job.spec].file!=='bleed') {
        job.prepPack=false;
        job.resumePrepAfterCorrection=true;
      }
      else {
        const issue=staffedAction(g,site,job,next);
        if(issue){job.prepPack=false;job.retryCoordinationAt=g.t+HOUR/12;orderEvent(g,site,job,issue);report(g,site,issue);}
      }
    }
    if(job.phase==='invoice'&&job.invoice<=g.t)settleInvoice(g,site,job);
  }
  if(closed)return;
  if(g.worldSeed!==undefined) {
    const pulse=marketPulse(g,site);
    const previous=state.lastMarket;
    state.lastMarket=pulse.name;
    if(previous!==pulse.name)report(g,site,pulse.name+' · '+pulse.text);
  }
  coordinateOrders(g,site);
  if(g.playerDispatch||!site.active||!site.shop.workAuto)return;
  for(const job of dispatchOrder(g,site,site.shop.jobs.filter(activeDispatch))) {
    if(job.task||job.production||job.prepPack)continue;
    const role=jobWorkRole(job,job.phase);
    if(!role)continue;
    const worker=availableWorker(g,site,role);
    if(worker&&!orderAction(g,site,job,job.phase)&&job.task) {
      job.task.automatic=role;
      job.task.worker=worker.id;
    }
  }
}

