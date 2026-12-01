'use strict';

let layoutTool={id:null,r:0,x:0,y:0,spec:'cafe',suggestion:null};
function resetLayoutTool() {layoutTool={id:null,r:0,x:0,y:0,spec:'cafe',suggestion:null};}

const fixtureShort={receipt:'Annahme',raw:'Material',prepress:'Vorstufe',qa:'QS',store:'Fertigware',dispatch:'Packen'};
function shortFixture(item) {
  return fixtureShort[item.id]??item.name.split(' ')[0];
}
function layoutCard(site) {
  const floor=FLOOR_SPECS[site.id];
  const items=fixtures(site);
  const selected=items.find(item=>item.id===layoutTool.id);
  const missing=items.filter(item=>!site.layout.places[item.id]);
  const active=selected??missing[0]??null;
  if(active&&!selected) {
    layoutTool.id=active.id;
    layoutTool.r=0;
  }
  const flow=flowPreview(site,layoutTool.spec);
  const occupancy=new Map();
  for(const item of items) {
    const placed=site.layout.places[item.id];
    if(placed)for(const tile of placementCells(item,placed))occupancy.set(cellKey(...tile),item);
  }
  const out=[];
  const suggestion=layoutTool.suggestion;
  const ghost=active&&suggestion?new Set(placementCells(active,suggestion).map(cell=>cellKey(...cell))):new Set();
  for(let y=0;y<floor.height;y++)for(let x=0;x<floor.width;x++) {
    const key=cellKey(x,y),item=occupancy.get(key),placed=item&&site.layout.places[item.id];
    const load=equalCell([x,y],floor.loading),send=equalCell([x,y],floor.delivery);
    const column=floor.columns.some(cell=>equalCell(cell,[x,y]));
    const origin=placed&&placed.x===x&&placed.y===y, freq=flow.overlaps.get(key)??0;
    const classes=['tile',item?'asset '+item.color:'',item?.id===active?.id&&item?'targeted':'',load||send?'gate':'',column?'column':'',!item&&freq?'trail':'',!item&&freq>2?'hot':'',ghost.has(key)?'ghost':''].filter(Boolean).join(' ');
    const label=item?item.name:load?'Anlieferungstor':send?'Versandtor':column?'Stütze':freq?'Materialweg':'Freies Feld';
    const content=origin?shortFixture(item):load?'IN':send?'OUT':column?'▥':!item&&freq>1?'·':'';
    out.push('<button type="button" class="'+classes+'" data-floor-cell="true" data-act="floor-place" data-key="'+key+'" data-focus="tile-'+key+'" tabindex="'+(layoutTool.x===x&&layoutTool.y===y?'0':'-1')+'" title="'+label+'" aria-label="'+label+', Spalte '+(x+1)+', Zeile '+(y+1)+'">'+content+'</button>');
  }
  const productList=Object.values(BY_ORDER).filter((spec,index,list)=>list.findIndex(item=>item.p===spec.p)===index).map(spec=>option(spec.id,PRODUCTS[spec.p].name,spec.id===layoutTool.spec)).join('');
  const palette=items.map(item=>{
    const placed=site.layout.places[item.id];
    return '<button type="button" class="fixture '+item.color+(item.id===active?.id?' selected':'')+'" data-act="floor-select" data-key="'+item.id+'" data-focus="select-'+item.id+'" aria-pressed="'+(item.id===active?.id)+'"><i></i><span><b>'+item.name+'</b><small>'+item.size.join(' × ')+' Felder'+(placed?'':' · Unplatziert')+'</small></span></button>';
  }).join('');
  const columnStr='repeat('+floor.width+', minmax(33px,1fr))';
  return '<section class="card floor-head"><div><h2>Hallenplanung</h2><p>Stellflächen, Materialwege und freie Tore im Überblick</p></div></section>'+
    '<div class="plan-layout"><div class="plan-main"><section class="card blueprint"><div class="plan-toolbar"><div><strong>'+ (active?active.name:'Keine Anlage ausgewählt')+'</strong><small>'+(active?dims(active,layoutTool.r).join(' × ')+' Felder':'Klicke auf eine Anlage, um sie zu verschieben.')+'</small></div>'+
    '<div class="inline">'+button('floor-rotate','',layoutTool.r?'90° · drehen':'0° · drehen',{disabled:!active})+button('floor-suggest','','Stellfläche vorschlagen',{disabled:!active})+(suggestion?button('floor-apply','','Vorschlag übernehmen',{primary:true}):'')+(active?button('floor-clear','','Auswahl lösen',{css:'subtle'}):'')+'</div></div>'+
    '<div class="grid-scroll"><div class="floor-grid" style="grid-template-columns:'+columnStr+'" aria-label="Begehbarer Hallengrundriss">'+out.join('')+'</div></div><div class="plan-legend"><span><i class="swatch route-swatch"></i> Materialweg</span><span><i class="swatch shared-swatch"></i> Mehrfach genutzter Gang</span><span><i class="swatch gate-swatch"></i> Tor</span></div></section>'+
    '<section class="card value-flow"><div><h2>Materialfluss</h2><p>Warenannahme → Verarbeitung → Kontrolle → Versand</p></div>'+selectChange('floor-product','','Beispielauftrag',productList)+
    '<div class="stats">'+stat('Weg in der aktuellen Vorschau',number(flow.distance)+' m')+stat('Oft genutzte Felder',String([...flow.overlaps.values()].filter(total=>total>2).length))+(flow.missing.length?'<p class="muted">Fehlt vor Ort · '+flow.missing.join(', ')+'</p>':'')+'</div><p>Kürzere Wege im Kundenauftrag sparen interne Transportzeit. Diese Zeit fließt in die Auftragskalkulation ein.</p></section></div>'+
    '<section class="card fixture-list"><div class="card-title"><h2>Anlagen</h2>'+pill(missing.length+' unplatziert',missing.length?'alert':'')+'</div>'+palette+'</section></div>';
}

