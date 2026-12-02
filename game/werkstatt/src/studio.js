'use strict';
// Each commission has two production routes. Fees, turnaround and deadline risk
// are game values. All clients and production incidents are fictional.
const STUDIO_CASES=[
 {id:'separation',area:'prepress',title:'Deckweiß auf transparenter Folie',brief:'Die Weißform reicht über die farbige Kontur. Im Registertest entsteht ein heller Saum.',routes:['Weißform zurücknehmen und Separation prüfen','Andruck mit mehreren Weißvarianten'],fee:390},
 {id:'foldout',area:'prepress',title:'Mehrlagenetikett mit sechs Sprachfassungen',brief:'Nach der letzten Textkorrektur passt ein Sicherheitshinweis nicht mehr auf die Innenlage.',routes:['Umbruch und Falzmuster neu prüfen','Einen neuen Kundenproof anfordern'],fee:510},
 {id:'colour',area:'prepress',title:'Sonderfarbe auf Recyclingpapier',brief:'Der Bedruckstoff verschiebt den Farbort. Der Kunde erwartet eine dokumentierte Freigabe.',routes:['Messkeil auswerten und Rezeptur korrigieren','Eine neue Andruckserie fahren'],fee:440},
 {id:'jdf',area:'esko',title:'Maschinenwechsel im laufenden Auftrag',brief:'Ein Teil der Auflage ist fertig. Das zweite DFE benötigt eine neue Montage für die Restmenge.',routes:['Restmenge und JDF neu montieren','Restauftrag am Leitstand neu erfassen'],fee:590},
 {id:'repeat',area:'esko',title:'Drei Sorten auf einer Bahn',brief:'Die Abrufmengen sind unterschiedlich. Ein gemeinsamer Repeat soll Überproduktion begrenzen.',routes:['Mengen gewichten und Repeat optimieren','Drei separate Montagen fertigen'],fee:485},
 {id:'trim',area:'esko',title:'Gitterbruch nach Materialwechsel',brief:'Eine eng verschachtelte Kontur reißt beim Entgittern. Die Bahn muss wieder stabil laufen.',routes:['Stegbreite anpassen und Nutzen neu rechnen','Langsamer anfahren und Muster ziehen'],fee:420},
 {id:'revision',area:'azure',title:'Zwei Revisionen in der Freigabe',brief:'Die neue PDF ist angekommen, der Druckauftrag verweist noch auf die vorherige Version.',routes:['Freigegebene Version über ihren Hash binden','Freigabestand manuell abgleichen'],fee:460},
 {id:'queue',area:'azure',title:'Doppelte Übergabe an das DFE',brief:'Nach einer unterbrochenen Bestätigung liegt dieselbe Übergabe zweimal in der Warteschlange.',routes:['Auftragskennung vor Wiederholung abgleichen','Warteschlange anhalten und einzeln freigeben'],fee:535},
 {id:'restore',area:'azure',title:'Archivtest für einen Nachdruck',brief:'Zur Wiederholauflage fehlen Proof und Stanzkontur im Arbeitsverzeichnis.',routes:['Versioniertes Paket zurückspielen und prüfen','Daten vom Kunden erneut anfordern'],fee:575}
,
{"id":"barcode","area":"prepress","title":"Barcode-Freigabe für Pharmaverpackung","brief":"Der Datenmatrixcode liegt zu nah an der Stanzkontur. Die Verifikation muss vor Druckfreigabe wiederholt werden.","routes":["Ruhezone anpassen und Code verifizieren","Freigabemuster neu erstellen lassen"],"fee":560},
{"id":"vdp","area":"prepress","title":"Variable Seriennummern","brief":"Eine CSV enthält doppelte Seriennummern. Die Auflage benötigt eindeutige Datensätze.","routes":["Datensätze prüfen und Ausschussliste erzeugen","Kundendatei zur Korrektur zurückgeben"],"fee":520},
{"id":"gang","area":"esko","title":"Sammelform für Kleinauflagen","brief":"Vier Kundenaufträge teilen Material und Druckfarbe, aber nicht die Lieferfrist.","routes":["Sammelform nach Frist und Menge optimieren","Einzelmontagen mit festen Terminen planen"],"fee":640},
{"id":"plate","area":"esko","title":"Flexoplatten-Ersatz im Expressauftrag","brief":"Ein Plattensatz ist beschädigt. Die Ersatzform muss zum vorhandenen Register passen.","routes":["Plattenversion und Passermarken prüfen","Ersatzform extern anfordern"],"fee":580},
{"id":"approval-log","area":"azure","title":"Audit der digitalen Freigabekette","brief":"Ein Auditor benötigt den Nachweis, welche PDF-Version tatsächlich gedruckt wurde.","routes":["Freigabeprotokoll mit Auftragskennung abgleichen","Archiv und Freigabe manuell abgleichen"],"fee":610},
{"id":"failover","area":"azure","title":"Ausfall der Workflow-Warteschlange","brief":"Der primäre Übergabedienst ist ausgefallen. Die bereits quittierten Aufträge dürfen nicht erneut gesendet werden.","routes":["Quittungen abgleichen und Ersatzdienst aktivieren","Warteschlange manuell rekonstruieren"],"fee":660}
];
const STUDIO_TRACKS={
 prepress:['Druckvorstufe','Preflight und Proof', ['preflight','proof','correct']],
 esko:['Esko Automation Engine','Druckformen und Rüsten',['ctp','makeready']],
 azure:['Azure Cloud','Freigaben und Übergaben',['approval','dispatch']]
};
function studioState(site){const s=site.studio??={skills:{prepress:0,esko:0,azure:0},completed:0,late:0,active:null,history:[]};s.resolved??=0;return s;}
function careerStudioBonus(key){return typeof Career==='undefined'?1:Career.studioBonus(key);}
function studioCost(event){return Math.round(STUDIO_EVENTS[event.id][2]*careerStudioBonus('incident'));}
function studioDuration(s,row,route,g,site){const key={prepress:'preflight',esko:'ctp',azure:'approval'}[row.area];return (route===0?1.5:3.3)*(1-s.skills[row.area]*.1)*careerStudioBonus(key)/(g.careerRate||1)*(s.slowUntil>g.t?1.25:1)*(typeof Career==='undefined'||!site?1:Career.disasterFactor('studio',site));}
function studioRow(g,site){return STUDIO_CASES[studioState(site).completed%STUDIO_CASES.length];}
function studioStart(g,site,route){
 const s=studioState(site),row=studioRow(g,site);
 if(s.active||![0,1].includes(route)||(typeof Career!=='undefined'&&Career.disasterBlocked(site,'preflight')))return false;
 const level=s.skills[row.area],cost=route===0?145:55;
 if(g.cash<cost)return false;
 const hours=studioDuration(s,row,route,g,site);
 const rush=s.completed%3===2;
 s.active={id:row.id,route,end:g.t+hours*HOUR,deadline:g.t+(rush?2.5:4)*HOUR};
 book(g,'prepress',-cost,site);return true;
}
const STUDIO_EVENTS=[
 ['Proofserver in Wartung','Lokalen Proofplatz reservieren',85],
 ['Freigabespeicher verzögert','Gespiegelten Datenstand abgleichen',110],
 ['Formenwechsel im Partnerwerk','Ersatzslot für die Montage buchen',95]
];
function studioIncident(g,site){
 const s=site.studio;if(!s)return;
 s.nextEvent??=g.t+6*HOUR;
 if(!s.event&&g.t>=s.nextEvent){
  const id=(s.eventsSeen||0)%STUDIO_EVENTS.length;
  s.event={id,until:g.t+2*HOUR};s.eventsSeen=(s.eventsSeen||0)+1;
  report(g,site,STUDIO_EVENTS[id][0]+' · Entscheidung im Vorstufenstudio.');
 }
 if(s.event&&g.t>=s.event.until){
  s.slowUntil=g.t+3*HOUR;s.nextEvent=g.t+8*HOUR;s.event=null;
  report(g,site,'Rückstau · Vorstufenarbeiten dauern drei Spielstunden lang 25 % länger.');
 }
}
function resolveStudioEvent(g,site){
 const s=studioState(site),event=s.event;if(!event)return false;
 const price=studioCost(event);if(g.cash<price)return false;
 book(g,'prepress',-price,site);s.event=null;s.nextEvent=g.t+8*HOUR;s.resolved=(s.resolved||0)+1;
 report(g,site,'Ersatzprozess freigegeben. Die Produktion läuft planmäßig.');return true;
}
function studioTick(g,site,dt=0){
 studioIncident(g,site);
 const s=site.studio,a=s?.active;
 if(a&&typeof Career!=='undefined'&&Career.disasterBlocked(site,'preflight')){a.end+=dt;return;}
 if(!a||g.t<a.end)return;
 const row=STUDIO_CASES.find(r=>r.id===a.id),late=a.end>a.deadline;
 const pay=Math.round(row.fee*(late?.65:1)*careerStudioBonus('pay'));
 book(g,'orderRevenue',pay,site);s.completed++;if(late)s.late++;
 s.history.unshift({id:row.id,pay,late});s.history=s.history.slice(0,9);s.active=null;
 report(g,site,row.title+' · '+pay+' €'+(late?' mit Terminabzug.':' fristgerecht abgenommen.'));
}
function studioTrain(g,site,key){
 const s=studioState(site);if(!Object.hasOwn(STUDIO_TRACKS,key))return false;
 const level=s.skills[key],price=300*(level+1);
 if(level>=3||g.cash<price||s.completed<level*2)return false;
 book(g,'prepress',-price,site);s.skills[key]++;return true;
}
function studioFactor(site,action,time){
 for(const [key,track] of Object.entries(STUDIO_TRACKS))if(track[2].includes(action))return (1-(site.studio?.skills[key]||0)*.1)*(site.studio?.slowUntil>time?1.25:1)*careerStudioBonus(action)*(typeof Career==='undefined'?1:Career.disasterFactor('studio',site));
 return 1;
}
const careerLabels={production:['Produktion','Production'],finance:['Finanzen','Finance'],management:['Betriebsleitung','Management'],prepress:['Druckvorstufe','Prepress']};
const careerText=(de,en)=>Career.language()==='en'?en:de;
function careerMeter(value,target,label){
 const pct=Math.max(0,Math.min(100,target?100*value/target:0));
 return '<progress class="career-meter" max="100" value="'+pct.toFixed(2)+'" aria-label="'+safe(label)+'"></progress>';
}
function careerTree(d,groups,compact=false){
 const t=careerText;
 return '<div class="career-tree" data-no-translate>'+groups.map(group=>{
 const skills=d.skills.filter(a=>a.group===group&&!a.advanced).sort((a,b)=>a.depth-b.depth),maxDepth=Math.max(...skills.map(a=>a.depth));
 return (compact?'<details class="card stack career-track" data-keep="career-track-'+group+'"><summary><strong>'+t(...careerLabels[group])+'</strong> · '+skills.reduce((n,a)=>n+a.rank,0)+'/'+skills.length*5+' · '+skills.filter(a=>a.enabled).length+' '+t('verfügbar','available')+'</summary>':'<section class="card stack career-track"><div class="card-title"><h3>'+t(...careerLabels[group])+'</h3>'+pill(skills.reduce((n,a)=>n+a.rank,0)+'/'+skills.length*5)+'</div>')+Array.from({length:maxDepth+1},(_,depth)=>'<div class="career-tier"><small>'+t('Talentstufe ','Talent tier ')+(depth+1)+'</small>'+skills.filter(a=>a.depth===depth).map(a=>{
 const prior=d.skills.find(x=>x.key===a.prior),locked=prior&&prior.rank<a.required,full=a.rank===a.maxRank;
 return '<div class="career-node '+(a.owned?'career-owned':'')+(full?' career-master':'')+'"><div class="card-title"><strong>'+safe(a.label)+'</strong>'+pill(t('Rang ','Rank ')+a.rank+'/'+a.maxRank)+'</div><div class="career-pips" aria-hidden="true">'+Array.from({length:a.maxRank},(_,k)=>'<i class="'+(k<a.rank?'filled':'')+'"></i>').join('')+'</div><small>'+t('Grundwirkung: ','Base effect: ')+safe(a.effect)+'</small>'+((a.owned||a.enabled)?'<small>'+t('Talentwirkung ','Talent effect ')+a.strength.toFixed(2)+'×'+(!full?' → '+a.nextStrength.toFixed(2)+'×':'')+'</small>':'')+(a.link?'<small><strong>'+t('Verbundtalent','Linked talent')+'</strong> · '+a.link.parents.map(id=>safe(d.skills.find(skill=>skill.key===id).label)).join(' + ')+' · '+t('je Rang ','each rank ')+a.required+'</small><small>'+t('Aktuell: ','Current: ')+a.link.percent+' % '+safe(a.link.unit)+' · '+t('Fokusbonus ','Focus bonus ')+(a.link.boosted?t('aktiv','active'):t('inaktiv','inactive'))+'</small>':'')+(locked&&!full&&!a.link?'<small>'+t('Benötigt: ','Requires: ')+safe(prior.label)+' · '+t('Rang ','Rank ')+a.required+'</small>':'')+button('director-skill',a.key,full?t('Gemeistert','Mastered'):t(a.owned?'Rang steigern':'Freischalten',a.owned?'Upgrade rank':'Unlock')+' · '+a.cost+' SP',{disabled:!a.enabled,primary:a.enabled})+'</div>';
 }).join('')+'</div>').join('')+(compact?'</details>':'</section>');
 }).join('')+'</div>';
}
function careerTrophies(d){
 const t=careerText;
 const labels={studioPay:t('Studiohonorar','Studio fees'),incidentCost:t('Störungskosten','Incident costs'),studioSpeed:t('Vorstufenzeit','Prepress time'),sales:t('Auftragsumsatz','Order revenue'),quality:t('Qualitätsrisiko','Quality risk'),capacity:t('Kapazität','Capacity')};
 function trophy(a){const m=a.progress,c=a.challenge;return '<article class="card stack career-trophy '+(a.earned?'career-owned':'')+'"><div class="card-title"><strong>'+safe(a.label)+'</strong>'+pill(a.earned?t('Erreicht','Earned'):m?['','I','II','III'][m.tier]:t('Offen','Locked'))+'</div><small>'+safe(a.goal)+'</small>'+(c?'<small>'+t('Talentrang','Talent rank')+' '+Math.min(c.rank,c.neededRank)+'/'+c.neededRank+' · '+Math.min(c.value,c.target)+'/'+c.target+' '+safe(c.metric)+'</small>':'')+(m?careerMeter(m.value,m.target,a.label)+'<small>'+Math.min(m.value,m.target)+' / '+m.target+'</small>':'')+(a.reward?'<small>'+t('Dauerbonus: ','Permanent bonus: ')+(['incidentCost','studioSpeed','quality'].includes(a.reward[0])?'−':'+')+Math.round(a.reward[1]*100)+' % '+labels[a.reward[0]]+'</small>':'')+'</article>'}
 const challenges=d.trophies.filter(a=>a.key.startsWith('challenge-'));
 const classics=d.trophies.filter(a=>!a.progress&&!a.key.startsWith('challenge-')&&!a.key.startsWith('industry-')&&!a.key.startsWith('legend-'));const legendary=d.trophies.filter(a=>a.key.startsWith('legend-'));const industry=d.trophies.filter(a=>a.key.startsWith('industry-'));
 const families=[...new Set(d.trophies.filter(a=>a.progress).map(a=>a.progress.family))];
 const section=(id,label,items)=>'<details class="card" data-keep="trophies-'+id+'"><summary>'+safe(label)+' · '+items.filter(a=>a.earned).length+'/'+items.length+'</summary><div class="career-tree">'+items.map(trophy).join('')+'</div></details>';return '<div class="stack" data-no-translate>'+section('linked',t('Verbundprüfungen','Linked challenges'),challenges)+families.map(f=>{const items=d.trophies.filter(a=>a.progress?.family===f);return section(f,items[0].label.replace(/ I$/,''),items)}).join('')+section('legendary',t('Legendäre Meisterprüfungen','Legendary mastery trials'),legendary)+section('industry',t('Industrie & Erweiterungen','Industry & expansions'),industry)+'<details class="card" data-keep="career-legacy-trophies"><summary>'+t('Klassische Erfolge','Classic achievements')+' · '+classics.filter(a=>a.earned).length+'/'+classics.length+'</summary><div class="career-tree">'+classics.map(trophy).join('')+'</div></details></div>';
}
function careerHUD(){
 const t=careerText,d=Career.progress(),n=d.next;
 return '<section class="career-hud" data-no-translate><div class="career-level"><strong>'+d.level+'</strong><small>'+t('Stufe','Level')+'</small></div><div class="career-xp"><div class="career-line"><strong>'+(d.focusName?safe(d.focusName):t('Unternehmerkarriere','Entrepreneur career'))+'</strong><small>'+d.xp+' XP</small></div>'+careerMeter(d.levelXP,d.levelTarget,t('Fortschritt zur nächsten Stufe','Progress to next level'))+'<small>'+d.levelXP+' / '+d.levelTarget+' XP · '+d.ranks+'/'+d.maxRanks+' '+t('Talentränge','talent ranks')+'</small></div><div class="career-next">'+(n?'<small>'+t('Nächste Meisterschaft','Next mastery')+' · '+safe(n.metric)+'</small>'+careerMeter(n.value,n.target,n.metric)+'<small>'+Math.min(n.value,n.target)+' / '+n.target+'</small>':'<small>'+t('Alle Meisterschaften erreicht','All masteries earned')+'</small>')+'</div><div class="career-buttons">'+button('tab','career',d.points+' SP · '+t('Talente','Talents'),{primary:d.points>0})+button('tab','career',d.earned+'/'+d.trophies+' '+t('Trophäen','Trophies'))+'</div></section>';
}
function careerShortcut(site){
 const t=careerText;
 const stages=['preflight','proof','ctp','approval'];const factor=stages.reduce((n,k)=>n+studioFactor(site,k,g.t),0)/stages.length;
 return '<div class="bench-team career-shortcut" data-no-translate>'+button('tab','career',t('Talente & Trophäen','Talents & trophies'),{css:'small subtle'})+button('tab','studio',t('Vorstufe','Prepress')+' '+Math.round(factor*100)+' % '+t('Zeit','time'),{css:'small subtle'})+'</div>';
}
function careerOverview(d){
 const t=careerText,q=Career.progress();
 return '<section class="card career-overview" data-no-translate><div class="stats">'+stat(t('Karrierestufe','Career level'),String(q.level))+stat(t('Freie Skillpunkte','Available skill points'),String(d.points))+stat(t('Talentränge','Talent ranks'),q.ranks+'/'+q.maxRanks)+stat(t('Trophäen','Trophies'),q.earned+'/'+q.trophies)+'</div><div class="inline">'+button('tab','career',t('Talentbaum & Meisterschaften','Talent tree & masteries'))+button('tab','director',t('Betriebsleitung','Management'))+button('tab','studio',t('Vorstufenstudio','Prepress studio'))+button('tab','desk',t('Aufträge','Orders'))+'</div></section>';
}
function careerFocusPanel(d){
 const t=careerText;
 const cards=d.focuses.map(f=>{
  const ranks=f.pair.map(id=>d.skills.find(a=>a.key===id))
   .map(a=>safe(a.label)+' · '+a.rank+'/'+a.maxRank).join('<br>');
  return '<section class="card stack'+(f.active?' career-owned':'')+'"><strong>'+safe(f.name)+'</strong><span>'+safe(f.effect)+'</span><small>'+ranks+'</small>'+
   button('director-focus',f.id,f.active?t('Aktiv','Active'):f.available?t('Aktivieren','Activate'):t('Gesperrt','Locked'),{disabled:f.active||!f.available,primary:f.available&&!f.active})+'</section>';
 });
 return '<article class="card stack"><h3>'+t('Spezialisierung','Specialisation')+'</h3><p>'+t('Kaufe in beiden angegebenen Talenten mindestens Rang 1. Dann kannst du diesen Schwerpunkt aktivieren. Ein Schwerpunkt wirkt zur Zeit. Der Wechsel ist kostenlos.','Buy at least one rank in each listed talent to unlock its focus. One focus can be active at a time. Switching is free.')+'</p><div class="career-tree">'+cards.join('')+'</div></article>';
}
function legendaryTree(d){
 const t=careerText;
 return '<section class="card stack legendary-tree" data-no-translate><h3>'+t('Meisterpfade & Schlüsseltalente','Mastery paths & keystones')+'</h3><p>'+t('Acht verzweigte Meisterpfade. Vier passive Talente je Pfad, danach ein Schlüsseltalent mit zwei Voraussetzungen. Nur ein Schlüsseltalent wirkt gleichzeitig. Wechsel frühestens nach drei Spieltagen.','Eight branching mastery paths. Four passives per path followed by a two-prerequisite keystone. Only one keystone works at a time; switching after three game days.')+'</p><div class="legend-paths">'+d.advanced.map(path=>{
 const skills=path.ids.map(k=>d.skills.find(a=>a.key===k));
 return '<details class="card legend-path" data-keep="legend-'+path.id+'"><summary><strong>'+safe(path.name)+'</strong> · '+skills.reduce((v,a)=>v+a.rank,0)+'/25'+(path.active?' · '+t('AKTIV','ACTIVE'):'')+'</summary><div class="legend-nodes">'+skills.map((a,i)=>'<div class="career-node legend-node '+(a.owned?'career-owned':'')+(a.rank===5?' career-master':'')+(i===4?' legend-keystone':'')+'"><div class="card-title"><strong>'+safe(a.label)+'</strong>'+pill(a.rank+'/5')+'</div><div class="career-pips" aria-hidden="true">'+Array.from({length:5},(_,k)=>'<i class="'+(k<a.rank?'filled':'')+'"></i>').join('')+'</div><small>'+safe(a.effect)+'</small><small>'+t('Benötigt: ','Requires: ')+a.advanced.parents.map(k=>safe(d.skills.find(s=>s.key===k).label)).join(' + ')+' · '+t('Rang ','Rank ')+a.required+'</small><small>'+t('Wirkung: ','Effect: ')+a.strength.toFixed(2)+'×'+(a.rank<5?' → '+a.nextStrength.toFixed(2)+'×':'')+'</small>'+button('director-skill',a.key,a.rank===5?t('Gemeistert','Mastered'):t('Investieren','Invest')+' · '+a.cost+' SP',{disabled:!a.enabled,primary:a.enabled})+(i===4?button('director-keystone',a.key,path.active?t('Aktiv','Active'):t('Schlüsseltalent aktivieren','Activate keystone'),{disabled:path.active||!path.ready,primary:path.ready&&!path.active}):'')+'</div>').join('')+'</div><small>'+t('Praxisziel: ','Practice target: ')+path.value+' '+safe(path.metric)+' · '+path.goals.join(' / ')+'</small>'+careerMeter(path.value,path.goals[2],path.metric)+'</details>'
 }).join('')+'</div></section>'
}
function renderCareer(){
 const t=careerText,d=Career.brief(),p=Career.progress();
 const avail=d.skills.filter(a=>a.enabled).sort((a,b)=>a.cost-b.cost||a.depth-b.depth).slice(0,4);
 const summary='<section class="card stack career-summary"><h3>'+t('Dein Fortschritt','Your progression')+'</h3>'+careerMeter(p.levelXP,p.levelTarget,t('Fortschritt','Progress'))+'<div class="stats">'+stat(t('Bis zur nächsten Stufe','To next level'),(p.levelTarget-p.levelXP)+' XP')+stat(t('Ausgegebene Skillpunkte','Spent skill points'),p.spent+'/'+p.totalCost)+stat(t('Stufen-Kapazitätsbonus','Level capacity bonus'),'+'+Math.round(p.levelPerk*100)+' %')+stat(t('Nächster Stufenbonus','Next level bonus'),p.nextPerk||t('Maximum','Maximum'))+'</div><details data-keep="career-xp-sources"><summary>'+t('XP-Herkunft','XP sources')+'</summary><div class="stats">'+Object.entries(p.xpSources).map(([k,v])=>stat(({orders:t('Aufträge','Orders'),studio:t('Studio','Studio'),management:t('Management','Management'),projects:t('Projekte','Projects'),legacy:t('Altbestand','Legacy')})[k],v+' XP')).join('')+'</div></details><p>'+t('Bezahlte Aufträge bringen XP nach Auftragswert, Umfang, Termintreue und Marge. Alle fünf Stufen steigt die Kapazität um 1 %, maximal 5 %.','Paid jobs grant XP based on value, complexity, timeliness and margin. Every five levels adds 1% capacity, up to 5%.')+'</p><h4>'+t('Jetzt verfügbar','Available now')+'</h4>'+(avail.length?'<div class="career-quick">'+avail.map(a=>button('director-skill',a.key,a.label+' · '+a.cost+' SP',{primary:true})).join('')+'</div>':'<p class="muted">'+t('Sammle XP oder erfülle die Voraussetzungen.','Earn XP or meet the prerequisites.')+'</p>')+'</section>';
 return '<div class="stack" data-no-translate>'+careerOverview(d)+summary+'<details class="card stack" data-keep="career-focus"><summary>'+t('Spezialisierung','Specialisation')+'</summary>'+careerFocusPanel(d)+'</details><article class="card stack"><h3>'+t('Talentbaum','Talent tree')+'</h3><p class="muted">'+t('Je 100 XP erhältst du einen Skillpunkt. Jeder Skill hat fünf Ränge. Folgeränge kosten mehr Punkte und benötigen höhere Vorgängerränge. Rang 1 liefert die Grundwirkung, weitere Ränge jeweils 15 % davon.','Earn one skill point per 100 XP. Each talent has five ranks. Higher ranks cost more points and require higher prerequisite ranks. Rank 1 grants the base effect; each further rank adds 15% of that effect.')+'</p>'+'<p>'+t('Verbundtalente kombinieren zwei Fachgebiete. Beide Vorgängertalente müssen den gewünschten Rang erreicht haben. Der passende Schwerpunkt verstärkt die Wirkung um 50 %.','Linked talents combine two disciplines. Both prerequisite talents must reach the rank you want to buy. A matching focus boosts the effect by 50%.')+'</p>'+careerTree(d,['production','finance','management','prepress'],true)+'</article>'+legendaryTree(d)+'<article class="card stack"><h3>'+t('Meisterschaften & Trophäen','Masteries & trophies')+'</h3><p class="muted">'+t('Meisterschaften haben drei Stufen und gewähren einmalige dauerhafte Boni.','Masteries have three tiers and grant permanent, one-time bonuses.')+'</p>'+careerTrophies(d)+'</article></div>';
}
function renderStudio(site){
 const s=studioState(site),row=studioRow(g,site),a=s.active,d=Career.brief();
 const card=(title,body)=>'<article class="card stack"><h3>'+title+'</h3>'+body+'</article>';
 const route=a?'<p>'+row.routes[a.route]+' · noch '+timeLeft(a.end-g.t)+'</p>':
 '<p>Honorar '+money(Math.round(row.fee*careerStudioBonus('pay')))+' · Frist '+(s.completed%3===2?'2½':'4')+' Spielstunden · 35 % Abzug bei Verspätung.</p>'+row.routes.map((label,i)=>button('studio-start',i,label+' · '+(i?'55 €':'145 €')+' / '+studioDuration(s,row,i,g,site).toFixed(1)+' h',{disabled:g.cash<(i?55:145)})).join('');
 const issue=s.event?card(STUDIO_EVENTS[s.event.id][0],'<p>Reaktionsfrist '+timeLeft(s.event.until-g.t)+'</p>'+button('studio-event','',STUDIO_EVENTS[s.event.id][1]+' · '+money(studioCost(s.event)))):'';
 return '<div class="stack">'+careerOverview(d)+issue+card(row.title,'<p>'+row.brief+'</p>'+route)+
 '<div class="cards">'+Object.entries(STUDIO_TRACKS).map(([key,[name,effect]])=>{
 const n=s.skills[key];return card(name,'<p>Stufe '+n+'/3 · '+effect+' je Stufe 10 % schneller.</p>'+button('studio-train',key,n===3?'Voll ausgebildet':'Schulen · '+money(300*(n+1))+' · '+(2*n)+' abgeschlossene Projekte',{disabled:n>=3||g.cash<300*(n+1)||s.completed<2*n}));
 }).join('')+'</div>'+card('Fähigkeiten',careerTree(d,['prepress']))+card('Projektjournal',s.history.map(x=>'<p>'+STUDIO_CASES.find(r=>r.id===x.id).title+' · '+money(x.pay)+(x.late?' · verspätet':' · fristgerecht')+'</p>').join('')||'<p>Noch kein Projekt abgeschlossen.</p>')+'</div>';
}

function industryPanels(d,only='all'){
 const e=d.expansion,t=careerText;if(!e)return '';
 const action=keys=>'<div class="inline">'+e.actions.filter(a=>keys.includes(a.key)).map(a=>button('director-industry',a.key,a.label,{disabled:!a.enabled})).join('')+'</div>';
 const card=(id,title,body)=>'<article class="card stack industry-'+id+'" data-no-translate><h3>'+title+'</h3>'+body+'</article>';
 const active=until=>until>=d.day?t('Bis Tag ','Until day ')+until:t('Inaktiv','Inactive');
 const pct=v=>(Math.round((v-1)*1000)/10)+' %';
 const panels={
 balance:card('balance',t('Auswirkungen auf den Betrieb','Operational effects'),'<div class="stats">'+stat(t('Kapazität durch Erweiterungen','Expansion capacity'),pct(e.capacityFactor))+stat(t('Preflight-Zeit','Preflight time'),pct(e.preflightFactor))+stat(t('Rüstzeit','Setup time'),pct(e.makeReadyFactor))+stat(t('Materialfaktor der Add-ons','Expansion material factor'),pct(e.materialFactor))+stat(t('Transportkosten','Freight cost'),pct(e.freightFactor))+stat(t('Transportzeit','Transit time'),pct(e.travelFactor))+'</div>'),
 finance:card('finance',t('Firmenkreditkarte & Liquidität','Company card & liquidity'),'<div class="stats">'+stat(t('Kartenstufe','Card tier'),['–','Classic','Gold','Platinum'][e.cardTier])+stat(t('Kartenrahmen','Card limit'),money(e.cardLimit))+stat(t('Offener Saldo','Outstanding balance'),money(e.cardBalance))+stat(t('Fälligkeit','Due day'),e.cardDue||'–')+stat(t('Bonität','Credit rating'),e.score+'/100')+stat(t('Materialfinanzierung','Material funding'),e.cardOn?t('Aktiv','Active'):t('Gesperrt','Frozen'))+'</div><p>'+t('Nur virtuelles Spielgeld. Materialkäufe werden einmal als Aufwand gebucht. Nach 30 Tagen werden überfällige Salden täglich verzinst.','Virtual game money only. Materials are expensed once. Overdue balances accrue daily interest after 30 days.')+'</p>'+action(['card-upgrade','card-toggle','card-pay','card-part'])),
 team:card('team',t('Kollegialität & Mentoring','Collegiality & mentoring'),'<div class="stats">'+stat(t('Teamgespräche','Team meetings'),e.meetings)+stat(t('Mentoring','Mentoring'),e.mentors)+'</div>'+action(['team','mentor'])+e.staff.map(p=>'<p>'+safe(p.name||String(p.id))+' · '+safe(p.role)+' · '+t('Praxis ','Proficiency ')+p.skill+'</p>').join('')),
 digital:card('digital',t('Digitalisierungsprojekte','Digitalisation projects'),'<div class="stats">'+stat(t('Abgeschlossen','Completed'),e.digital+'/6')+stat(t('Investiert','Invested'),money(e.invested))+stat(t('Go-live','Go-live'),e.projectDue?t('Tag ','Day ')+e.projectDue:'–')+'</div>'+e.projects.map(p=>'<p>'+safe(p.name)+' · '+(p.status==='done'?t('Abgeschlossen','Complete'):p.status==='active'?t('In Arbeit','In progress'):t('Offen','Pending'))+'</p>').join('')+stat(t('Projektverzögerungen','Project delays'),e.projectFailures)+stat(t('Rollout abgesichert','Rollout mitigated'),e.projectReserve?t('Ja','Yes'):t('Nein','No'))+action(['project','project-mitigate'])),
 market:card('market',t('Lieferanten & Wettbewerb','Suppliers & competition'),'<div class="stats">'+stat(t('Liefervertrag','Supply contract'),active(e.contractUntil))+stat(t('Marktoffensive','Market campaign'),active(e.campaignUntil))+'</div>'+action(['contract','campaign'])),
 network:card('network',t('Industrieimperium & Prestige','Industrial empire & prestige'),'<div class="stats">'+stat(t('Netzwerkausbau','Network level'),e.network+'/2')+stat(t('Prestige','Prestige'),e.prestige+'/3')+'</div><p>'+t('Prestige benötigt je Stufe 25 weitere Lieferungen, zwei Digitalprojekte, Kapital und ein Standortnetzwerk.','Each prestige tier requires 25 more deliveries, two digital projects, capital and a site network.')+'</p>'+action(['network','prestige'])),
 events:card('events',t('Betriebsalltag','Factory life'),e.event?'<p><strong>'+safe(e.event.title)+'</strong> · '+t('Frist Tag ','Deadline day ')+e.event.due+'</p>'+action(['event-resolve','event-ignore']):'<p>'+t('Kein offenes Ereignis.','No active event.')+'</p>')
 };return only==='all'?Object.values(panels).join(''):panels[only]||'';
}

function renderDirector(){
 const d=Career.brief();if(!d)return '';
 const card=(title,body)=>'<article class="card stack"><h3>'+title+'</h3>'+body+'</article>';
 const choices=d.actions.map(a=>button('director-ceo',a.key,a.label+(a.cost?' · '+money(a.cost):''),{disabled:!a.enabled})).join('');
 const skills=careerTree(d,['management']);
 const trophies=button('tab','career',careerText('Alle Meisterschaften ansehen','View all masteries'));
 const metrics=card('Betriebsrat und Beirat','<div class="stats">'+d.metrics.map(([label,value])=>stat(label,value)).join('')+'</div><p>'+safe(d.crisis)+'</p>');
 const investments=card('Unternehmen','<div class="inline">'+d.business.map(a=>button('director-biz',a.key,a.label,{disabled:!a.enabled})).join('')+'</div>');
 const journal=card('Chronik',d.events.map(e=>'<p>Tag '+e.day+' · '+safe(e.text)+'</p>').join('')||'<p>Noch keine Entscheidungen.</p>');
 return '<div class="stack">'+careerOverview(d)+livingPanel(findSite())+industryPanels(d)+metrics+investments+journal+card('Geschäftsführung','<div class="stats">'+stat('Firmenkasse',money(d.cash))+stat('Vertrauen Betriebsrat',d.trust+'/100')+stat('Vertrauen Beirat',d.board+'/100')+stat('Betriebskapazität',Math.round(d.rate*100)+' %')+stat('Qualitätslage',Math.round(d.qualityFactor*100)+' %')+stat('Ruf- und Zertifikatsbonus',Math.round(d.brandFactor*100)+' %')+'</div><p class="muted">Die Betriebsleistung beeinflusst Materialeinkauf, Druck, Verarbeitung, Versand und Vorstufenzeit. Prüfqualität und Ruf wirken auf Ausschuss, Auftragswert und Marktverkauf.</p><div class="inline">'+choices+'</div>')+card('Fähigkeiten · '+d.points+' freie Punkte',skills)+card('Trophäen',trophies)+'</div>';
}
