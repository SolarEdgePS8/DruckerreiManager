'use strict';


function countText(value,unit) { return number(value)+' '+unit; }
function orderFlow(job) {
  const external=job.partner||job.task?.key==='partner';
  const outside=new Set(job.outsourcedSteps??[]);
  if(job.task?.key==='outsource')outside.add(job.operation);
  function labelFor(label) {
    if(external&&['Druck','Weiterverarbeitung'].includes(label))return label+' · Partnerwerk';
    if(label==='Druck'&&job.press)return label+' · Eigenfertigung';
    if(label==='Weiterverarbeitung'&&outside.size)return label+' · '+[...outside].map(op=>OP_NAMES[op]).join(', ')+' extern';
    return label;
  }
  const active=ORDER_STEPS.indexOf(ORDER_PHASE[job.phase][0]);
  if(g.shop.onboarding) {
    return '<div class="compact-flow"><span>Schritt '+(active+1)+' von '+ORDER_STEPS.length+' · '+labelFor(ORDER_PHASE[job.phase][0])+'</span>'+meter((active+1)/ORDER_STEPS.length)+'</div>';
  }
  return '<ol class="order-flow" aria-label="Arbeitsfolge">'+ORDER_STEPS.map((label,index)=>{
    const finished=index<active||job.phase==='paid';
    return '<li class="'+(finished?'done ':index===active?'current':'')+'"><b>'+(finished?'✓':index+1)+'</b><span>'+labelFor(label)+'</span></li>';
  }).join('')+'</ol>';
}
function offerMargin(spec,bid,cost) {
  return 'Bei Fremdvergabe ca. '+signed(effectiveOfferPrice(g,findSite(),spec,bid)-cost)+' vor Fixkosten';
}
function serviceLabel(spec){
 const terms=contractTerms(spec);if(!terms)return '';
 const en=Career.language()==='en',label=({express:en?'Express SLA':'Express-SLA',quality:en?'Quality SLA':'Qualitäts-SLA',reliable:en?'Delivery SLA':'Liefer-SLA'})[spec.serviceContract];
 const rule=spec.serviceContract==='quality'?(en?'on time, passed QA, no reprint':'pünktlich, QA bestanden, kein Nachdruck'):spec.serviceContract==='reliable'?(en?'on time, no reprint':'pünktlich, kein Nachdruck'):(en?'on time':'pünktlich');
 return '<div class="contract-note" data-no-translate><strong>'+label+'</strong> · +'+Math.round(terms.bonus*100)+'% / −'+Math.round(terms.penalty*100)+'% · '+rule+'</div>'
}
function orderCatalogue(site) {
  const offers=orderAvailable(g,site);
  if(!offers.length)return '<p class="muted">Zurzeit gibt es hier keine weiteren Anfragen.</p>';
  const cards=offers.map(spec=>{
    const maps=site.presses.some(press=>pressSupports(spec,press.model)&&pressPlaced(site,press)&&!pressStartBlock(g,site,press));
    const budget=partnerOrderBudget(g,site,spec);
    const bid=orderBids.get(site.id+'/'+spec.id)??100;
    const local=competition(g,site,spec.p);
    const options=[90,95,100,105,110].map(percent=>option(percent,money(effectiveOfferPrice(g,site,spec,percent)),percent===bid)).join('');
    return '<article class="offer"><div><h3>'+safe(spec.client)+' · '+safe(spec.title)+'</h3><p>'+number(spec.copies)+' Stück · '+spec.size+' · '+spec.color+'</p><p>'+spec.briefing+'</p>'+pill(maps?'Druck im Haus möglich':'Druck im Partnerwerk')+(local.sale&&spec.p===local.specialty?pill('Konkurrenzpreisaktion','alert'):'')+(spec.repeat?pill('Stammkunde','live'):'')+serviceLabel(spec)+'<div class="offer-budget"><small data-offer-margin>'+offerMargin(spec,bid,budget.total)+'</small><small'+(budget.required>g.cash?' class="bad"':'')+'>'+money(budget.required)+' bis zur Rechnung nötig</small></div></div><div>'+
      selectChange('order-bid',spec.id,'Angebot',options)+'<small>'+spec.hours+' Spielstunden Lieferfrist</small><small>'+(spec.pay?'Zahlungsziel '+spec.pay+' h':'Zahlung bei Abholung')+'</small>'+(spec.publicOffer?'<small>Anfrage bis '+clock(spec.expiresAt)+'</small>':'')+
      button('order-new',spec.id,'Auftrag annehmen',{primary:true})+'</div></article>';
  });
  return '<div class="offer-list">'+cards.slice(0,4).join('')+'</div>'+(cards.length>4?
    '<details class="job-more" data-keep="more-offers"><summary>Weitere '+(cards.length-4)+' Anfragen</summary><div class="offer-list">'+cards.slice(4).join('')+'</div></details>':'');
}
function customForm() {
  const regular=ORDER_SPECS.map(spec=>option(spec.id,PRODUCTS[spec.p].name+' · '+spec.title,false));
  const special=EXTRA_PRODUCTS.map(spec=>option(spec.id,spec.title+(spec.legal.length?'':' · Partnerwerk'),false));
  const recipes=[...regular,...special].join('');
  return '<form id="custom-order-form" class="stack"><div class="inline"><label class="field">Produkt<select name="template">'+recipes+'</select></label><label class="field">Auflage<input type="number" name="copies" min="50" max="12000" value="500" required></label><label class="field">Angebot<select name="percent">'+[90,95,100,105,110].map(value=>option(value,value+' % Richtpreis',value===100)).join('')+'</select></label></div><label class="field">Farbigkeit<select name="color"><option value="">Wie Produktvorlage</option><option>1/0 Schwarz</option><option>1/1 Schwarz</option><option>4/0 CMYK</option><option>4/4 CMYK</option><option>5/0 CMYK + Weiß</option><option>5/0 CMYK + Sonderfarbe</option></select></label><label class="field">Projektname<input name="title" maxlength="55" placeholder="Optional"></label><button class="primary" type="submit">Angebot einreichen</button></form>';
}
function archivedOrder(job) { return ['paid','cancelled'].includes(job.phase); }
function queueRank(site,job) {
  if(archivedOrder(job))return 4;
  const press=getOrderPress(site,job);
  if(orderTaskBlock(g,site,job)||handoffWait(g,site,job)||job.productionIssue||
    (['makeready','print'].includes(job.phase)&&pressBlock(g,site,press))||job.phase==='remedy')return 0;
  if(job.phase==='invoice')return 3;
  return job.task||job.production||job.prepPack?2:1;
}
function jobQueue(site,job,archive=false) {
  return '<div class="job-queue">'+site.shop.jobs.filter(ticket=>archivedOrder(ticket)===archive).sort((a,b)=>queueRank(site,a)-queueRank(site,b)||Number(b.priority===true)-Number(a.priority===true)||a.due-b.due).map(ticket=>{
    const spec=BY_ORDER[ticket.spec];
    const hidden=archive&&!(spec.client+' '+spec.title+' '+ORDER_PHASE[ticket.phase][1]).toLocaleLowerCase('de').includes(archiveQuery.trim().toLocaleLowerCase('de'));
    return '<button'+(hidden?' hidden':'')+' type="button" class="small" data-act="order-select" data-key="'+ticket.id+'" aria-pressed="'+(ticket===job)+'"><b>'+spec.client+'</b> · '+(ticket.priority===true?'★ ':'')+(queueRank(site,ticket)===0?'Klärung · ':'')+orderStatus(ticket)+'</button>';
  }).join('')+'</div>';
}
let archiveQuery='';
function filterArchive(query) {
  archiveQuery=query;
  const archive=el('archive-filter')?.closest('details');
  for(const node of archive?.querySelectorAll('.job-queue button')??[]) {
    const job=findSite()?.shop.jobs.find(item=>item.id===Number(node.dataset.key));
    const spec=job&&BY_ORDER[job.spec];
    const name=(node.textContent+' '+(spec?.title??'')).toLocaleLowerCase('de');
    node.hidden=!name.includes(query.trim().toLocaleLowerCase('de'));
  }
}
function orderArchive(site,job) {
  const entries=site.shop.jobs.filter(archivedOrder);
  if(!entries.length)return '';
  return '<details class="job-more" data-keep="closed-orders"><summary>Archiv · '+entries.length+'</summary><label class="field">Archiv filtern<input type="search" id="archive-filter" value="'+safe(archiveQuery)+'" placeholder="Kunde oder Auftrag"></label>'+jobQueue(site,job,true)+'</details>';
}
function jobChoice(site,job) {
  const spec=BY_ORDER[job.spec];
  const rep=g.sites.flatMap(branch=>branch.people).find(person=>person.id===job.soldBy);
  const press=getOrderPress(site,job);
  const route=spec.route.map(op=>OP_NAMES[op]).join(' → ');
  const placement=job.imposition??imposition(spec,job.orientation);
  return '<details class="job-more" data-keep="ticket-'+job.id+'"><summary>Auftragskarte und Kalkulation</summary><div class="job-data"><section><h3>Produktionsdaten</h3><div class="stats">'+
    stat('Produkt',PRODUCTS[spec.p].name)+stat('Endformat offen',spec.box.join(' × ')+' mm')+stat('Auflage',countText(spec.copies,'Stück'))+stat('Farben',spec.color)+
    stat('Bedruckstoff',spec.legal.length?STOCK[spec.stock].name:'Nach Spezifikation des Partnerwerks')+
    (spec.legal.length?stat('Nutzen',placement.up+' pro '+(STOCK[spec.stock].unit==='m'?'Laufmeter':'Bogen')):'')+
    stat('Verarbeitung',route||'Nach Produktvorgabe')+stat('Maschinendurchgänge',press?String(pressPasses(spec,press.model)):'—')+stat('Druckverfahren',press?PRESSES[press.model].method:spec.legal.filter(id=>pressSupports(spec,id)).map(id=>PRESSES[id].name).join(' / ')||'Spezialproduktion im Partnerwerk')+
    stat('Toleranz Farbe / Passer',number(spec.tolerance[0])+' ΔE00 / '+number(spec.tolerance[1])+' mm')+'</div></section><section><h3>Kalkulation</h3><div class="stats">'+
    (job.soldBy?stat('Angenommen vom Vertrieb',safe(rep?.name??'Vertriebsteam')):'')+
    (Number.isFinite(job.standardDue)?stat('Ursprüngliche Frist',clock(job.standardDue))+stat('Zugesagter Termin',clock(job.due)):'')+
    stat('Auftragspreis',money(job.price))+stat('Geplante direkte Kosten',money(job.plan||estimate(site,job).all))+stat('Bisher verbraucht',money(count(job.costs)))+
    stat('Makulatur und Zuschuss',countText(job.scrap,STOCK[spec.stock].unit))+stat('Druckbogen-Seiten / Durchläufe',number(job.impressions))+stat('Interner Materialweg',number(job.meters||0)+' m · '+number(job.transportMinutes||0)+' min')+
    Object.keys(job.costs).map(key=>stat(JOB_LABELS[key]||key,money(job.costs[key]))).join('')+stat('Deckungsbeitrag nach Istkosten',signed(job.price-count(job.costs)))+'</div><p>Die zugeordnete Arbeitszeit fließt in die Auftragskalkulation. Sie wird nicht noch einmal von der Kasse abgebucht.</p></section></div></details>';
}
function orderTaskPanel(site,job) {
  const phase=job.phase, spec=BY_ORDER[job.spec], press=getOrderPress(site,job), mat=STOCK[spec.stock];
  const calc=estimate(site,job);
  if(job.task) {
    const block=orderTaskBlock(g,site,job);
    const pausedPress=['makeready','print'].includes(job.task.key)&&press&&pressBlock(g,site,press);
    const progress=job.task.run?'<p>'+countText(job.good??0,mat.unit)+' gut · '+countText(job.remaining??job.target,mat.unit)+' offen · '+countText(job.scrap,mat.unit)+' Makulatur und Zuschuss</p>':'';
    if(pausedPress)return '<div class="issue"><strong>'+safe(pausedPress)+'</strong>'+progress+'</div>'+controlsForService(site,press)+(press.service?button('order-wait',job.id,'Service abwarten'):'');
    const ratio=(g.t-job.task.start)/(job.task.end-job.task.start);
    if(block&&(job.task.founderCover||job.task.founder&&!job.task.automatic)&&!founderHours(g).here)return '<div class="issue"><strong>'+safe(block)+'</strong></div>'+button('order-wait',job.id,'Bis 08:00 warten');
    if(block&&g.playerDispatch&&jobWorkRole(job,job.task.key)) {
      return '<div class="next-box"><strong>'+safe(block)+'</strong>'+progress+
        button('reassign-job',job.id,'Ausgewählter Figur zuweisen',{primary:true})+'</div>';
    }
    if(block) {
      return '<div class="next-box"><div><h3>'+ORDER_PHASE[phase][1]+' wartet</h3><p>'+ROLES[job.task.automatic][0]+' ist in dieser Schicht nicht besetzt oder der Standort ist pausiert.</p></div>'+button('tab','staff','Schichtplan öffnen')+button('order-wait',job.id,'Eine Stunde weiter')+'</div>';
    }
    return '<div class="next-box"><p>Fertig in '+timeLeft(job.task.end-g.t)+'.</p>'+meter(ratio)+progress+
      button('order-wait',job.id,'Bis zum nächsten Schritt',{primary:true})+'</div>';
  }
  const main=(action,label,disabled=false)=>button('order-do',job.id+'/'+action,label,{primary:true,disabled});
  const sec=(action,label)=>button('order-do',job.id+'/'+action,label,{css:'subtle'});
  const boxes=(...items)=>'<div class="job-actions">'+items.join('')+'</div>';
  if(phase==='preflight') {
    const offer=prepOffer(job);
    if(g.playerDispatch)return boxes(main('preflight','PDF prüfen · 4 € · ca. 5 Min.'));
    return boxes(button('prep-pack',job.id,'Vorstufe komplett beauftragen · '+money(offer.cost)+' · ca. '+offer.minutes+' Min.',{primary:true}),sec('preflight','PDF prüfen · 4 € · ca. 5 Min.'));
  }
  if(phase==='correction') {
    const [title,,action]=PREFLIGHT[spec.file];
    return '<div class="issue"><strong>'+title+'</strong></div>'+boxes(main('correct',action));
  }
  if(phase==='proof')return boxes(main('proof',(spec.proof==='contract'?'Farbproof erstellen':'Ansichtsproof erstellen')+' · '+money(calc.proof)));
  if(phase==='approval')return boxes(main('approval','Kundenfreigabe anfordern'));
  if(phase==='plan') {
    const choices=site.presses.filter(machine=>pressSupports(spec,machine.model)&&pressPlaced(site,machine));
    const required=spec.legal.filter(model=>pressSupports(spec,model)).map(model=>PRESSES[model].name).join(' / ');
    const unplaced=site.presses.some(machine=>pressSupports(spec,machine.model)&&!pressPlaced(site,machine));
    const partnerCost=partnerPrice(g,site,spec);
    const avail=stockForOrder(site,job);
    const need=calc.base+calc.waste;
    const selected=choices.find(machine=>machine===press&&!pressStartBlock(g,site,machine)&&(!machine.reserved||machine.reserved===job.id));
    const opts=option('','Druckmaschine wählen',!selected)+choices.map(machine=>option(machine.id,PRESSES[machine.model].name+' · Nr. '+machine.id,machine===selected,
      Boolean(machine.reserved&&machine.reserved!==job.id||pressStartBlock(g,site,machine)))).join('');
    const orient=job.orientation??'best';
    if(!required) {
      return '<p class="muted">Keine Anlage im Sortiment für '+safe(spec.color)+'.</p>'+boxes(main('partner','Partnerwerk · '+money(partnerDeposit(partnerCost))+' Anzahlung'))+
        '<p class="muted">Gesamt '+money(partnerCost)+' · Rest bei Zahlungseingang</p>';
    }
    const layout=mat.unit==='m'?'':'<details class="job-more" data-keep="layout-'+job.id+'"><summary>Ausschießen · '+calc.imposed.up+' Nutzen pro Bogen</summary><p>Bogenformat '+mat.width+' × '+mat.height+' mm</p>'+
      selectChange('order-layout',job.id,'Bogenausrichtung',option('best','Höchste Nutzenausbeute',orient==='best')+option('normal','Grundausrichtung · '+imposition(spec,'normal').up+' Nutzen',orient==='normal')+option('rotated','Um 90° gedreht · '+imposition(spec,'rotated').up+' Nutzen',orient==='rotated'))+'</details>';
    return '<div class="planning"><div>'+selectChange('order-press',job.id,'Kompatible Druckmaschine',opts)+(choices.length?'':('<p class="muted">Passend für '+safe(spec.color)+': '+safe(required)+'</p>'+button('tab',unplaced?'layout':'machines',unplaced?'Maschine aufstellen':'Maschinenpark öffnen')))+'</div>'+
      '<div class="material-slip"><strong>'+mat.name+'</strong><p>'+countText(avail,mat.unit)+' verfügbar · '+countText(need,mat.unit)+' einplanen</p><p>'+countText(calc.base,mat.unit)+' netto · '+countText(calc.waste,mat.unit)+' Zuschuss</p></div></div>'+
      boxes(main('plan','Eigenfertigung einplanen',!selected||avail<need),choices.length?sec('stock','Material beschaffen'):'',
        sec('partner','Komplett ans Partnerwerk · '+money(partnerDeposit(partnerCost))+' anzahlen'))+
      '<p class="muted">Partnerwerk insgesamt '+money(partnerCost)+'. Der Rest wird beim Zahlungseingang fällig.</p>'+layout;
  }
  if(phase==='ctp')return boxes(main('ctp','Druckformen auftragen · '+money(calc.forms)));
  if(['makeready','print'].includes(phase)&&press&&pressStartBlock(g,site,press)) {
    return '<div class="issue"><strong>'+safe(pressStartBlock(g,site,press))+'</strong></div>'+boxes(press.fault||press.service?controlsForService(site,press):button('tab','machines','Maschinenpark'));
  }
  if(phase==='makeready')return '<p>'+countText(calc.setup,mat.unit)+' Einrichtezuschuss · '+money(5)+' Rüstkosten</p>'+boxes(main('makeready','Maschine einrichten'),sec('stock','Material nachbestellen'));
  if(phase==='print') {
    const styles=Object.entries(RUN_MODES).map(([id,values])=>option(id,values[0],id===job.mode)).join('');
    return selectChange('order-mode',job.id,'Produktionsmodus',styles)+
      boxes(main('print','Auflage starten'),sec('stock','Material nachbestellen'),button('tab','machines','Maschinenzustand'));
  }
  if(phase==='finish') {
    const op=spec.route[job.parts];
    const has=installedFinish(site,op)>0;
    const outsourced=money(26+job.target*.065);
    const crease=op==='fold'&&foldNeedsCrease(job);
    return (crease?'<div class="issue"><strong>Falz quer zur Laufrichtung</strong></div>':'')+
      boxes(has?main('finish',OP_NAMES[op]):main('outsource','Extern vergeben · '+outsourced),has?sec('outsource','Extern vergeben · '+outsourced):site.machines[op]?button('tab','layout','Anlage aufstellen'):button('finish-machine',op,FINISH[op].name+' kaufen · '+money(FINISH[op].price),{disabled:spendingRoom(g)<FINISH[op].price}),crease?sec('crease','Rillen · 14,50 €'):'');
  }
  if(phase==='qa')return boxes(main('qa','Stichprobe prüfen · 3 €'));
  if(phase==='remedy') {
    const issue=job.quality;
    return '<div class="issue"><strong>'+safe(issue?.cause||'Abweichung')+'</strong></div>'+
      boxes(main('reprint','Nachdruck einplanen',Boolean(press?.fault||press?.service)),!issue?.blocker?sec('discount','Nachlass anbieten'):'',press&&(press.fault||press.service)?controlsForService(site,press):'');
  }
  if(phase==='dispatch')return boxes(main('dispatch',spec.pay?'Versand und Rechnung':'Abholung und Rechnung'));
  if(phase==='cancelled')return '<p>Dieser Auftrag ist aus der Produktion genommen.</p>';
  if(phase==='invoice') {
    const estimated=forecastOperatingCost(g,job.invoice);
    const short=spendingRoom(g)<estimated;
    return '<div class="next-box"><div><h3>Offene Forderung · '+money(job.price)+'</h3><p>Zahlung fällig '+clock(job.invoice)+'</p><p>Geschätzte laufende Kosten bis dahin · '+money(estimated)+'</p>'+
      (job.partnerBalance?'<p>Restzahlung an Partnerwerk bei Zahlungseingang · '+money(job.partnerBalance)+'</p>':'')+'</div>'+
      (short?'<div class="issue"><strong>Mögliche Liquiditätslücke · '+money(estimated-g.cash)+'</strong><p>Schichtende und besetzte Schichten sind eingerechnet.</p></div>'+button('tab','money','Liquidität prüfen'):'')+
      '<div class="inline">'+button('payment-wait',site.id+'/'+job.id,'Bis zur Zahlung vorspulen',{primary:true,disabled:!speed&&g.cash>=0})+button('factor',job.id,'Sofort auszahlen · 6,5 % Gebühr',{css:'subtle'})+'</div></div>';
  }
  return '<div class="earned"><div><strong>'+money(job.price)+'</strong><small>Zahlungseingang</small></div><div><strong>'+signed(job.price-count(job.costs))+'</strong><small>Deckungsbeitrag vor Fixkosten</small></div></div>';
}
function decisionPanel(site,job) {
  const spec=BY_ORDER[job.spec];
  const manual=()=>'<details class="job-more" data-keep="manual-'+job.id+'"><summary>Einzelschritte und Fertigungsdaten</summary>'+orderTaskPanel(site,job)+'</details>';
  if(!g.playerDispatch&&(job.prepPack||job.production)) {
    const press=getOrderPress(site,job);
    const runningBlock=orderTaskBlock(g,site,job);
    const equipmentBlock=!job.task&&['makeready','print'].includes(job.phase)?pressStartBlock(g,site,press):'';
    const fullBuffer=!job.task&&job.phase==='print'&&orderBufferUsed(site,job)>=orderBufferCapacity(site);
    const staffBlock=handoffWait(g,site,job);
    const blocked=runningBlock||equipmentBlock||(fullBuffer?'Auftragszwischenlager voll':staffBlock);
    let next=button('decision-wait',job.id,'Bis zur nächsten Entscheidung',{primary:true,disabled:!site.active});
    if(runningBlock||equipmentBlock)next=orderTaskPanel(site,job);
    else if(fullBuffer)next=button('tab','warehouse','Zwischenlager prüfen',{css:'small'});
    else if(staffBlock)next='<div class="inline">'+button('staff-wait','','15 Spielminuten weiter',{css:'small',disabled:!site.active})+button('tab','staff','Personal und Schichten',{css:'small subtle'})+'</div>';
    return '<div class="decision-running">'+(blocked?'<strong>'+safe(blocked)+'</strong>':job.task?'<small>Noch '+timeLeft(job.task.end-g.t)+'</small>':'')+
      (job.task?meter((g.t-job.task.start)/(job.task.end-job.task.start)):'')+
      next+
      (!site.active?'<p>Standortautomatik pausiert</p>':'')+
      button('production-manual',job.id,'Weitere Schritte selbst steuern',{css:'small subtle'})+'</div>';
  }
  if(!g.playerDispatch&&job.phase==='preflight'&&!job.task) {
    const offer=prepOffer(job);
    return '<div class="decision-card"><strong>Daten prüfen und Freigabe einholen</strong><small>'+money(offer.cost)+' · ca. '+offer.minutes+' Spielminuten</small>'+
      button('prep-pack',job.id,'Vorstufe beauftragen',{primary:true})+'</div>'+manual();
  }
  if(job.phase==='plan'&&!job.task) {
    const candidates=site.presses.filter(press=>pressSupports(spec,press.model)&&pressPlaced(site,press)&&!pressStartBlock(g,site,press)&&(!press.reserved||press.reserved===job.id));
    const chosen=candidates.find(press=>press.id===job.press)??candidates[0];
    const preview=productionQuote(g,site,job,chosen);
    const risk=minutes=>Math.ceil((job.due-g.t)/HOUR*60)<minutes?pill('Termin gefährdet','alert'):'';
    const box=(title,price,minutes,own,body)=>{
      const outlay=own?price:preview.partnerAdvance+3+dispatchFee(spec);
      const gap=moneyRound(outlay+forecastOperatingCost(g,g.t+minutes*HOUR/60)-spendingRoom(g));
      const liquidity=gap>0?'<small class="bad">Bis zum Versand fehlen voraussichtlich '+money(gap)+'</small>':'';
      return '<article class="decision-card"><strong>'+title+'</strong><div class="decision-metrics"><b>'+money(price)+'</b><small>ca. '+minutes+' Spielmin.</small></div>'+risk(minutes)+liquidity+body+
      button('production-start',job.id+'/'+(own?'own':'partner'),own?'Eigenfertigung freigeben':'Partnerwerk beauftragen',{primary:own?Boolean(chosen):!chosen,disabled:own?!chosen:spendingRoom(g)<preview.partnerAdvance})+'</article>';
    };
    const partnerPriceWithHandling=preview.partner+3+dispatchFee(spec);
    const own=chosen?box('Eigenfertigung',preview.own,preview.ownMinutes,true,
      (candidates.length>1?selectChange('order-press',job.id,'Druckmaschine',candidates.map(item=>option(item.id,PRESSES[item.model].name+' · Nr. '+item.id,item===chosen)).join('')):'<small>'+PRESSES[chosen.model].name+' · Nr. '+chosen.id+'</small>')+
      selectChange('order-mode',job.id,'Laufstrategie',Object.entries(RUN_MODES).map(([id,mode])=>option(id,mode[0],id===job.mode)).join(''))+
      '<small>'+(preview.outside.length?(g.playerDispatch?'Extern erforderlich: ':'Extern eingeplant: ')+preview.outside.map(op=>OP_NAMES[op]).join(', '):'Weiterverarbeitung im Haus')+'</small>'):
      '<article class="decision-card"><strong>Eigenfertigung</strong><small>Keine passende einsatzbereite Maschine</small>'+button('tab','machines','Maschinenpark')+'</article>';
    const partner=box('Partnerwerk',partnerPriceWithHandling,preview.partnerMinutes,false,'<small>'+money(preview.partnerAdvance)+' sofort · Rest bei Zahlungseingang</small>');
    return '<div class="decision-caption"><strong>'+money(job.price)+' Auftragswert</strong><small>Geschätzte Kosten für Fertigung, Prüfung und Versand</small></div><div class="decision-options">'+
      (chosen?own+partner:partner+own)+'</div>'+manual();
  }
  return (job.productionIssue?'<div class="issue">'+safe(job.productionIssue)+'</div>':'')+orderTaskPanel(site,job);
}
function qualityReadout(job) {
  if(!job.quality||job.quality.delta===null)return '';
  const spec=BY_ORDER[job.spec];
  return '<div class="quality-readout"><div><small>Farbabweichung</small><b>'+number(job.quality.delta)+' ΔE00</b><small>Vorgabe ≤ '+number(spec.tolerance[0])+'</small></div>'+
    '<div><small>Passer</small><b>'+job.quality.register.toFixed(2).replace('.',',')+' mm</b><small>Vorgabe ≤ '+spec.tolerance[1].toFixed(2).replace('.',',')+' mm</small></div></div>';
}
function maintenancePlanControls(press) {
  const plan=press.maintenancePlan;
  if(plan)return '<div class="inline">'+pill('Wartung · '+clock(plan.at),'alert')+button('maintenance-cancel',press.id,'Termin aufheben',{css:'small'})+'</div>';
  if(press.fault||press.service)return '';
  return button('maintenance-menu',press.id,'Wartungsfenster planen · intern '+money(7),{css:'subtle'});
}
function controlsForService(site,press) {
  const waiting=repairWaiting(g,site,press);
  if(press.service&&!waiting)return button('service-wait',press.id,'Bis Serviceende',{css:'small'});
  const free=maintenanceCrew(g,site).some(person=>g.playerDispatch?
    !dispatchReason(g,site,'maintenance',person.id,null,press):!site.presses.some(machine=>machine.technician===person.id));
  const inHouse=waiting&&g.playerDispatch&&free?button('machine-service',press.id+'/internal','Reparatur übernehmen',{primary:true}):
    !press.service&&free?button('machine-service',press.id+'/internal','Betriebstechnik · '+money(press.fault?18:7),{primary:Boolean(press.fault)}):'';
  const external=button('machine-service',press.id+(press.fault?'/repair':'/maint'),press.fault?'Kundendienst · 58 €':'Externe Wartung · 16 €',{css:'subtle'});
  return inHouse+external+(press.fault&&!free?button('tab','staff','Technik einteilen',{css:'small'}):'');
}
function dispatchControls(site){
 const en=Career.language()==='en',t=(de,enText)=>en?enText:de;
 const labels={deadline:t('Liefertermin','Deadline'),value:t('Auftragswert','Order value'),short:t('Kleine Auflagen','Small batches')};
 return '<details class="dispatch-settings job-more" data-keep="dispatch-settings" data-no-translate><summary>'+t('Produktionsreihenfolge','Production queue')+' · '+labels[dispatchPolicy(site)]+'</summary><p>'+t('Wirkt auf die Automatik. Fällige Aufträge (≤ 2 h) und Aufträge ab 4 h Wartealter bleiben geschützt. Maximal zwei Prioritätsaufträge je Standort. Laufende Arbeit wird nicht unterbrochen.','Applies to automation. Jobs due within 2 h or aged 4 h are protected. At most two priority jobs per site. Running tasks are not interrupted.')+'</p>'+selectChange('dispatch-policy','',t('Strategie','Policy'),DISPATCH_POLICIES.map(k=>option(k,labels[k],dispatchPolicy(site)===k)).join(''))+'</details>';
}
function renderDesk(site) {
  const job=g.shop.selected[site.id]===0?null:activeOrder(g,site);
  const pending=site.shop.jobs.filter(item=>!['paid','invoice','cancelled'].includes(item.phase)).length;
  const receivables=site.shop.jobs.filter(item=>item.phase==='invoice').reduce((sum,item)=>sum+item.price,0);
  const attention=site.shop.jobs.filter(item=>queueRank(site,item)===0).length;
  const overview='<div class="desk-overview">'+pill(pending+' in Arbeit')+(attention?pill(attention+' blockiert','alert'):'')+(receivables?button('tab','money',money(receivables)+' offen',{css:'small subtle'}):'')+'</div>';
  const finance=g.cash<0?'<div class="issue"><strong>'+(spendingRoom(g)>0?'Überziehung genutzt':'Überziehungslinie ausgeschöpft')+'</strong>'+button('tab','money','Finanzen',{css:'small'})+'</div>':'';
  const inbox='<div class="job-queue desk-actions">'+(job?button('order-board','','Auftragsbörse'):'')+button('order-custom','','Eigenes Angebot')+'</div>';
  const queue=overview+careerShortcut(site)+finance+dispatchControls(site)+jobQueue(site,job)+orderArchive(site,job);
  if(!job) {
    return '<div class="desk-layout"><div class="desk-main">'+(speed?'':'<div class="inline">'+button('speed',1,'Schicht starten',{primary:true})+'</div>')+inbox+queue+'<section class="card desk-card"><div class="kicker">AUFTRAGSEINGANG</div><h2>Was druckst du als Nächstes?</h2>'+orderCatalogue(site)+'</section></div></div>';
  }
  const spec=BY_ORDER[job.spec];
  const subtitle=number(spec.copies)+' Stück · '+spec.size+' · '+spec.color;
  const deadline=['invoice','paid'].includes(job.phase)?'Ausgeliefert':'Liefertermin '+clock(job.due);
  const ledger=job.archive.slice(0,8).map(row=>'<div class="news-line"><span>'+safe(row.text)+'</span><small>'+clock(row.t).split(' · ')[1]+'</small></div>').join('');
  const canMove=!job.task&&['preflight','proof','approval','plan'].includes(job.phase);
  const elsewhere=g.sites.filter(branch=>branch!==site);
  const manage=!job.task&&!['invoice','paid','cancelled'].includes(job.phase)?'<details class="job-more" data-keep="manage-'+job.id+'"><summary>Auftrag verwalten</summary><div class="job-actions">'+
    (canMove&&elsewhere.length?selectChange('order-site',job.id,'Standortwechsel',option('','Ziel wählen',true)+elsewhere.map(branch=>option(branch.id,REGIONS[branch.id].name,false)).join('')):'')+button('order-cancel',job.id,'Stornieren',{css:'warn'})+'</div></details>':'';
  return '<div class="desk-layout has-order"><div class="desk-main">'+
    '<article class="card desk-card"><div class="job-head"><div><p class="kicker">'+spec.client+' · Auftrag '+String(job.id).padStart(3,'0')+'</p><h2>'+safe(spec.title)+'</h2><p>'+subtitle+'</p></div>'+pill(deadline,g.t>job.due&&!['invoice','paid','cancelled'].includes(job.phase)?'alert':'')+'</div>'+
    '<section class="job-focus"><h3>'+orderStatus(job)+'</h3>'+serviceLabel(spec)+(activeDispatch(job)?'<div class="priority-control" data-no-translate>'+button('job-priority',job.id,job.priority===true?(Career.language()==='en'?'Remove priority':'Priorität entfernen'):(Career.language()==='en'?'Prioritise job':'Auftrag priorisieren'),{disabled:!job.priority&&dispatchOverview(g,site).priority>=2,css:'small'})+'</div>':'')+(g.playerDispatch&&!archivedOrder(job)&&job.phase!=='invoice'?operatorPicker(site):'')+
    ((['preflight','correction','proof','approval','plan'].includes(job.phase))?careerShortcut(site):'')+decisionPanel(site,job)+qualityReadout(job)+'</section>'+orderFlow(job)+
    jobChoice(site,job)+manage+(ledger?'<details class="job-more" data-keep="log-'+job.id+'"><summary>Auftragsverlauf</summary>'+ledger+'</details>':'')+'</article></div>'+
    '<aside class="card desk-queue" aria-label="Auftragsliste"><h2>Auftragsliste</h2>'+inbox+queue+'</aside></div>';
}

function orderStatus(job) {
  if(job.task?.key==='partner')return speed?'Partnerwerk produziert':'Partnerauftrag pausiert';
  return ORDER_PHASE[job.phase][1]+(job.task?(speed?' läuft':' · pausiert'):'');
}
function operatorPicker(site) {
  const people=site.people.map(person=>{
    const blocked=personalControlBlock(g,person);
    return option(person.id,person.name+' · '+(blocked||ROLES[person.role][0]),person.id===selectedOperator,
      Boolean(blocked)||!onShift(person,g.t)||available(g,person)<=.45);
  });
  const founder=!site.shop.founderRetired?option(0,'Chef',selectedOperator===0,!founderHours(g).here):'';
  return selectChange('operator','','Figur für den nächsten Einsatz',option('','Figur wählen',selectedOperator===null,true)+founder+people.join(''));
}
function renderWorkbench(site) {
  const visible=site.shop.jobs.filter(job=>!['paid','cancelled'].includes(job.phase));
  const sorted=visible.sort((a,b)=>queueRank(site,a)-queueRank(site,b)||a.due-b.due);
  const picked=sorted.find(job=>job.id===g.shop.selected[site.id])??sorted[0];
  const actions='<div class="workbench-actions">'+button('hall-offers','','Auftrag holen',{primary:!picked})+
    button('order-custom','','Eigenes Angebot',{css:'subtle'})+'</div>';
  const lead=productionLead(g,site);
  const assist=site.shop.jobs.find(job=>job.task?.founderCover&&!orderTaskBlock(g,site,job));
  const helping=assist?pill('Chef hilft im Bereich '+safe(ROLES[assist.task.automatic][0])):'';
  const team=g.playerDispatch?operatorPicker(site):site.shop.staffProduction&&site.people.length?'<div class="bench-team"><span>'+(site.people.length===1?'Allrounder übernimmt Produktion':lead?safe(lead.name)+' teilt die Arbeit ein':g.founderAssistance&&!site.shop.founderRetired?'Chef unterstützt den Aufbau':'Produktionsleitung fehlt in dieser Schicht')+'</span>'+button('tab','staff','Team',{css:'small subtle'})+'</div>'+
    selectChange('idle-route','','Fertigungsstrategie',Object.entries(IDLE_ROUTES).map(([key,label])=>option(key,label,key===(site.shop.idleRoute??'balanced'))).join('')):'';
  const streak=site.shop.bestDeliveryStreak?'<div class="delivery-streak"><span>Lieferungen in Serie <strong>'+(site.shop.deliveryStreak??0)+'</strong></span><small>'+(site.shop.deliveryStreak>=3?'Folgeanfragen kommen früher':'Bestserie '+site.shop.bestDeliveryStreak)+'</small></div>':'';
  if(!picked) {
    const unplaced=site.presses.find(press=>!pressPlaced(site,press));
    const install=unplaced?button('floor-open','p'+unplaced.id,'Druckmaschine aufstellen'):button('tab','machines','Maschinen kaufen');
    const latest=site.shop.jobs.findLast(job=>job.phase==='paid');
    const result=latest?'<div class="bench-receipt"><span>Bezahlt · '+safe(BY_ORDER[latest.spec].title)+'</span><strong>'+money(latest.price-(latest.factorFee||0))+'</strong>'+
      button('hall-ticket',latest.id,'Abrechnung',{css:'small subtle'})+'</div>':'';
  return '<div class="bench-empty">'+team+helping+streak+result+'<h3>Kein offener Auftrag</h3>'+actions+
      '<div class="bench-alternative">'+install+(!team||g.playerDispatch?button('tab','staff','Personal'):'')+'</div></div>';
  }
  const spec=BY_ORDER[picked.spec];
  const detail=button('hall-ticket',picked.id,'Auftragskarte',{css:'subtle small'});
  const queue=visible.length>1?selectChange('bench-order','','Aktiver Auftrag',visible.map(job=>option(job.id,BY_ORDER[job.spec].title,job===picked)).join('')):'';
  return team+helping+streak+actions+queue+'<article class="bench-job"><div class="bench-job-top"><div><div class="kicker">'+safe(spec.client)+'</div><h3>'+safe(spec.title)+'</h3><p>'+countText(spec.copies,'Stück')+' · '+spec.size+'</p></div>'+detail+'</div>'+
    '<div class="bench-status"><strong>'+orderStatus(picked)+'</strong>'+(picked.phase==='invoice'?'':pill((picked.standardDue?'Zugesagt · ':'')+clock(picked.due),g.t>picked.due||picked.standardDue?'alert':''))+'</div>'+
    '<div class="bench-work">'+decisionPanel(site,picked)+qualityReadout(picked)+'</div></article>';
}

