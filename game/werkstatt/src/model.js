'use strict';

const HOUR = 30;
const SHIFTS={ early:{name:'Frühschicht',hours:'06–14 Uhr',from:6,to:14,factor:1}, late:{name:'Spätschicht',hours:'14–22 Uhr',from:14,to:22,factor:1.12}, night:{name:'Nachtschicht',hours:'22–06 Uhr',from:22,to:6,factor:1.28}, legacy:{name:'Altvertrag',hours:'durchgehend',from:0,to:24,factor:1} };
const ROLES = {
  buy: ['Einkauf', 'Beschaffung'], print: ['Druck', 'Drucktechnik'], finish: ['Weiterverarbeitung', 'Handwerk'],
  ship: ['Versand', 'Logistik'], sales: ['Vertrieb', 'Verkauf'], bench: ['Bereitschaft', ''],
  prepress: ['Druckvorstufe', 'Repro'], quality: ['Qualitätssicherung', 'Qualität'], maintenance:['Betriebstechnik','Technik'], supervisor:['Produktionsleitung','Koordination']
};
const ROLE_KEYS = Object.keys(ROLES).filter(role=>role!=='bench');
const MATERIALS = { paper: ['Bogenpapier', 3.3], adhesive: ['Haftmaterial', 5.6], roll: ['Posterrolle', 9.1], board: ['Karton', 7.8] };
const PRODUCTS = {
  flyer: { name: 'Flyer', material: 'paper', units: 1, route: ['cut'], price: 17, demand: 11 },
  brochure: { name: 'Broschüren', material: 'paper', units: 2, route: ['cut', 'fold'], price: 38, demand: 7 },
  sticker: { name: 'Sticker', material: 'adhesive', units: 1, route: ['die'], price: 31, demand: 8 },
  poster: { name: 'Poster', material: 'roll', units: 1, route: ['cut'], price: 47, demand: 7 },
  label: { name: 'Rollenetiketten', material: 'adhesive', units: 1, route: ['die'], price: 37, demand: 10 },
  carton: { name: 'Faltschachteln', material: 'board', units: 1, route: ['die', 'fold'], price: 57, demand: 6 }
};
const PRESSES = {
  toner: { name: 'Toner D120', method: 'Digitaldruck · Trockentoner', price: 140, products: ['flyer','brochure','sticker'], batch: 1, time: 4.2, setup: 1, cost: 1.1, note: 'Schnell eingerichtet. Gut für Kleinauflagen und Produktwechsel.', color: '#65919b' },
  tonerPro: { name: 'Toner D450', method: 'Digitaldruck · Trockentoner', price: 410, products: ['flyer','brochure','sticker'], batch: 2, time: 5.1, setup: 1.5, cost: 1.75, note: 'Zwei Paletten pro Durchlauf. Flexibel bei wechselnden Aufträgen.', color: '#739dc0' },
  offset: { name: 'Offset B740', method: 'Bogenoffset', price: 670, products: ['flyer','brochure','carton'], batch: 4, time: 7.5, setup: 10, cost: 2.2, note: 'Niedrige Stückkosten bei längeren Serien. Jeder Wechsel braucht Rüstzeit.', color: '#5b9b7e' },
  inkjet: { name: 'Inkjet W160', method: 'Großformat-Tintenstrahl', price: 540, products: ['poster'], batch: 2, time: 7, setup: 4, cost: 3.8, note: 'Druckt großformatige Poster von der Rolle.', color: '#be845d' },
  flexo: { name: 'Flexo F08', method: 'Schmalbahn-Flexodruck', price: 850, products: ['label','sticker'], batch: 5, time: 9, setup: 13, cost: 3.1, note: 'Hoher Durchsatz für selbstklebende Etiketten und Sticker.', color: '#a17daa' }
};
const PRESS_TECH={
  toner:{units:4,unitLabel:'Toner-Farbwerke',inkLabel:'CMYK',duplexLabel:'Automatischer Duplex',duplex:'auto',width:330,length:488,format:'Bogen bis 330 × 488 mm'},
  tonerPro:{units:5,unitLabel:'Toner-Farbwerke',inkLabel:'CMYK + Weiß',duplexLabel:'Automatischer Duplex (CMYK)',duplex:'auto',white:true,width:330,length:488,format:'Bogen bis 330 × 488 mm'},
  offset:{units:4,unitLabel:'Offset-Druckwerke',inkLabel:'Bis zu 4 Farben je Seite',duplexLabel:'Widerdruck im zweiten Durchgang',duplex:'second-pass',width:530,length:740,format:'Bogen bis 530 × 740 mm'},
  inkjet:{units:4,unitLabel:'Tintenkanäle',inkLabel:'CMYK',duplexLabel:'Einseitiger Rollendruck',duplex:'none',roll:true,width:1626,format:'Rolle bis 1.626 mm'},
  flexo:{units:8,unitLabel:'Flexo-Druckwerke',inkLabel:'CMYK, Deckweiß, Sonderfarben',duplexLabel:'Einseitiger Bahndruck',duplex:'none',white:true,spot:true,roll:true,width:330,format:'Bahn bis 330 mm'}
};
const FINISH = {
  cut: { name: 'Planschneider', price: 125, time: 3.15, batch: 3, cost: .7, verb: 'Schneiden' },
  fold: { name: 'Falzmaschine', price: 245, time: 4.4, batch: 3, cost: 1, verb: 'Falzen' },
  die: { name: 'Stanze', price: 285, time: 4.9, batch: 3, cost: 1.25, verb: 'Stanzen' }
};
const REGIONS = {
  hafen: { name: 'Hafenquartier', district: 'Gewerbehof', price: 12600, permit: ['Hafenbetriebszulassung',380], fixed: 4, raw: 25, goods: 20, quote: 1, market: 1, focus: ['flyer','brochure'], color: '#69c5df', x: 20, y: 60, info: 'Günstiger Einstieg mit solider Nachfrage nach Kleindrucksachen.' },
  mitte: { name: 'Stadtmitte', district: 'Ladenatelier', price: 17200, permit: ['Nutzungsänderung',850], quiet: [21,7], fixed: 20, raw: 18, goods: 18, quote: 1.13, market: 1.18, focus: ['poster','brochure'], color: '#f1bb6e', x: 51, y: 36, info: 'Höhere Preise und gute Nachfrage nach Postern und Broschüren. Enge Lagerfläche.' },
  west: { name: 'Westpark', district: 'Gewerbepark', price: 20500, permit: ['Schallschutzabnahme',640], quiet: [23,6], fixed: 13, raw: 42, goods: 35, quote: .96, market: 1.02, focus: ['sticker','flyer'], color: '#a1d49a', x: 39, y: 75, info: 'Geräumige Halle für Serienproduktion und Vorräte.' },
  nord: { name: 'Nordring', district: 'Industriehof', price: 26500, permit: ['Industrie-Betriebsfreigabe',1350], fixed: 16, raw: 58, goods: 45, quote: .86, market: .94, focus: ['label','carton'], color: '#d0b1f1', x: 71, y: 20, info: 'Günstige Materialpreise und Nachfrage nach Etiketten und Verpackungen.' },
  sued: { name: 'Südterminal', district: 'Logistikhub', price: 36800, permit: ['Rampen- und Zufahrtsabnahme',1900], fixed: 20, raw: 78, goods: 67, quote: .93, market: 1.12, focus: ['label','poster'], color: '#f0a28e', x: 80, y: 64, info: 'Viel Platz für fertige Ware und Zugang zu einem zweiten Großkundenmarkt.' }
};
const CANDIDATES = [
  ['Mina Vogel', 'Rauchpause', [2,4,2,2,1], 1, 9, 28, 0], ['Emil Roth','Rollwagenrunde',[2,1,2,4,1],1,8,25,1],
  ['Aylin Koch','Kaffeepause',[4,1,2,1,2],1,8,24,2], ['Kira Falk','Papierflieger',[1,2,4,2,1],1,8,27,3],
  ['Sam Klein','Privatanruf',[2,1,1,2,5],2,13,55,4], ['Lena Wolf','Heimlicher Schluck',[2,5,4,2,1],3,19,108,5],
  ['Noah Haas','Sortierfimmel',[4,2,2,5,1],3,18,98,6]
];
const FIRST_NAMES = ['Toni','Nika','Romy','Kim','Juri','Milo','Ada','Lio','Jana','Fritz','Robin','Nora','Tessa','Can'];
const LAST_NAMES = ['Faber','Novak','Lenz','Engel','Brandt','Seidel','Nguyen','Demir','Blum','Pohl','Singer'];
const HABITS = [
  ['Rauchpause überzogen','Draußen glimmt noch eine.','yard',0,6], ['Rollwagenrunde','Die Kurve nehme ich locker!', 'yard',0,5],
  ['Kaffeepause überzogen','Nur noch schnell einen Kaffee.', 'break',0,5], ['Papierflieger gebaut','Der fliegt bis zum Versand!', 'break',.22,5],
  ['Privatgespräch','Nee, ich bin gerade ganz frei.', 'break',.25,6], ['Heimlich Alkohol getrunken','Das merkt doch keiner …', 'lockers',.13,8],
  ['Falsch sortiert','Nach Farbe sieht es besser aus.', 'warehouse',.3,6]
];
const MOODS={calm:'Gelassen',proud:'Stolz',relieved:'Erleichtert',annoyed:'Genervt',worried:'Besorgt',playful:'Albern',embarrassed:'Verlegen'};
const CREW_TOPICS={
  buy:['die Materialliste','die Anlieferung','den Lieferschein','die nächste Rolle','die reservierten Bogen'],
  print:['den ersten Gutbogen','das Register','den Anleger','den Probedruck','den letzten Stapel'],
  finish:['den Falz','die Schnittkante','den Anschlag','die Rillung','den Einzug'],
  ship:['die Packliste','den Warenausgang','die Abholung','das Versandetikett','die Staffelung der Paletten'],
  prepress:['den Anschnitt','die Ausgabevorschau','die Freigabe','die Separationen','die aktuelle PDF-Version'],
  quality:['die Stichprobe','den Passer','die Farbwerte','den Schnitt','die Abweichung'],
  warehouse:['den Lagerplatz','das Chargenschild','die letzte Palette','die Reservierung','den Wareneingang'],
  maintenance:['die Störmeldung','die Wartungsliste','den Probelauf','den Zustand der Rollen','die Rückmeldung der Maschine'],
  sales:['die Lieferzusage','die Auflage','das Angebot','den Abholtermin','die Kundenfreigabe'],
  supervisor:['die Reihenfolge','die Schichtübergabe','den Engpass','die Maschinenbelegung','den nächsten Wechsel']
};
const CREW_DICTION={
  calm:['Ich schaue mir {topic} noch einmal an. Danach kann die nächste Schicht übernehmen.',
    'Können wir {topic} kurz abgleichen? In Ruhe geht das schneller als zweimal.',
    'Ich lege {topic} für die Übergabe bereit. Dann muss morgen niemand raten.',
    'Lass uns {topic} zuerst erledigen. Alles andere ist gerade weniger dringend.',
    'Ich war schon bei {topic}. Wenn du da weiterarbeitest, sag kurz Bescheid.'],
  proud:['Bei {topic} musste ich diesmal kaum nachfragen. Letzte Woche sah das noch anders aus.',
    'Ich habe {topic} allein hinbekommen. Den Ablauf merke ich mir fürs nächste Mal.',
    'Schau dir {topic} an. Genau so wollte ich das am Ende der Schicht sehen.',
    'Für {topic} hat sich die Übung endlich ausgezahlt. Ich kann dir später zeigen, wie ich es gemacht habe.'],
  relieved:['Ich hatte bei {topic} mit mehr Ärger gerechnet. Jetzt kann ich wieder in Ruhe arbeiten.',
    'Gut, dass {topic} geklärt ist. Ich hatte schon einen zweiten Anlauf eingeplant.',
    'Seit {topic} geklärt ist, fühlt sich der Rest der Schicht halb so eng an.',
    'Bei {topic} hat sich das Nachfragen gelohnt. Eine Überraschung weniger für die Übergabe.'],
  annoyed:['Schon wieder {topic}. Ich möchte die Ursache finden, bevor wir denselben Schritt noch einmal machen.',
    'Für {topic} brauche ich jetzt fünf ruhige Minuten. Drei Leute mit drei Ideen helfen mir gerade wenig.',
    'Ich habe {topic} vorhin schon aufgeschrieben. Wo ist der Zettel aus der Übergabe hin?',
    'Bei {topic} bringt mehr Tempo heute gar nichts. Erst klären wir, was hängen geblieben ist.'],
  worried:['Über {topic} möchte ich noch mal reden. Wir haben weniger Luft, als der Plan vermuten lässt.',
    'Ich bin mir bei {topic} unsicher. Kann jemand kurz mit draufschauen, bevor wir weitermachen?',
    'Wenn {topic} noch länger offen bleibt, wird die Übergabe knapp.',
    'Bitte behalt {topic} im Blick. Das ist genau die Sorte Kleinigkeit, die später Zeit kostet.'],
  playful:['Wenn {topic} heute noch eine Ehrenrunde dreht, stelle ich dafür einen Pokal ins Lager.',
    'Ich wollte {topic} eine Pause gönnen. Der Schichtplan hatte offenbar andere Ideen.',
    'Für {topic} reserviere ich feierlich den besten Platz. Also den, auf dem gerade nichts steht.',
    'Wenn jemand nach {topic} fragt: Ich war sachlich, konzentriert und höchstens mittelmäßig albern.'],
  embarrassed:['Bei {topic} war ich etwas voreilig. Ich gehe es noch mal in der richtigen Reihenfolge durch.',
    'Ich habe {topic} unterschätzt. Beim nächsten Mal frage ich früher nach.',
    'Über {topic} reden wir am liebsten noch einmal zu zweit. Ich glaube, da ist mir etwas durchgerutscht.',
    'Ich kümmere mich jetzt um {topic}. Danach sage ich der nächsten Schicht, was ich anders machen würde.']
};
const CREW_REPLIES={
  calm:['Gern. Ich bleibe kurz hier, bis wir uns einig sind.','Passt. Ich merke es für die Übergabe vor.','Sag mir, wo ich übernehmen soll.','Ich prüfe erst den Stand. Dann sprechen wir weiter.'],
  proud:['Dann zeigst du mir das nachher. Das spart mir morgen einen Versuch.','Hast du dir die Reihenfolge notiert? Die will ich mir abschauen.','Das hat man gemerkt. Heute ging es deutlich ruhiger.','Gut gemacht. Lass uns das beim nächsten Auftrag wieder so versuchen.'],
  relieved:['Dann ist der Knoten endlich raus. Ich gebe der Schicht Bescheid.','Gut. Ich hatte mir den Rest vom Nachmittag schon anders vorgestellt.','Das hört sich nach einer Übergabe ohne Zusatzrunde an.','Prima. Ich bleibe trotzdem noch kurz in Rufweite.'],
  annoyed:['Verstanden. Ich halte dir kurz den Rücken frei.','Ich schaue in die Übergabe. Vielleicht steht da, wo es schiefging.','Ich kläre zuerst, wer zuletzt dran war.','Gib mir ein Zeichen, wenn du einen zweiten Blick brauchst.'],
  worried:['Wir schauen gemeinsam hin. Lieber jetzt als kurz vor der Abholung.','Ich hole die Auftragskarte, dann vergleichen wir den Plan.','Ich prüfe, was sich gefahrlos vorziehen lässt.','Sag der Leitung lieber früh Bescheid. Dann haben wir noch Spielraum.'],
  playful:['Abgemacht. Solange niemand dafür einen Korrekturbogen bestellt.','Ich war Zeuge. Besonders für den mittelmäßigen Teil.','Stell den Pokal bitte neben den Kaffee, dann findet ihn jeder.','Ich schreib einfach »Besonderheiten: einige« in die Übergabe.'],
  embarrassed:['Kommt vor. Lass uns festhalten, woran wir es nächstes Mal früher merken.','Gut, dass du es sagst. Ich schaue kurz mit drauf.','Wir kriegen das hin. Erst den Stand klären, dann weiter.','Sag mir, welche Stelle du unsicher fandest. Da habe ich selbst schon gestutzt.']
};
const CREW_PRANKS=[
  [['Ich wollte nur Kaffee holen. Jetzt verhandeln wir schon über die zweite Runde.','Falls der Kaffee kalt wird, brauchen wir natürlich einen frischen. So steht das bestimmt irgendwo.','Die Kaffeemaschine klingt beleidigt. Ich bleibe noch kurz zur Klärung.'],['Zwei Minuten. Danach gehen wir beide zurück.','Ich stelle die Tassen weg, bevor das als Schichtbesprechung gilt.','Dann sag du der Leitung, dass wir die Bohnen inventarisiert haben.']],
  [['Bis zum Packtisch, einmal um die Palette, und diesmal zählt sauberes Einparken.','Der Rollwagen hat heute Rückenwind. Das ist ein rein technischer Befund.','Leise! Letztes Mal hat man uns bis in der Vorstufe gehört.'],['Nur wenn du diesmal bremst, bevor die Folie raschelt.','Ich bleibe am Ziel. Irgendwer muss hier wenigstens vernünftig aussehen.','Abgemacht. Aber den Wagen stellst du diesmal zurück.']],
  [['Ich habe den Zettel getauscht. Den Stapel offenbar auch. War das jetzt der frische?','Die beiden Stapel sahen identisch aus. Bis jemand gefragt hat, welcher wohin gehört.','Bevor wir weiter schieben: Wer hat den Bogen oben draufgelegt?'],['Halt kurz an. Wir lesen zuerst beide Auftragszettel.','Jetzt noch einen Stapel zu bewegen macht es garantiert nicht besser.','Ich hole die Auftragskarte. Du passt auf, dass keiner etwas mitnimmt.']]
];
function staffMood(g,person) {
  return person?.emotion?.until>g.t?person.emotion.type:'calm';
}
function feel(g,person,type,duration=HOUR) {
  if(person)person.emotion={type,until:g.t+duration};
}
function wordPick(items,seed) {
  return items[Math.abs(seed)%items.length];
}
function phraseWithTopic(template,topic) {
  const article=topic.split(' ',1)[0];
  const dative={die:'der',das:'dem',den:'dem'}[article];
  const nominative={die:'die',das:'das',den:'der'}[article];
  return template.replace(/\{topic\}/g,(match,index)=>{
    const left=template.slice(0,index);
    if(/\b(bei|von|mit|nach|zu)\s*$/i.test(left))return dative+topic.slice(article.length);
    if(/^Seit\s*$/i.test(left)||/^Wenn\s*$/i.test(left))return nominative+topic.slice(article.length);
    return topic;
  });
}
function crewDialogue(g,person,mood=staffMood(g,person)) {
  const memory=employeeMemory(person);
  const line=memory.dialogueCount=(memory.dialogueCount??0)+1;
  const seed=Math.imul(line,37)+Math.imul(person.seed??0,53)+Math.floor(g.t/2);
  const topics=CREW_TOPICS[person.role]??CREW_TOPICS.supervisor;
  let text=phraseWithTopic(wordPick(CREW_DICTION[mood]??CREW_DICTION.calm,seed),wordPick(topics,seed+Math.floor(seed/7)));
  if(text===memory.lastLine)text=phraseWithTopic(wordPick(CREW_DICTION[mood]??CREW_DICTION.calm,seed+1),wordPick(topics,seed+2));
  memory.lastLine=text;
  return text.charAt(0).toUpperCase()+text.slice(1);
}
const ACCOUNT = {
  revenue:'Marktumsatz', contract:'Großaufträge', supplies:'Material', energy:'Strom im Maschinenlauf', payroll:'Gehälter',
  fixed:'Miete und Standort', electricity:'Strom Grundlast', water:'Wasser und Abwasser', overhead:'Versicherung, Internet und Betrieb',
  tax:'Finanzamt', interest:'Zinsen', setup:'Rüstkosten', capex:'Investitionen', hiring:'Einstellungen',
  freight:'Transporte', penalty:'Vertragsstrafen', equity:'Gründungskapital', loan:'Kreditaufnahme', repay:'Tilgung', cardDraw:'Firmenkarte Finanzierung',cardRepay:'Firmenkarte Tilgung',cardInterest:'Firmenkarte Zinsen'
};
const moneyRound = value => Math.round((value + Number.EPSILON) * 100) / 100;
const count = entries => Object.values(entries).reduce((sum, value) => sum + value, 0);
const blank = obj => Object.fromEntries(Object.keys(obj).map(key => [key,0]));
const sameDay = t => 1 + Math.floor((t / HOUR + 8) / 24);
const currentHour = g => Math.floor(g.t / HOUR + 1e-7);
const productSteps = p => PRODUCTS[p].route.map(op => FINISH[op].verb).join(' → ');

function book(g, type, amount, site = null, at = g.t, alreadyPriced=false) {
  // Manager charges and financing are final amounts, not a second production-cost quote.
  if(!alreadyPriced&&amount<0&&typeof Career!=="undefined")amount*=Career.costFactor(type,site);
  if(amount<0&&site&&["energy","electricity"].includes(type)&&typeof livingEnergy==="function")amount*=livingEnergy(g,site);
  amount = moneyRound(amount);
  if (!amount) return 0;
  const card=type==='supplies'&&amount<0&&typeof Career!=='undefined'?Career.cardFunding(-amount):0;
  g.cash = moneyRound(g.cash + amount);
  g.total[type] = moneyRound((g.total[type] || 0) + amount);
  g.ledger.unshift({ t:at, type, amount, site:site?.id ?? null });
  if (g.ledger.length > 140) g.ledger.pop();
  if (!['equity','loan','repay','cardDraw','cardRepay'].includes(type)) {
    g.hourNet = moneyRound(g.hourNet + amount);
    if (site) {
      site.hourNet = moneyRound(site.hourNet + amount);
      site.total[type] = moneyRound((site.total[type] || 0) + amount);
    }
  }
  if(card>0)book(g,'cardDraw',card,null,at);
  return amount;
}

function report(g, site, text) {
  site.news.unshift({ t:g.t, text });
  if (site.news.length > 10) site.news.pop();
  g.notice = text;
}

function addPress(g, site, model) {
  const data = PRESSES[model];
  site.presses.push({ id:g.nextMachine++, model, product:data.products[0], prog:0, setup:0, on:true, runs:0, wear:0, offline:0, fault:'', reserved:null });
}

function newSite(id) {
  const data = REGIONS[id];
  return {
    id, raw:blank(MATERIALS), goods:blank(PRODUCTS), queue:Object.fromEntries(Object.keys(FINISH).map(k => [k,blank(PRODUCTS)])),
    demand:Object.fromEntries(Object.keys(PRODUCTS).map(p => [p, maxDemand(data,p)])), prices:Object.fromEntries(Object.keys(PRODUCTS).map(p => [p,1])),
    presses:[], machines:blank(FINISH), progress:blank(FINISH), people:[], storage:{ raw:0, goods:0 }, dock:1, active:true,
    sell:true, wholesale:true, buy:true, shipProgress:0, buyProgress:0, news:[], total:{}, hourNet:0, lastHour:null, shipped:0,
    deal:null, dealsDone:0, voice:null, voiceAt:4, defaultShift:'early', lease:0
  };
}

function newGame(name = 'Hafendruck') {
  const g = {
    version:2, name, t:0, cash:165, debt:0, total:{}, sites:[], selected:'hafen', nextMachine:1, nextWorker:1,
    candidateCursor:0, taken:[], ledger:[], transfers:[], hourNet:0, lastHour:null, shipped:0, notice:'', started:false
  };
  const site = newSite('hafen');
  g.sites.push(site);
  site.raw.paper = 10;
  site.machines.cut = 1;
  addPress(g, site, 'toner');
  return g;
}

const RENTALS={ hafen:{deposit:1250,rent:8}, mitte:{deposit:2400,rent:14}, west:{deposit:1850,rent:11} };
const FOUNDING_CAPITAL=10000;
function newFounding(name,worldSeed=null) {
  const game=newGame(name);
  if(worldSeed!==null)game.worldSeed=worldSeed>>>0;
  game.cash=0;game.sites=[];game.selected=null;game.founding=true;game.nextMachine=1;
  return game;
}
function rentFirstSite(g,id) {
  const offer=RENTALS[id];
  if(!g.founding||g.sites.length||!offer)return false;
  const site=newSite(id);
  site.lease=offer.rent;
  site.deposit=offer.deposit;
  site.stockProduction=false;
  g.sites.push(site);g.selected=id;g.founding=false;
  book(g,'equity',g.openingCapital??FOUNDING_CAPITAL);
  book(g,'capex',-offer.deposit,site);
  return true;
}

function migrateLegacy(old) {
  const g = newGame('Druckschicht');
  const site = g.sites[0];
  g.cash = old.cash;
  g.debt = old.debt || 0;
  g.t = (old.elapsed || 0) / 24 * HOUR;
  g.shipped = site.shipped = old.shipped || 0;
  g.started = Boolean(old.started || old.elapsed);
  g.hourNet = old.hourNet || 0;
  g.lastHour = old.lastHourNet ?? null;
  site.hourNet = g.hourNet;
  site.lastHour = g.lastHour;
  const mapping = { material:'supplies', overhead:'fixed', hire:'hiring', capital:'capex', repayment:'repay' };
  for (const [type, amount] of Object.entries(old.totals || {})) g.total[mapping[type] || type] = amount;
  g.ledger = (old.ledger || []).map(row => ({ t:row.time / 24 * HOUR, type:mapping[row.type] || row.type, amount:row.amount, site:'hafen' }));
  site.total = Object.fromEntries(Object.entries(g.total).filter(([key]) => !['loan','repay','interest'].includes(key)));
  site.raw.paper = old.raw || 0;
  site.storage.raw = old.levels?.stock || 0;
  site.storage.goods = old.levels?.buffer || 0;
  site.dock = 1 + (old.levels?.dock || 0);
  if (old.levels?.press) {
    site.presses[0].upgrade = old.levels.press;
    site.presses[0].model = old.levels.press > 2 ? 'tonerPro' : 'toner';
  }
  for (const p of ['flyer','sticker','poster']) site.goods[p] = old.stock?.[p] || 0;
  if (old.shipped >= 15 || old.product === 'sticker') {
    site.raw.adhesive = 4;
    site.machines.die = 1;
  }
  if (old.shipped >= 45 || old.product === 'poster') {
    addPress(g,site,'inkjet');
    site.presses[1].on = old.product === 'poster';
    site.raw.roll = 4;
  }
  if (PRESSES[site.presses[0].model].products.includes(old.product)) site.presses[0].product = old.product;
  else if (old.product === 'poster') site.presses[0].on = false;
  for (const oldWorker of old.workers || []) {
    const found = CANDIDATES.findIndex(entry => entry[0] === oldWorker.name);
    const [buy,print,ship,sales] = oldWorker.skills;
    const role = ROLE_KEYS.includes(oldWorker.role) ? oldWorker.role : 'bench';
    site.people.push({ id:g.nextWorker++, name:oldWorker.name, role, skills:[buy,print,Math.max(2, print - 1),ship,sales],
      base:oldWorker.level, xp:(oldWorker.xp||0)*18/16, wage:oldWorker.pay, raise:2, habit:Math.max(0,found), seed:g.nextWorker, next:g.t+HOUR, end:0, flagged:false });
    if (found >= 0) g.taken.push(found);
  }
  if (old.activeJob) {
    const jobs = { cafe:['Café Morgenrot','flyer',8,126,16], markt:['Wochenmarkt','flyer',18,292,35], studio:['Studio Rosa','sticker',10,330,42], kino:['Kino Nord','poster',10,570,68] };
    const active = jobs[old.activeJob.id];
    if (active) {
      const [name,p,qty,reward,penalty] = active;
      site.deal = { name, p, qty, reward, penalty, delivered:old.activeJob.delivered, due:old.activeJob.deadline / 24 * HOUR };
    }
  }
  site.dealsDone = old.completedJobs?.length || 0;
  return g;
}

function maxDemand(region, p) {
  return PRODUCTS[p].demand + (region.focus.includes(p) ? Math.ceil(PRODUCTS[p].demand * .55) : 0);
}

function capacity(site, lane) {
  return REGIONS[site.id][lane] + site.storage[lane] * (lane === 'raw' ? 18 : 16)+(typeof worldProperty==='function'?worldProperty(site)*(lane==='raw'?12:10):0);
}

function occupied(site, lane) {
  if (lane === 'raw') return count(site.raw);
  return count(site.goods) + Object.values(site.queue).reduce((sum, queue) => sum + count(queue), 0);
}

function room(g, site, lane) {
  const inbound = g.transfers.filter(trip => trip.to === site.id && trip.lane === lane).reduce((sum, trip) => sum + trip.qty,0);
  return Math.max(0, capacity(site,lane) - occupied(site,lane) - inbound);
}

const wageLevel = person => Math.min(12, person.base + Math.floor(person.xp / 18));
const hourlyWage = person => person.wage + (wageLevel(person) - person.base) * (person.raise??1.5) + Math.max(0,Math.min(3,Number(person.livingRaise)||0));
function onShift(person,t) {
  const shift=SHIFTS[person.shift??'legacy'];
  const hour=(t/HOUR+8+24)%24;
  return shift.from<shift.to?hour>=shift.from&&hour<shift.to:hour>=shift.from||hour<shift.to;
}
const shiftWage=person=>hourlyWage(person)*SHIFTS[person.shift??'legacy'].factor;
const wageBill = (site,t) => site.people.filter(person=>t===undefined||onShift(person,t)).reduce((sum, person) => sum + shiftWage(person),0);
const MONTH=24*30*HOUR;
const YEAR=12*MONTH;
const TAX_RATE=.25;
const monthAt=t=>Math.floor((t+8*HOUR)/MONTH);
const monthPayment=t=>(monthAt(t)+1)*MONTH-8*HOUR;
const monthlyWage=person=>moneyRound(shiftWage(person)*30*((person.shift??'legacy')==='legacy'?24:8));
const monthlyPayroll=site=>site.people.reduce((sum,person)=>sum+monthlyWage(person),0);
function operatingRates(site) {
  const base=REGIONS[site.id].fixed;
  const electricity=moneyRound(base*.18+site.presses.length*.33+count(site.machines)*.16);
  const water=moneyRound(base*.06);
  const overhead=moneyRound(base*.24);
  const fixed=moneyRound(base+(site.lease||0)+site.presses.length*.65+count(site.machines)*.4-electricity-water-overhead);
  return {fixed,electricity,water,overhead};
}
const siteFixed=site=>count(operatingRates(site));
const totalFixed=g=>g.sites.reduce((sum,site)=>sum+siteFixed(site),0);
const operatingResult=g=>moneyRound(Object.entries(g.total).reduce((sum,[key,value])=>
  ['equity','loan','repay','cardDraw','cardRepay','tax','capex','shadowRevenue','sanctions'].includes(key)?sum:sum+value,0));
function ensureFinance(g) {
  return g.finance??={payroll:{},taxBase:monthAt(g.t)<12?0:operatingResult(g),taxBills:[],lastPayroll:null};
}
const payrollAccrued=g=>Object.values(g.finance?.payroll??{}).reduce((sum,value)=>sum+moneyRound(value),0);
const payrollForecast=(g,until=monthPayment(g.t))=>moneyRound(payrollAccrued(g)+
  g.sites.reduce((sum,site)=>sum+monthlyPayroll(site),0)*Math.max(0,until-g.t)/MONTH);
function closeMonth(g,finance,at) {
  const total=moneyRound(payrollAccrued(g));
  if(total) {
    book(g,'payroll',-total,null,at);
    finance.lastPayroll={at,total};
    g.notice='Die Monatsgehälter wurden abgebucht.';
    for(const site of g.sites) {
      const wages=moneyRound(finance.payroll[site.id]??0);
      if(wages)site.total.payroll=moneyRound((site.total.payroll??0)-wages);
    }
  }
  finance.payroll={};
}
function assessTax(g,finance,at) {
  const result=operatingResult(g);
  const profit=moneyRound(result-finance.taxBase);
  finance.taxBase=result;
  const amount=moneyRound(Math.max(0,profit)*TAX_RATE);
  finance.taxBills.push({year:Math.round((at+8*HOUR)/YEAR),profit,amount,
    issued:at,due:at+7*24*HOUR,paid:amount?null:at});
  if(finance.taxBills.length>12)finance.taxBills.shift();
  g.notice='Finanzamt: Der Steuerbescheid fürs abgeschlossene Geschäftsjahr ist da.';
}
function advanceFinance(g,from) {
  const finance=ensureFinance(g);
  const payDue=through=>{
    for(const bill of finance.taxBills)if(bill.paid===null&&bill.due<=through+1e-7) {
      book(g,'tax',-bill.amount,null,bill.due);
      bill.paid=bill.due;
      g.notice='Die Zahlung ans Finanzamt wurde abgebucht.';
    }
  };
  let cursor=from;
  while(cursor<g.t) {
    const boundary=monthPayment(cursor);
    const end=Math.min(g.t,boundary);
    for(const site of g.sites)finance.payroll[site.id]=(finance.payroll[site.id]??0)+monthlyPayroll(site)*(end-cursor)/MONTH;
    if(end===boundary) {
      payDue(boundary);
      closeMonth(g,finance,boundary);
      if(monthAt(boundary)%12===0)assessTax(g,finance,boundary);
    }
    cursor=end;
  }
  payDue(g.t);
}
function creditStrength(g) {
  const machines=g.sites.reduce((sum,site)=>sum+
    site.presses.filter(press=>typeof pressPlaced!=='function'||pressPlaced(site,press)).reduce((value,press)=>value+PRESSES[press.model].price,0)+
    Object.keys(FINISH).reduce((value,key)=>value+(typeof installedFinish==='function'?installedFinish(site,key):site.machines[key])*FINISH[key].price,0),0);
  const turnover=(g.total.orderRevenue??0)+(g.total.revenue??0)+(g.total.contract??0);
  return machines+Math.min(5000,turnover*.35);
}
const overdraftLimit=g=>g.sites.length?120*g.sites.length+Math.floor(creditStrength(g)*.15):0;
const spendingRoom=g=>Math.max(0,moneyRound(g.cash+overdraftLimit(g)));
const canSpend=(g,amount)=>amount<=0||spendingRoom(g)>=amount;
// A game year has 360 days; charge annual nominal rates per simulated hour, not 1.8% each hour.
// No capitalisation of unpaid overdraft interest above the approved credit line.
const CREDIT_YEAR_HOURS=360*24;
const interest = (g,cash=g.cash) => moneyRound((Math.max(0,g.debt)*.13+Math.min(Math.max(0,-cash),overdraftLimit(g))*.18)/CREDIT_YEAR_HOURS);
const loanLimit = g => 450+g.sites.length*250+Math.floor(creditStrength(g)*.35);
function drawCredit(g,request=150) {
  const amount=Math.max(0,Math.min(request,loanLimit(g)-g.debt));
  if(!amount)return 0;
  g.debt+=amount;
  book(g,'loan',amount);
  return amount;
}
const available = (g,person)=>person.livingSickUntil>g.t||person.training?.until>g.t||person.breakUntil>g.t?0:(person.end>g.t?HABITS[person.habit][3]:1)*(person.social?.until>g.t?(person.social.effect??1):1);
const activeHabit = (g, person) => person.end > g.t ? HABITS[person.habit] : null;
function personalControlBlock(g,person) {
  if(person.livingSickUntil>g.t)return 'Krank gemeldet';
  if(person.training?.until>g.t)return 'In Schulung';
  const habit=activeHabit(g,person);
  if(habit)return person.flagged?habit[0]:'Kurz nicht steuerbar';
  if(person.social?.disruption&&person.social.until>g.t)return 'Bei einem Streich dabei';
  if(person.breakUntil>g.t)return 'In Pause';
  return '';
}

function founderHours(g) {
  const hour=g.t/HOUR+8;
  const day=Math.floor(hour/24);
  const local=hour-day*24;
  const closes=[16.25,17,17.75,16.75,17.5][day%5];
  return {here:local>=8&&local<closes,closes:(day*24+closes-8)*HOUR,nextOpen:((local<8?day:day+1)*24)*HOUR};
}
function employeeMemory(person) {
  return person.memory??={skills:{},people:{},events:[],warnings:0,incidents:0};
}
function remember(g,person,text) {
  const memory=employeeMemory(person);
  memory.events.unshift({t:g.t,text});
  if(memory.events.length>10)memory.events.pop();
}
function practice(g,person,role,amount) {
  const skills=employeeMemory(person).skills;
  const old=skills[role]??0;
  skills[role]=Math.min(40,old+amount);
  if(Math.floor(skills[role]/8)>Math.floor(old/8))remember(g,person,'Mehr Routine in '+ROLES[role][0]);
}
function learnedSkill(person,role) {
  const base=person.skills[ROLE_KEYS.indexOf(role)]??1;
  return base+Math.floor((person.memory?.skills[role]??0)/8);
}
function crewRates(g,site,freeOnly=false,applyCareer=false) {
  const rates = blank(ROLES);
  const careerRate=applyCareer?Math.max(.15,Math.min(2.4,(g.careerRate||1)*(typeof Career==='undefined'?1:Career.disasterFactor('capacity',site)))):1;
  const occupied=freeOnly?new Set([
    ...(site.shop?.jobs??[]).map(job=>job.task?.worker),
    ...site.presses.map(press=>press.technician)
  ]):null;
  for (const person of site.people) {
    const column = ROLE_KEYS.indexOf(person.role);
    if(column<0||!onShift(person,g.t)||occupied?.has(person.id))continue;
    rates[person.role] += (.42 + learnedSkill(person,person.role) * .185 + (wageLevel(person) - 1) * .058) * available(g,person) * careerRate;
  }
  return rates;
}

const STAFF_TRAITS=['precise','quick','social','analytical'];
function staffTrait(person){return STAFF_TRAITS[Math.abs(Number(person.seed??person.id)||0)%STAFF_TRAITS.length]}
function trainingQuote(person,role){
 if(!ROLE_KEYS.includes(role))return null;
 const skill=person.memory?.skills?.[role]??0;if(skill>=40)return null;
 const affinity={precise:['quality','prepress'],quick:['print','finish'],social:['sales','supervisor'],analytical:['maintenance','buy','ship']}[staffTrait(person)].includes(role);
 return {role,cost:affinity?140:180,hours:(affinity?1.5:2)*(typeof Career!=='undefined'?Career.advancedFactor('training'):1),points:8};
}
function trainEmployee(g,site,person,role){
 if(!person||!site.people.includes(person)||person.training||!onShift(person,g.t)||available(g,person)<=.45||site.shop.jobs.some(j=>j.task?.worker===person.id)||site.presses.some(p=>p.technician===person.id))return false;
 const q=trainingQuote(person,role);if(!q||spendingRoom(g)<q.cost)return false;
 book(g,'hiring',-q.cost,site);person.training={role,until:g.t+q.hours*HOUR,points:q.points};return true;
}
function staffTrainingTick(g,site){
 for(const person of site.people){const training=person.training;if(!training||training.until>g.t)continue;
  delete person.training;practice(g,person,training.role,training.points);report(g,site,person.name+' · Schulung abgeschlossen.');
 }
}
function gainExperience(g,site,person,amount,role=person.role) {
  if(ROLE_KEYS.includes(role))practice(g,person,role,amount);
  const before=wageLevel(person);
  person.xp+=amount;
  if(before!==wageLevel(person)){feel(g,person,'proud');report(g,site,person.name.split(' ')[0]+' erreicht Level '+wageLevel(person)+'.');}
}
function experience(g, site, role, amount) {
  const hands = site.people.filter(person => person.role === role && onShift(person,g.t) && available(g,person) > 0);
  for (const person of hands) {
    gainExperience(g,site,person,amount * available(g,person) / Math.max(1,Math.sqrt(hands.length)));
  }
}

const GIVEN_NAMES=[...new Set([...FIRST_NAMES,'Nele','Jan','Mara','Elias','Seda','Farid','Xenia','Paul','Nora','Flo','Yasmin','Sven','Melina','Daria','Ben','Liv','Mette','Anouk','Mina','Emil','Aylin','Kira','Lena','Noah','Sam','Ines','Arda','Jule','Nadin','Ida','Anni'])];
const FAMILY_NAMES=[...new Set([...LAST_NAMES,'Vogel','Wolf','Roth','Koch','Falk','Klein','Haas','Meier','Riedel','Urban','Aydin','Yilmaz','Singh','Nguyen','Dietz','Bergmann','Brand','Walter','Sauer','Hein','Lorenz','Winter','Stahn','Witt','Aksoy','Maas','Reimers','Petrov','Wolff','Hansen','Jensen','Rahn','Engels','Müller','Grau','Beyer','Krüger'])];
function worldRoll(seed,...parts) {
  let value=(seed^0x9e3779b9)>>>0;
  for(const part of parts)for(const char of String(part)+'|')value=Math.imul(value^char.charCodeAt(0),16777619)>>>0;
  value=Math.imul(value^(value>>>16),0x7feb352d);
  value=Math.imul(value^(value>>>15),0x846ca68b);
  return (value^(value>>>16))>>>0;
}
function candidateStart(g) {
  return Math.max(g.candidateCursor,g.worldSeed===undefined?0:(sameDay(g.t)-1)*2);
}
function variedCandidate(g,id) {
  const names=GIVEN_NAMES.length*FAMILY_NAMES.length;
  const index=(worldRoll(g.worldSeed,'bewerber')+id*137)%names;
  const name=GIVEN_NAMES[index%GIVEN_NAMES.length]+' '+FAMILY_NAMES[Math.floor(index/GIVEN_NAMES.length)];
  const roll=key=>worldRoll(g.worldSeed,id,'bewerber',key);
  const focus=roll('schwerpunkt')%ROLE_KEYS.length;
  const base=id<7?1+roll('level')%2:1+roll('level')%4;
  const skills=ROLE_KEYS.map((role,i)=>i===focus?Math.min(6,3+base+roll(role)%2):1+roll(role)%3);
  const habit=roll('marotte')%HABITS.length;
  return {id,name,trait:HABITS[habit][0],skills,base,wage:6+base*3+roll('lohn')%5,fee:12+base*13+roll('kosten')%12,habit};
}
function candidate(id) {
  if (id < CANDIDATES.length) {
    const [name,trait,skills,base,wage,fee,habit] = CANDIDATES[id];
    return { id,name,trait,skills:[...skills,1+id%3,1+(id+1)%3,[1,2,2,2,1,4,5][id],1+id%3],base,wage,fee,habit };
  }
  const seed = id - CANDIDATES.length;
  const name = FIRST_NAMES[seed % FIRST_NAMES.length] + ' ' + LAST_NAMES[Math.floor(seed / FIRST_NAMES.length) % LAST_NAMES.length];
  const skill = seed % ROLE_KEYS.length;
  const base = 1 + Math.floor(seed / 5) % 4;
  const skills = ROLE_KEYS.map((_, index) => index === skill ? 3 + base % 3 : 1 + (seed + index) % 3);
  return { id, name, trait:'', skills, base, wage:7 + base * 3, fee:17 + base * 19, habit:(seed * 3 + 2) % HABITS.length };
}

function candidates(g) {
  const ids = [];
  for (let id=candidateStart(g); ids.length<12; id++) {
    if (!g.taken.includes(id)) ids.push(id);
  }
  return ids.map(id=>g.worldSeed===undefined?candidate(id):variedCandidate(g,id));
}

function hire(g, site, id) {
  const recruit=candidates(g).find(entry=>entry.id===id);
  if(!recruit)return;
  if (!canSpend(g,recruit.fee)) return;
  book(g,'hiring',-recruit.fee,site);
  const density = crewRates(g,site);
  const role = ROLE_KEYS.slice().sort((a,b) => {
    const rating = key => recruit.skills[ROLE_KEYS.indexOf(key)] - density[key] * 2.1 - (['prepress','quality','maintenance'].includes(key)&&!site.shop?.completed?2:0);
    return rating(b) - rating(a);
  })[0];
  const person = { ...recruit, id:g.nextWorker++, role, shift:site.defaultShift??'early', hiredAt:g.t, xp:0, seed:id, next:g.t+HOUR*.9+(id%8)*2.6, end:0, flagged:false };
  site.people.push(person);
  g.taken.push(id);
  g.candidateCursor=candidateStart(g);
  while (g.taken.includes(g.candidateCursor)) g.candidateCursor++;
  g.taken = g.taken.filter(value => value >= g.candidateCursor);
  report(g,site,person.name + ' fängt im Bereich ' + ROLES[role][0] + ' an.');
  return person;
}

function intervene(g,site,id) {
  const person = site.people.find(member => member.id === id);
  if (!person?.flagged||(g.playerDispatch&&personalControlBlock(g,person))) return false;
  person.end = 0;
  person.flagged = false;
  const memory=employeeMemory(person);
  memory.warnings++;
  feel(g,person,'embarrassed');
  remember(g,person,'Der Chef hat mich wegen einer Unterbrechung angesprochen.');
  person.next = g.t + HOUR * (3.3+Math.min(2,memory.warnings*.4)) + person.seed % 9;
  report(g,site,person.name.split(' ')[0] + ' wurde angesprochen. Die Arbeit geht weiter.');
  return true;
}

function chatter(g,site,person,text,seconds=5) {
  site.voice={id:person.id,text,until:g.t+seconds,mood:staffMood(g,person)};
}

const AFTER_HOURS=[
  ['Kaffeerunde überzogen','break',.25],
  ['Rollwagenrennen','ship',.20],
  ['Papierstapel vertauscht','quality',.35]
];
function logStaffIncident(g,site,text) {
  const incidents=site.staffIncidents??=[];
  incidents.unshift({t:g.t,text});
  if(incidents.length>10)incidents.pop();
}
function inviteToDisruption(g,site,person,supervised) {
  if(g.playerDispatch!==false||![0,1,2,3,5].includes(person.habit))return;
  const habit=HABITS[person.habit];
  const memory=employeeMemory(person);
  const candidates=site.people.filter(other=>other!==person&&other.role!=='supervisor'&&other.role!=='bench'&&
    onShift(other,g.t)&&available(g,other)>.45&&!activeHabit(g,other)&&!(other.social?.until>g.t));
  const followers=candidates.filter(other=>{
    const ties=memory.people[other.id];
    const chance=supervised?3:7;
    return ((person.seed??0)+(other.seed??0)+memory.incidents*3)%10<
      chance+Math.min(3,ties?.pranks??0)-Math.min(2,memory.warnings);
  }).slice(0,supervised?1:2);
  if(!followers.length)return;
  const name=person.name.split(' ')[0];
  for(const other of followers) {
    other.social={until:person.end,target:habit[2],effect:.1,disruption:true};
    const peer=employeeMemory(other);
    const ties=memory.people[other.id]??={talks:0,pranks:0};
    const reciprocal=peer.people[person.id]??={talks:0,pranks:0};
    ties.pranks++;reciprocal.pranks++;peer.incidents++;
    remember(g,other,habit[0]+' – bei '+name+' mitgemacht.');
    feel(g,other,'playful');
  }
  const others=followers.map(member=>member.name.split(' ')[0]).join(' und ');
  const event=name+' zieht '+others+' mit: '+habit[0]+'.';
  logStaffIncident(g,site,event);
  report(g,site,event);
  chatter(g,site,person,habit[1],5);
  site.voice.reply={id:followers[0].id,text:'Ich komme mit. Die Arbeit kann kurz warten.',at:g.t+1,mood:'playful'};
}
function teamInteraction(g,site,present,away) {
  if(present.length<2||site.voice?.until>g.t)return;
  const pick=Math.floor(g.t/10);
  const person=present[pick%present.length];
  const other=present[(pick+1)%present.length];
  if(activeHabit(g,person)||activeHabit(g,other)||person.social?.until>g.t||other.social?.until>g.t)return;
  const memory=employeeMemory(person), peer=employeeMemory(other);
  const ties=memory.people[other.id]??={talks:0,pranks:0};
  const reciprocal=peer.people[person.id]??={talks:0,pranks:0};
  ties.talks++;reciprocal.talks++;
  const supervision=present.some(member=>member.role==='supervisor'&&available(g,member)>.45);
  const prank=away&&pick%3===0&&(pick%7)>=((supervision?3:0)+Math.min(3,memory.warnings));
  const name=person.name.split(' ')[0], second=other.name.split(' ')[0];
  if(prank) {
    const index=Math.floor(pick/3)%AFTER_HOURS.length;
    const [event,target,effect]=AFTER_HOURS[index];
    const [calls,replies]=CREW_PRANKS[index];
    const until=g.t+4;
    person.social={until,target,effect,disruption:true};other.social={until,target,effect,disruption:true};
    ties.pranks++;reciprocal.pranks++;memory.incidents++;peer.incidents++;
    remember(g,person,event+' mit '+second);remember(g,other,event+' mit '+name);
    feel(g,person,index===2?'embarrassed':'playful');
    feel(g,other,index===2?'worried':'playful');
    chatter(g,site,person,wordPick(calls,ties.pranks+(person.seed??0)),5);
    site.voice.reply={id:other.id,text:wordPick(replies,reciprocal.pranks+(other.seed??0)),at:g.t+1.2,mood:staffMood(g,other)};
    logStaffIncident(g,site,name+' und '+second+' · '+event);
    report(g,site,name+' und '+second+' · '+event);
    return;
  }
  const mentor=learnedSkill(person,person.role)>=learnedSkill(other,other.role)?person:other;
  const learner=mentor===person?other:person;
  const helpful=ROLE_KEYS.includes(mentor.role)&&learnedSkill(mentor,mentor.role)>learnedSkill(learner,mentor.role)&&pick%2===0;
  if(helpful) {
    practice(g,learner,mentor.role,.85);
    remember(g,learner,mentor.name.split(' ')[0]+' hat mir einen Tipp für '+ROLES[mentor.role][0]+' gegeben.');
  }
  const speaker=helpful?mentor:person, listener=helpful?learner:other;
  if(helpful&&staffMood(g,learner)==='calm')feel(g,learner,'relieved',HOUR/2);
  const mood=helpful?'proud':staffMood(g,speaker)==='calm'&&ties.pranks?'playful':staffMood(g,speaker);
  const seed=ties.talks+pick+(listener.seed??0);
  const opening=seed%3===0?listener.name.split(' ')[0]+', ':''; 
  const line=crewDialogue(g,speaker,mood);
  chatter(g,site,speaker,opening?opening+line.charAt(0).toLowerCase()+line.slice(1):line,7);
  site.voice.mood=mood;
  site.voice.reply={id:listener.id,text:wordPick(CREW_REPLIES[mood],seed),at:g.t+2.0,mood:staffMood(g,listener)};
  person.social={until:g.t+2,target:'break',effect:.9};
  other.social={until:g.t+2,target:'break',effect:.9};
}
function breakPreference(g,site,person) {
  const shift=SHIFTS[person.shift??'legacy'];
  const now=g.t/HOUR+8;
  const day=Math.floor((now-shift.from)/24);
  const begins=day*24+shift.from;
  const elapsed=now-begins;
  const worked=now-Math.max(begins,8+(person.hiredAt??0)/HOUR);
  const length=(shift.to-shift.from+24)%24||24;
  if(!onShift(person,g.t)||person.breakDay===day||person.breakUntil>g.t||worked<2)return null;
  const busy=site.shop?.jobs.some(job=>job.task?.worker===person.id)||site.presses.some(press=>press.technician===person.id);
  const timeToBreak=2.5+((person.seed??0)%8)*.32;
  const mandatory=elapsed>=length-.55;
  if(!mandatory&&(busy||worked<timeToBreak||activeHabit(g,person)||person.social?.until>g.t))return null;
  return {person,day};
}
function planStaffBreaks(g,site) {
  if(!g.founderSchedule&&!site.shop?.staffProduction)return;
  const ready=site.people.map(person=>breakPreference(g,site,person)).filter(Boolean);
  for(const entry of ready) {
    const person=entry.person;
    if(person.breakDay===entry.day)continue;
    const friend=ready.filter(other=>other!==entry&&other.person.breakDay!==other.day)
      .sort((a,b)=>(person.memory?.people[b.person.id]?.talks??0)-(person.memory?.people[a.person.id]?.talks??0))[0];
    for(const item of friend?[entry,friend]:[entry]) {
      const worker=item.person;
      worker.breakDay=item.day;
      worker.breakUntil=g.t+HOUR/2;
      worker.breakWith=friend?(worker===person?friend.person.id:person.id):null;
      worker.next=Math.max(worker.next??0,worker.breakUntil+HOUR/4);
    }
    const name=person.name.split(' ')[0], partner=friend?.person.name.split(' ')[0];
    report(g,site,partner?name+' und '+partner+' · 30 Min. Pause':name+' · 30 Min. Pause');
    const calls=['Ich mache jetzt Pause. Den Rest nehme ich danach wieder auf.','Der Stapel ist beschriftet. Ich bin eine halbe Stunde drüben.','Ich brauche frische Luft. In einer halben Stunde bin ich wieder da.','Ich bin am Pausentisch. Wenn du mitkommst, reserviere ich dir einen Stuhl.'];
    chatter(g,site,person,wordPick(calls,entry.day+person.seed),5);
    if(friend)site.voice.reply={id:friend.person.id,text:wordPick(['Gute Idee. Ich habe meine Übergabe schon notiert.','Ich komme mit. Danach schauen wir gemeinsam auf den Plan.','Eine halbe Stunde ohne Auftragsnummern klingt vernünftig.'],entry.day+friend.person.seed),at:g.t+1.2,mood:staffMood(g,friend.person)};
  }
}
function personnelTick(g,site) {
  const hours=founderHours(g);
  if(site.founderWasHere===false&&hours.here&&site.staffIncidents?.length) {
    const morning=Math.floor(g.t/(24*HOUR))*24*HOUR;
    const count=site.staffIncidents.filter(entry=>entry.t>=morning-16*HOUR&&entry.t<morning).length;
    if(count)report(g,site,'Schichtübergabe · '+count+' Vorfälle seit Feierabend.');
  }
  site.founderWasHere=hours.here;
  planStaffBreaks(g,site);
  const supervised=hours.here||site.people.some(person=>person.role==='supervisor'&&onShift(person,g.t)&&available(g,person)>.45);
  for (const person of site.people) {
    if (person.end && person.end <= g.t) person.end = 0;
    if (!person.end && !personalControlBlock(g,person) && person.role !== 'bench' && onShift(person,g.t) && person.next <= g.t) {
      const habit = HABITS[person.habit];
      person.end = g.t + habit[4];
      person.next = person.end + HOUR*(2.1+(person.seed%5)*.24+Math.min(2,(person.memory?.warnings??0)*.35)-(hours.here?0:.50));
      person.reveal = g.t + (person.habit === 5 ? 2 : 0);
      person.flagged = false;
      if(person.habit!==5) {
      feel(g,person,person.habit===1||person.habit===3?'playful':'calm',HOUR/2);
      chatter(g,site,person,wordPick([habit[1],crewDialogue(g,person)],Math.floor(g.t/HOUR)+person.seed),habit[4]);
    }
    }
    if (person.end && !person.flagged && g.t >= person.reveal) {
      person.flagged = true;
      employeeMemory(person).incidents++;
      remember(g,person,HABITS[person.habit][0]);
      if(!hours.here)logStaffIncident(g,site,person.name+' · '+HABITS[person.habit][0]);
      report(g,site,person.name.split(' ')[0] + ' · ' + HABITS[person.habit][0] + '.');
      inviteToDisruption(g,site,person,supervised);
    }
  }
  if (site.people.length && g.t >= site.voiceAt) {
    const present=site.people.filter(person=>onShift(person,g.t)&&!(person.breakUntil>g.t));
    if(!present.length)return;
    teamInteraction(g,site,present,!hours.here);
    const i = Math.floor(g.t / 8);
    const person = present[i % present.length];
    if (!site.voice || site.voice.until <= g.t) {
      chatter(g,site,person,crewDialogue(g,person),6);
    }
    site.voiceAt = g.t + 8 + i % 6;
  }
}

function materialQuote(g,site,material,rates = crewRates(g,site)) {
  const swing = [1,.94,1.11,.87,1.04,1.17][currentHour(g)%6];
  return moneyRound(MATERIALS[material][1] * swing * REGIONS[site.id].quote * (typeof marketPulse==='function'?marketPulse(g,site).materials:1) * (1 - Math.min(.26,rates.buy*.065)));
}

function sellPrice(g,site,p,discount=false,rates=crewRates(g,site)) {
  const market = REGIONS[site.id];
  const swing = [.98,1.05,.94,1.12,1.04,.89][(currentHour(g)+p.length)%6];
  return moneyRound(PRODUCTS[p].price * market.market * swing * site.prices[p] * (1 + Math.min(.27,rates.sales*.075)) * (typeof Career!=='undefined'?Career.marketFactor()*Career.disasterFactor('sales',site):1) * (discount ? .53 : 1));
}

const DOCK_VISIT=HOUR*.95;
function recordDock(g,site,gate,kind,freight) {
  site.dockVisits??=[];
  site.dockVisits=site.dockVisits.filter(item=>item.at+DOCK_VISIT>g.t);
  const earlier=site.dockVisits.filter(item=>item.gate===gate);
  const previous=earlier.at(-1);
  if(previous&&previous.kind===kind&&(previous.at>=g.t||g.t-previous.at<=HOUR/4)) {
    previous.loads++;
    previous.freight=freight;
    return;
  }
  if(earlier.length>=3){previous.loads++;return;}
  const at=Math.max(g.t,previous?previous.at+DOCK_VISIT:0);
  site.dockVisits.push({gate,kind,freight,at,loads:1});
}
function dockVisit(site,gate,t) {
  const visit=site.dockVisits?.find(item=>item.gate===gate&&item.at<=t&&t<item.at+DOCK_VISIT);
  return visit?{...visit,progress:(t-visit.at)/DOCK_VISIT}:null;
}
function buyRaw(g,site,material,quantity,rates,automatic=false) {
  if (!(material in MATERIALS)) return 0;
  const price = materialQuote(g,site,material,rates);
  const reserve = automatic ? siteFixed(site)+wageBill(site,g.t)+3 : 0;
  const qty = Math.max(0,Math.min(quantity,room(g,site,'raw'),Math.floor((spendingRoom(g)+(typeof Career!=='undefined'?Career.cardAvailable():0)-reserve+.000001)/(price*(typeof Career!=='undefined'?Career.costFactor('supplies',site):1)))));
  if (!qty) return 0;
  book(g,'supplies',-qty*price,site);
  site.raw[material] += qty;
  recordDock(g,site,'loading','material',MATERIALS[material][0]);
  if (automatic) experience(g,site,'buy',1);
  return qty;
}

function plannedMaintenanceDue(g,press) {
  return Boolean(press?.maintenancePlan&&g.t>=press.maintenancePlan.at);
}
function pressQuietHours(g,site) {
  const quiet=REGIONS[site.id].quiet;
  const hour=(g.t/HOUR+8)%24;
  return Boolean(quiet&&(hour>=quiet[0]||hour<quiet[1]));
}
function printCapacity(g,site,press) {
  const recipe = PRODUCTS[press.product];
  const model = PRESSES[press.model];
  if(typeof Career!=='undefined'&&Career.disasterBlocked(site,'print'))return 0;
  if ((!press.on || press.setup > 0 || press.reserved || press.fault || press.offline>g.t || pressQuietHours(g,site) || plannedMaintenanceDue(g,press) || site.raw[recipe.material] < recipe.units || room(g,site,'goods') < 1)||
    (typeof pressPlaced==='function'&&!pressPlaced(site,press))) return 0;
  return Math.max(0,Math.min(model.batch,Math.floor(site.raw[recipe.material]/recipe.units),room(g,site,'goods')));
}

function printBatch(g,site,press,automatic=false) {
  if (!press) return 0;
  const qty = printCapacity(g,site,press);
  const model = PRESSES[press.model];
  const cost = moneyRound(model.cost * qty/model.batch);
  if (!qty || spendingRoom(g)<cost) return 0;
  const recipe = PRODUCTS[press.product];
  site.raw[recipe.material] -= qty*recipe.units;
  site.queue[recipe.route[0]][press.product] += qty;
  press.runs++;
  if(typeof stockWear==='function')stockWear(g,site,press,qty);
  book(g,'energy',-cost,site);
  if (automatic) experience(g,site,'print',qty);
  return qty;
}

function changeRecipe(g,site,press,p) {
  if (!press || press.reserved || press.product === p || !PRESSES[press.model].products.includes(p)) return false;
  const model = PRESSES[press.model];
  const cost = Math.max(.5,model.setup * .48);
  if (spendingRoom(g)<cost) return false;
  book(g,'setup',-cost,site);
  press.product = p;
  press.prog = 0;
  press.setup = model.setup;
  return true;
}

function finishProduct(site,op) {
  const priority = site.deal?.p;
  if (priority && site.queue[op][priority]) return priority;
  return Object.keys(PRODUCTS).find(p => site.queue[op][p] > 0);
}

function finishBatch(g,site,op,automatic=false) {
  const machine = FINISH[op];
  const installed=typeof installedFinish==='function'?installedFinish(site,op):site.machines[op];
  if (!machine || (installed-(typeof finishingLocks==='function'?finishingLocks(site,op):0))<=0) return 0;
  const p = finishProduct(site,op);
  if (!p) return 0;
  const qty = Math.min(machine.batch,site.queue[op][p]);
  const cost = moneyRound(machine.cost*qty/machine.batch);
  if (spendingRoom(g)<cost) return 0;
  site.queue[op][p] -= qty;
  const route = PRODUCTS[p].route;
  const next = route[route.indexOf(op)+1];
  if (next) site.queue[next][p] += qty;
  else site.goods[p] += qty;
  book(g,'energy',-cost,site);
  if (automatic) experience(g,site,'finish',qty);
  return qty;
}

function shippingPick(site) {
  if (site.deal && site.goods[site.deal.p] > 0) return site.deal.p;
  const keys = Object.keys(PRODUCTS);
  return keys.find(p => site.goods[p] && site.demand[p]) || (site.wholesale ? keys.find(p => site.goods[p]) : undefined);
}

function ship(g,site,p,automatic=false) {
  p ??= shippingPick(site);
  if (!p || !site.goods[p]) return false;
  const deal = site.deal;
  if (deal?.p === p) {
    deal.delivered++;
    if (deal.delivered >= deal.qty) {
      book(g,'contract',deal.reward,site);
      site.deal = null;
      site.dealsDone++;
      report(g,site,'Großauftrag für '+deal.name+' ausgeliefert.');
    }
  } else {
    if (!site.demand[p] && !site.wholesale) return false;
    book(g,'revenue',sellPrice(g,site,p,!site.demand[p]),site);
    site.demand[p] = Math.max(0,site.demand[p]-1);
    experience(g,site,'sales',.55);
  }
  site.goods[p]--;
  recordDock(g,site,'delivery','shipment',PRODUCTS[p].name);
  g.shipped++;
  site.shipped++;
  if (automatic) experience(g,site,'ship',1);
  return true;
}

function dealOffers(g,site) {
  const region = REGIONS[site.id];
  const serial = site.dealsDone;
  return [region.focus[serial%2], serial%2 ? 'brochure' : 'flyer'].map((p,i) => {
    const names = ['Handelskontor','Stadtmarketing','Atelier März','Nordlogistik','Medienhaus'];
    const qty = 7 + (serial%4)*2 + i*4;
    const hours = 3 + i;
    return { p, name:names[(serial+i+Object.keys(REGIONS).indexOf(site.id))%names.length], qty, hours,
      reward:Math.round(PRODUCTS[p].price*qty*1.34), penalty:14+qty*2, delivered:0, due:g.t+HOUR*hours };
  });
}

const expansionPrice=region=>region.price+region.permit[1];
function expand(g,id) {
  const region = REGIONS[id];
  if (!region || g.sites.some(site=>site.id===id) || spendingRoom(g)<expansionPrice(region)) return false;
  const site = newSite(id);
  site.stockProduction=g.worldSeed===undefined;
  g.sites.push(site);
  book(g,'capex',-expansionPrice(region),site);
  g.selected = id;
  report(g,site,region.name+' gehört jetzt zum Unternehmen.');
  return true;
}
function buyoutPrice(site) { return Math.max(0,expansionPrice(REGIONS[site.id])-(site.deposit||0)); }
function buyout(g,site) {
  const price=buyoutPrice(site);
  if(!site.lease||spendingRoom(g)<price)return false;
  book(g,'capex',-price,site);site.lease=0;site.deposit=0;
  report(g,site,REGIONS[site.id].name+' gehört jetzt dem Unternehmen. Die Miete entfällt.');
  return true;
}

function transferQuote(g,from,to,lane,key,quantity) {
  if (!from || !to || from===to || !['raw','goods'].includes(lane) || !(key in from[lane])) return null;
  const qty = Math.floor(Number(quantity));
  if (qty < 1 || qty > from[lane][key] || qty > room(g,to,lane) || !Number.isFinite(qty)) return null;
  const a = REGIONS[from.id], b = REGIONS[to.id];
  const distance = Math.hypot(a.x-b.x,a.y-b.y) / 32;
  return { from:from.id, to:to.id, lane, key, qty, fee:moneyRound(5+distance*4+qty*.28), due:g.t+(9+distance*7)*(typeof Career!=='undefined'?Career.networkTravel():1) };
}

function transfer(g,from,to,lane,key,qty) {
  const ticket = transferQuote(g,from,to,lane,key,qty);
  if (!ticket || spendingRoom(g)<ticket.fee*(typeof Career!=='undefined'?Career.costFactor('freight'):1)) return false;
  book(g,'freight',-ticket.fee,from);
  from[lane][key] -= ticket.qty;
  g.transfers.push(ticket);
  recordDock(g,from,'delivery','transfer',REGIONS[to.id].name);
  report(g,from,'Umlagerung nach '+REGIONS[to.id].name+' unterwegs.');
  return true;
}

function restockMaterial(g,site) {
  const keys = [...new Set(site.presses.filter(press=>press.on&&!press.fault&&!press.service&&!press.reserved&&press.offline<=g.t&&
    (typeof pressPlaced!=='function'||pressPlaced(site,press))).map(press=>PRODUCTS[press.product].material))];
  return keys.filter(key => site.raw[key] <= 4).sort((a,b) => site.raw[a]-site.raw[b])[0];
}

function tickStation(g,site,dt,closed=false) {
  if(!closed)personnelTick(g,site);
  if (site.deal && g.t >= site.deal.due) {
    book(g,'penalty',-site.deal.penalty,site);
    report(g,site,'Frist verpasst · '+site.deal.name+' storniert den Auftrag.');
    site.deal = null;
    site.dealsDone++;
  }
  if(closed||!site.active)return;
  const rates=crewRates(g,site,Boolean(site.shop?.staffProduction),true);
  for (const press of site.presses) {
    if (press.on&&!press.fault&&!press.service&&!pressQuietHours(g,site)&&!plannedMaintenanceDue(g,press)&&press.setup>0) press.setup = Math.max(0,press.setup-dt*(1+rates.print*.15));
  }
  if(g.playerDispatch)return;
  const stockProduction=site.stockProduction!==false;
  const material = stockProduction&&site.buy&&restockMaterial(g,site);
  if (material && rates.buy && room(g,site,'raw')) {
    site.buyProgress += dt*rates.buy/3.7;
    if (site.buyProgress >= 1) {
      buyRaw(g,site,material,6,rates,true);
      site.buyProgress = 0;
    }
  }
  const printers = stockProduction?site.presses.filter(press=>printCapacity(g,site,press)):[];
  for (const press of printers) {
    press.prog += dt * rates.print / Math.max(1,printers.length) / PRESSES[press.model].time * (1 + (press.upgrade||0)*.08);
    if (press.prog >= 1) {
      printBatch(g,site,press,true);
      press.prog = 0;
    }
  }
  const placed=op=>typeof installedFinish==='function'?installedFinish(site,op):site.machines[op];
  const finishers = Object.keys(FINISH).filter(op => placed(op) && count(site.queue[op]));
  const finisherCount = finishers.reduce((total,op)=>total+placed(op),0);
  for (const op of finishers) {
    const locked=typeof finishingLocks==='function'?finishingLocks(site,op):0;
    const free=Math.max(0,placed(op)-locked);
    const throughput = Math.min(free*1.27, rates.finish*free/Math.max(1,finisherCount));
    site.progress[op] += dt*throughput/FINISH[op].time;
    while (site.progress[op] >= 1) {
      finishBatch(g,site,op,true);
      site.progress[op]--;
    }
  }
  if (site.sell && shippingPick(site)) {
    site.shipProgress += dt*Math.min(rates.ship,site.dock*1.55)/2.85;
    if (site.shipProgress >= 1) {
      ship(g,site,undefined,true);
      site.shipProgress = 0;
    }
  }
}

function closeHour(g) {
  for (const site of g.sites) {
    for(const [type,rate] of Object.entries(operatingRates(site)))book(g,type,-rate,site);
    const rates = crewRates(g,site,false,true);
    const demand=typeof marketPulse==='function'?marketPulse(g,site).demand:{};
    for (const p of Object.keys(PRODUCTS)) {
      const max=Math.max(1,Math.round(maxDemand(REGIONS[site.id],p)*(demand[p]??1)));
      const local=typeof competition==='function'?competition(g,site,p):{impact:1,push:0,listed:1};
      const ratio=site.prices[p]/local.listed;
      const refill = Math.max(1,Math.round(max*.62 * local.impact * (1+local.push) / (ratio**1.8) + rates.sales * 1.05));
      site.demand[p] = Math.min(max+Math.floor(rates.sales*2),site.demand[p]+refill);
    }
    site.lastHour=site.hourNet;
    site.hourNet=0;
  }
  book(g,'interest',-interest(g));
  g.lastHour=g.hourNet;
  g.hourNet=0;
}

function step(g,dt,operate=true,closed=false,freezeProduction=false) {
  const from=g.t;
  ensureFinance(g);
  const hour=currentHour(g);
  g.t+=dt;
  if(sameDay(from)!==sameDay(g.t)&&typeof livingDay==='function')livingDay(g);
  for (const trip of g.transfers.filter(item=>item.due<=g.t)) {
    const dest=g.sites.find(site=>site.id===trip.to);
    dest[trip.lane][trip.key]+=trip.qty;
    recordDock(g,dest,'loading','transfer',REGIONS[trip.from].name);
    report(g,dest,'Umlagerung angekommen · '+trip.qty+' Paletten.');
  }
  g.transfers=g.transfers.filter(item=>item.due>g.t);
  if (operate) for (const site of g.sites) {
    studioTick(g,site,dt);
    if(typeof orderTick==='function')orderTick(g,site,dt,closed||freezeProduction);
    tickStation(g,site,dt,closed||freezeProduction);
  }
  if(!closed&&currentHour(g)>hour)closeHour(g);
  advanceFinance(g,from);
  if(sameDay(from)!==sameDay(g.t)&&typeof Career!=="undefined")Career.dayPassed();
}

