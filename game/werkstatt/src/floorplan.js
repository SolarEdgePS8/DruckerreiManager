'use strict';

const FLOOR_SPECS={
  hafen:{ width:13, height:8, loading:[0,2], delivery:[12,5], columns:[[5,0],[8,7]] },
  mitte:{ width:12, height:8, loading:[0,4], delivery:[11,4], columns:[[4,0],[8,7],[5,7]] },
  west:{ width:15, height:9, loading:[0,2], delivery:[14,6], columns:[[5,0],[10,8]] },
  nord:{ width:15, height:9, loading:[0,3], delivery:[14,6], columns:[[5,0],[10,8]] },
  sued:{ width:16, height:10, loading:[0,2], delivery:[15,7], columns:[[5,0],[11,9]] }
};
const CORE_FIXTURES={
  breakroom:{name:'Pausenbereich',size:[2,1],role:'break',color:'mint'},
  office:{name:'Chefbüro',size:[2,2],role:'office',color:'mint'},
  receipt:{name:'Warenannahme',size:[2,1],role:'buy',color:'sand'},
  raw:{name:'Materiallager',size:[2,1],role:'buy',color:'sand'},
  prepress:{name:'Vorstufe',size:[2,1],role:'prepress',color:'mint'},
  qa:{name:'Qualität',size:[2,1],role:'quality',color:'mint'},
  store:{name:'Fertigwarenlager',size:[2,1],role:'warehouse',color:'sand'},
  dispatch:{name:'Packtisch',size:[2,1],role:'ship',color:'rust'}
};
const PRESS_SIZES={toner:[2,1],tonerPro:[2,1],offset:[3,2],inkjet:[3,1],flexo:[3,2]};
const FINISH_SIZES={cut:[2,1],fold:[2,1],die:[2,2]};
const cellKey=(x,y)=>x+','+y;
const inFloor=(floor,x,y)=>x>=0&&y>=0&&x<floor.width&&y<floor.height;
const equalCell=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const floorPresets={receipt:[0,.13],raw:[1,.39],prepress:[3,.01],qa:[7,.01],store:[-3,.16],dispatch:[-2,.75],office:[1,.80],breakroom:[4,.92]};

function fixtures(site) {
  const fixed=Object.entries(CORE_FIXTURES).map(([id,data])=>({id,...data,type:'core'}));
  const presses=site.presses.map(press=>({id:'p'+press.id,name:PRESSES[press.model].name,size:PRESS_SIZES[press.model],role:'print',type:'press',ref:press.id,color:'blue'}));
  const finishing=Object.keys(FINISH).flatMap(op=>Array.from({length:site.machines[op]},(_,i)=>({
    id:'f-'+op+'-'+i,name:FINISH[op].name+(site.machines[op]>1?' '+(i+1):''),size:FINISH_SIZES[op],role:'finish',type:'finish',ref:op,color:'violet'
  })));
  return [...fixed,...presses,...finishing];
}
function dims(fixture,rot) { return rot?[fixture.size[1],fixture.size[0]]:fixture.size; }
function placementCells(fixture,placement) {
  const [w,h]=dims(fixture,placement.r);
  const cells=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)cells.push([placement.x+x,placement.y+y]);
  return cells;
}
function blockedFloor(site,places=site.layout?.places??{},ignore='') {
  const floor=FLOOR_SPECS[site.id],target=new Set(floor.columns.map(pair=>cellKey(...pair)));
  for(const fixture of fixtures(site)) {
    const placed=places[fixture.id];
    if(!placed||fixture.id===ignore)continue;
    for(const cell of placementCells(fixture,placed)) target.add(cellKey(...cell));
  }
  return target;
}
function sides(floor,blocked,[x,y]) {
  return [[x+1,y],[x,y+1],[x-1,y],[x,y-1]].filter(([i,j])=>inFloor(floor,i,j)&&!blocked.has(cellKey(i,j)));
}
function entries(floor,blocked,fixture,placement) {
  const positions=placementCells(fixture,placement).flatMap(cell=>sides(floor,blocked,cell));
  const seen=new Set();
  return positions.filter(cell=>{const k=cellKey(...cell);if(seen.has(k))return false;seen.add(k);return true;});
}
function trace(floor,blocked,start,end) {
  const targets=new Set(end.map(pair=>cellKey(...pair)));
  const seen=new Map();
  const walk=[];
  for(const cell of start) {
    const k=cellKey(...cell);
    if(!seen.has(k)) { seen.set(k,{cell,parent:null});walk.push(k); }
  }
  for(let i=0;i<walk.length;i++) {
    const k=walk[i],here=seen.get(k);
    if(targets.has(k)) {
      const route=[];
      for(let node=here;node;node=node.parent)route.unshift(node.cell);
      return route;
    }
    for(const cell of sides(floor,blocked,here.cell)) {
      const next=cellKey(...cell);
      if(!seen.has(next)) { seen.set(next,{cell,parent:here});walk.push(next); }
    }
  }
  return [];
}
function canPlace(site,id,x,y,rotation) {
  const floor=FLOOR_SPECS[site.id],fixture=fixtures(site).find(item=>item.id===id);
  if(!floor||!fixture||!Number.isInteger(x)||!Number.isInteger(y))return 'Wähle eine Anlage und ein freies Feld.';
  const used=blockedFloor(site,site.layout.places,id),pin={x,y,r:Number(Boolean(rotation))};
  for(const cell of placementCells(fixture,pin)) {
    if(!inFloor(floor,...cell)||used.has(cellKey(...cell))||equalCell(cell,floor.loading)||equalCell(cell,floor.delivery)) return 'Stellfläche, Säule oder Tor ist belegt.';
  }
  const planned={...site.layout.places,[id]:pin};
  const obstacles=blockedFloor(site,planned);
  const door=officeDoor({...site,layout:{places:planned}},obstacles);
  if(planned.office&&(!door||!trace(floor,obstacles,[floor.loading],[door[1]]).length))return 'Der Eingang zum Chefbüro muss frei bleiben.';
  if(!trace(floor,obstacles,[floor.loading],[floor.delivery]).length)return 'Zwischen den Toren muss ein durchgehender Gang frei bleiben.';
  for(const equipment of fixtures(site)) {
    const placement=planned[equipment.id];
    if(placement&&!trace(floor,obstacles,[floor.loading],entries(floor,obstacles,equipment,placement)).length)return equipment.name+' wäre über keinen Gang erreichbar.';
  }
  return '';
}
function initLayout(site) {
  if(site.layout) {
    if(!site.layout.places.office) {
      const spot=findSpace(site,'office',[1,FLOOR_SPECS[site.id].height-2]);
      if(spot){site.layout.places.office=spot;site.layout.revision++;}
    }
    if(!site.layout.places.breakroom) {
      const spot=findSpace(site,'breakroom',[4,FLOOR_SPECS[site.id].height-1]);
      if(spot){site.layout.places.breakroom=spot;site.layout.revision++;}
    }
    return;
  }
  site.layout={ places:{},revision:0 };
  const floor=FLOOR_SPECS[site.id];
  for(const [id,xy] of Object.entries(floorPresets)) {
    const [x,pos]=xy;
    const preferred=[x<0?floor.width+x:x,Math.round(pos*(floor.height-1))];
    const usable=findSpace(site,id,preferred);
    if(usable)site.layout.places[id]=usable;
  }
  for(const fixture of fixtures(site).filter(item=>item.type!=='core')) {
    const position=findSpace(site,fixture.id,fixture.type==='press'?[4,2]:[8,3]);
    if(position)site.layout.places[fixture.id]=position;
  }
}
function findSpace(site,id,near) {
  const floor=FLOOR_SPECS[site.id];
  const starts=[];
  for(let y=0;y<floor.height;y++)for(let x=0;x<floor.width;x++)starts.push([x,y]);
  starts.sort((a,b)=>Math.abs(a[0]-near[0])+Math.abs(a[1]-near[1])-Math.abs(b[0]-near[0])-Math.abs(b[1]-near[1]));
  for(const [x,y] of starts)for(const r of [0,1])if(!canPlace(site,id,x,y,r))return {x,y,r};
  return null;
}
function moveFixture(site,id,x,y,r) {
  const item=fixtures(site).find(fixture=>fixture.id===id);
  if(item?.type==='press'&&site.presses.find(press=>press.id===item.ref)?.reserved)return 'Die Maschine ist noch für einen Kundenauftrag reserviert.';
  if(item?.type==='finish'&&(typeof finishingLocks==='function'&&finishingLocks(site,item.ref)>0))return 'Die Anlage kann während eines laufenden Arbeitsschritts nicht versetzt werden.';
  const issue=canPlace(site,id,x,y,r);
  if(issue)return issue;
  site.layout.places[id]={x,y,r:Number(Boolean(r))};
  site.layout.revision++;
  return '';
}
function pressPlaced(site,press) { return !site.layout||Boolean(site.layout.places['p'+press.id]); }
function installedFinish(site,op) {
  if(!site.layout)return site.machines[op]||0;
  return Object.keys(site.layout.places).filter(id=>id.startsWith('f-'+op+'-')).length;
}

const pathCache=new WeakMap();
function walkOptions(site,id,blocked) {
  const floor=FLOOR_SPECS[site.id];
  if(id==='loading'||id==='delivery')return [floor[id]];
  const fixture=fixtures(site).find(item=>item.id===id),placed=site.layout?.places[id];
  return fixture&&placed?entries(floor,blocked,fixture,placed):[];
}
function layoutPath(site,from,to) {
  if(!site.layout||!from||!to||from===to)return [];
  let cache=pathCache.get(site);
  if(!cache||cache.revision!==site.layout.revision) {cache={revision:site.layout.revision,paths:new Map(),blocked:blockedFloor(site)};pathCache.set(site,cache);}
  const key=from+'>'+to;
  if(!cache.paths.has(key)) {
    const floor=FLOOR_SPECS[site.id];
    cache.paths.set(key,trace(floor,cache.blocked,walkOptions(site,from,cache.blocked),walkOptions(site,to,cache.blocked)));
  }
  return cache.paths.get(key);
}
const pathMeters=route=>route.length?Math.max(2,route.length*2):0;
function placedForFinish(site,op,origin) {
  const ids=Object.keys(site.layout?.places??{}).filter(id=>id.startsWith('f-'+op+'-'));
  return ids.sort((a,b)=>layoutPath(site,origin,a).length-layoutPath(site,origin,b).length)[0];
}
function availableFinishFixture(site,op,origin) {
  const busy=new Set(site.shop.jobs.filter(job=>job.task?.key==='finish').map(job=>job.finishFixture));
  const ids=Object.keys(site.layout?.places??{}).filter(id=>id.startsWith('f-'+op+'-')&&!busy.has(id));
  return ids.sort((a,b)=>layoutPath(site,origin,a).length-layoutPath(site,origin,b).length)[0];
}
function flowPreview(site,specKey) {
  const spec=BY_ORDER[specKey]??BY_ORDER.cafe;
  const press=site.presses.find(machine=>pressSupports(spec,machine.model)&&pressPlaced(site,machine));
  const sections=['loading'],missing=[],routes=[];
  let current='loading';
  const add=to=>{
    routes.push({from:current,to,trail:layoutPath(site,current,to)});
    sections.push(to);
    current=to;
  };
  add('receipt');add('raw');
  if(press)add('p'+press.id);
  else missing.push('passende Druckmaschine');
  for(const op of spec.route) {
    const next=placedForFinish(site,op,current);
    if(next)add(next);
    else {
      missing.push(OP_NAMES[op]+' extern oder unplatziert');
      add('dispatch');add('delivery');
      current='loading';sections.push(current);add('receipt');
    }
  }
  for(const to of ['qa','store','dispatch','delivery'])add(to);
  const overlaps=new Map();
  for(const {trail} of routes)for(const cell of trail) {
    const k=cellKey(...cell);
    overlaps.set(k,(overlaps.get(k)??0)+1);
  }
  return { sections,routes,missing,distance:routes.reduce((sum,stage)=>sum+pathMeters(stage.trail),0),overlaps };
}
function orderTravel(site,job,key) {
  if(!site.layout)return {meters:0,minutes:0,next:job.where};
  const from=job.where??'raw';
  let path=[];
  let next=from;
  if(key==='makeready') {
    next='p'+job.press;
    const incoming=job.where?[]:[layoutPath(site,'loading','receipt'),layoutPath(site,'receipt','raw')];
    path=[...incoming,layoutPath(site,from,next)];
  }
  else if(key==='finish') { next=job.finishFixture??placedForFinish(site,job.operation,from)??from;path=[layoutPath(site,from,next)]; }
  else if(key==='outsource') { next='receipt';path=[layoutPath(site,from,'dispatch'),layoutPath(site,'dispatch','delivery'),layoutPath(site,'loading','receipt')]; }
  else if(key==='qa') { next='qa';path=[layoutPath(site,from,next)]; }
  else if(key==='dispatch') { next='delivery';path=[layoutPath(site,from,'store'),layoutPath(site,'store','dispatch'),layoutPath(site,'dispatch','delivery')]; }
  const meters=path.reduce((sum,trail)=>sum+pathMeters(trail),0);
  return { meters, minutes:meters*.11, next, segments:path.filter(segment=>segment.length) };
}
function floorCell(site,x,z) {
  const floor=FLOOR_SPECS[site.id];
  return [Math.floor(x/1.32+floor.width/2),Math.floor(z/1.27+floor.height/2)];
}
function officeDoor(site,blocked) {
  const pos=site.layout.places.office;
  if(!pos)return null;
  const floor=FLOOR_SPECS[site.id];
  const choices=pos.r?[[[pos.x+1,pos.y],[pos.x+2,pos.y]],[[pos.x+1,pos.y+1],[pos.x+2,pos.y+1]]]:
    [[[pos.x,pos.y+1],[pos.x,pos.y+2]],[[pos.x+1,pos.y+1],[pos.x+1,pos.y+2]]];
  return choices.find(([,outside])=>inFloor(floor,...outside)&&!blocked.has(cellKey(...outside)))??null;
}
function personRoute(site,start,fixture,anchor,blocked=blockedFloor(site)) {
  const floor=FLOOR_SPECS[site.id];
  const passes=cell=>inFloor(floor,...cell)&&!blocked.has(cellKey(...cell));
  const wanted=floorCell(site,...anchor);
  const nearestOpen=cell=>{
    const cells=[];
    for(let y=0;y<floor.height;y++)for(let x=0;x<floor.width;x++)if(passes([x,y]))cells.push([x,y]);
    return cells.sort((a,b)=>Math.abs(a[0]-cell[0])+Math.abs(a[1]-cell[1])-Math.abs(b[0]-cell[0])-Math.abs(b[1]-cell[1]))[0];
  };
  const door=officeDoor(site,blocked);
  const fromOffice=door&&equalCell(start,door[0]);
  const toOffice=fixture==='office'&&door;
  if(fromOffice&&toOffice)return [start];
  const from=fromOffice?door[1]:passes(start)?start:nearestOpen(start);
  const goal=toOffice?[door[1]]:fixture?walkOptions(site,fixture,blocked):[passes(wanted)?wanted:nearestOpen(wanted)].filter(Boolean);
  const route=from&&goal.length?trace(floor,blocked,[from],goal):[];
  if(!route.length)return route;
  if(fromOffice)route.unshift(start);
  if(toOffice)route.push(door[0]);
  return route;
}
function worldFloor(site,x,y) {
  const {width,height}=FLOOR_SPECS[site.id];
  return [(x+.5-width/2)*1.32,(y+.5-height/2)*1.27];
}
function fixtureWorld(site,id) {
  const item=fixtures(site).find(fixture=>fixture.id===id),pos=site.layout?.places[id];
  if(!item||!pos)return null;
  const [w,h]=dims(item,pos.r);
  return {anchor:worldFloor(site,pos.x+(w-1)/2,pos.y+(h-1)/2),r:pos.r};
}

