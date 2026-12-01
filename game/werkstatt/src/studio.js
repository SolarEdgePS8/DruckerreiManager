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
];
const STUDIO_TRACKS={
 prepress:['Druckvorstufe','Preflight und Proof', ['preflight','proof','correct']],
 esko:['Esko Automation Engine','Druckformen und Rüsten',['ctp','makeready']],
 azure:['Azure Cloud','Freigaben und Übergaben',['approval','dispatch']]
};
function studioState(site){return site.studio??={skills:{prepress:0,esko:0,azure:0},completed:0,late:0,active:null,history:[]};}
function studioRow(g,site){return STUDIO_CASES[studioState(site).completed%STUDIO_CASES.length];}
function studioStart(g,site,route){
 const s=studioState(site),row=studioRow(g,site);
 if(s.active||![0,1].includes(route))return false;
 const level=s.skills[row.area],cost=route===0?145:55;
 if(g.cash<cost)return false;
 const hours=route===0?1.5:3.3;
 const rush=s.completed%3===2;
 s.active={id:row.id,route,end:g.t+hours*(1-level*.1)*HOUR,deadline:g.t+(rush?2.5:4)*HOUR};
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
 const price=STUDIO_EVENTS[event.id][2];if(g.cash<price)return false;
 book(g,'prepress',-price,site);s.event=null;s.nextEvent=g.t+8*HOUR;
 report(g,site,'Ersatzprozess freigegeben. Die Produktion läuft planmäßig.');return true;
}
function studioTick(g,site){
 studioIncident(g,site);
 const s=site.studio,a=s?.active;
 if(!a||g.t<a.end)return;
 const row=STUDIO_CASES.find(r=>r.id===a.id),late=a.end>a.deadline;
 const pay=Math.round(row.fee*(late?.65:1));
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
 for(const [key,track] of Object.entries(STUDIO_TRACKS))if(track[2].includes(action))return (1-(site.studio?.skills[key]||0)*.1)*(site.studio?.slowUntil>time?1.25:1);
 return 1;
}
function renderStudio(site){
 const s=studioState(site),row=studioRow(g,site),a=s.active;
 const card=(title,body)=>'<article class="card stack"><h3>'+title+'</h3>'+body+'</article>';
 const route=a?'<p>'+row.routes[a.route]+' · noch '+timeLeft(a.end-g.t)+'</p>':
 '<p>Honorar '+money(row.fee)+' · Frist '+(s.completed%3===2?'2½':'4')+' Spielstunden · 35 % Abzug bei Verspätung.</p>'+row.routes.map((label,i)=>button('studio-start',i,label+' · '+(i?'55 € / 3,3 h':'145 € / 1,5 h'),{disabled:g.cash<(i?55:145)})).join('');
 const issue=s.event?card(STUDIO_EVENTS[s.event.id][0],'<p>Reaktionsfrist '+timeLeft(s.event.until-g.t)+'</p>'+button('studio-event','',STUDIO_EVENTS[s.event.id][1]+' · '+money(STUDIO_EVENTS[s.event.id][2]))):'';
 return '<div class="stack">'+issue+card(row.title,'<p>'+row.brief+'</p>'+route)+
 '<div class="cards">'+Object.entries(STUDIO_TRACKS).map(([key,[name,effect]])=>{
 const n=s.skills[key];return card(name,'<p>Stufe '+n+'/3 · '+effect+' je Stufe 10 % schneller.</p>'+button('studio-train',key,n===3?'Voll ausgebildet':'Schulen · '+money(300*(n+1))+' · '+(2*n)+' abgeschlossene Projekte',{disabled:n>=3||g.cash<300*(n+1)||s.completed<2*n}));
 }).join('')+'</div>'+card('Projektjournal',s.history.map(x=>'<p>'+STUDIO_CASES.find(r=>r.id===x.id).title+' · '+money(x.pay)+(x.late?' · verspätet':' · fristgerecht')+'</p>').join('')||'<p>Noch kein Projekt abgeschlossen.</p>')+'</div>';
}

function renderDirector(){
 const d=Career.brief();if(!d)return '';
 const card=(title,body)=>'<article class="card stack"><h3>'+title+'</h3>'+body+'</article>';
 const choices=d.actions.map(a=>button('director-ceo',a.key,a.label+(a.cost?' · '+money(a.cost):''),{disabled:!a.enabled})).join('');
 const skills=d.skills.map(a=>'<div class="stack">'+button('director-skill',a.key,safe(a.label)+(a.owned?' ✓':' · '+a.cost+' SP'),{disabled:!a.enabled})+'<small>'+safe(a.effect)+'</small></div>').join('');
 const trophies=d.trophies.map(a=>'<p><strong>'+(a.earned?'✓ ':'')+safe(a.label)+'</strong> · '+safe(a.goal)+'</p>').join('');
 const metrics=card('Betriebsrat und Beirat','<div class="stats">'+d.metrics.map(([label,value])=>stat(label,value)).join('')+'</div><p>'+safe(d.crisis)+'</p>');
 const investments=card('Unternehmen','<div class="inline">'+d.business.map(a=>button('director-biz',a.key,a.label,{disabled:!a.enabled})).join('')+'</div>');
 const journal=card('Chronik',d.events.map(e=>'<p>Tag '+e.day+' · '+safe(e.text)+'</p>').join('')||'<p>Noch keine Entscheidungen.</p>');
 return '<div class="stack">'+metrics+investments+journal+card('Geschäftsführung','<div class="stats">'+stat('Firmenkasse',money(d.cash))+stat('Vertrauen Betriebsrat',d.trust+'/100')+stat('Vertrauen Beirat',d.board+'/100')+stat('Betriebskapazität',Math.round(d.rate*100)+' %')+stat('Qualitätslage',Math.round(d.qualityFactor*100)+' %')+stat('Ruf- und Zertifikatsbonus',Math.round(d.brandFactor*100)+' %')+'</div><p class="muted">Die Betriebsleistung beeinflusst Materialeinkauf, Druck, Verarbeitung, Versand und Vorstufenzeit. Prüfqualität und Ruf wirken auf Ausschuss, Auftragswert und Marktverkauf.</p><div class="inline">'+choices+'</div>')+card('Fähigkeiten · '+d.points+' freie Punkte','<div class="cards">'+skills+'</div>')+card('Trophäen',trophies)+'</div>';
}
