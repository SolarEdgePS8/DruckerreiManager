// Static inventory of classic scripts. Candidate symbol references are a
// conservative textual heuristic, not a parsed call graph or scope resolution.
export const LEGACY=Object.freeze({
  "src/i18n.js": [
    "UI"
  ],
  "src/model.js": [
    "CORE",
    "DATA",
    "FIN",
    "HR",
    "PROD"
  ],
  "src/studio.js": [
    "PRE",
    "UI",
    "MGMT"
  ],
  "src/orders.js": [
    "ORD",
    "PROD",
    "SCM",
    "WORLD"
  ],
  "src/floorplan.js": [
    "LAYOUT"
  ],
  "src/factory.js": [
    "GFX"
  ],
  "src/desk.js": [
    "UI",
    "ORD"
  ],
  "src/plan-ui.js": [
    "UI",
    "LAYOUT"
  ],
  "src/play.js": [
    "UI",
    "CORE",
    "SAVE"
  ],
  "src/career.js": [
    "SAVE",
    "CLOUD",
    "CHAR",
    "PROG",
    "FIN",
    "HR",
    "MGMT",
    "WORLD"
  ]
});
export const CLUSTERS=Object.freeze({
  "core": "CORE",
  "catalog": "DATA",
  "orders": "ORD",
  "production": "PROD",
  "logistics": "SCM",
  "people": "HR",
  "finance": "FIN",
  "prepress": "PRE",
  "world": "WORLD",
  "progression": "PROG",
  "character": "CHAR",
  "management": "MGMT",
  "layout": "LAYOUT",
  "persistence": "SAVE",
  "cloud": "CLOUD",
  "ui": "UI",
  "graphics": "GFX"
});
const pure=new Set(['catalog','orders','production','logistics','people','finance','prepress','world','progression','character','management','layout']);
function byteLength(s){let n=0;for(const c of s){const p=c.codePointAt(0);n+=p<128?1:p<2048?2:p<65536?3:4;}return n;}
export function inventory(sources,order){
 const names=Object.keys(sources).sort(),expected=order.filter(x=>x.startsWith('src/')).slice().sort();
 if(JSON.stringify(names)!==JSON.stringify(expected))throw Error('Source files and LOAD_ORDER disagree');
 const owners=Object.create(null),rows=[];
 for(const file of names){
  const folder=file.split('/')[1],clusters=Object.hasOwn(LEGACY,file)?LEGACY[file]:(Object.hasOwn(CLUSTERS,folder)?[CLUSTERS[folder]]:null);
  if(!clusters)throw Error('Unclassified source '+file);
  const source=sources[file],symbols=[...new Set([...source.matchAll(/^(?:export\s+)?(?:async\s+)?(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)].map(x=>x[1]))].sort();
  if(!Object.hasOwn(LEGACY,file)&&pure.has(folder)&&/\b(?:document|window|localStorage|sessionStorage|fetch|XMLHttpRequest)\b/.test(source))throw Error('Host API in pure domain '+file);
  for(const name of symbols)(owners[name]??=[]).push(file);
  rows.push({file,clusters,bytes:byteLength(source),lines:source.split('\n').length,declaredCandidates:symbols});
 }
 for(const row of rows){
  const identifiers=new Set(sources[row.file].match(/[A-Za-z_$][\w$]*/g)||[]);
  const refs=Object.create(null);
  for(const id of identifiers)for(const owner of owners[id]||[])if(owner!==row.file)(refs[owner]??=[]).push(id);
  row.candidateDependencies=Object.entries(refs).sort(([a],[b])=>a.localeCompare(b)).map(([file,identifiers])=>({file,identifiers:identifiers.sort()}));
 }
 const duplicates=Object.entries(owners).filter(([,files])=>files.length>1).map(([name,files])=>({name,files}));
 return {method:'textual declaration/reference candidates, not scope-resolved',files:rows,ambiguousDeclarations:duplicates};
}
export function checkDeclaredGraph(graph){
 const visiting=new Set(),done=new Set();
 const walk=n=>{
  if(visiting.has(n))throw Error('Declared module dependency cycle at '+n);
  if(done.has(n))return;
  if(!Object.hasOwn(graph,n))throw Error('Undeclared dependency '+n);
  if(!Array.isArray(graph[n]))throw Error('Invalid dependency list '+n);
  visiting.add(n);for(const dep of graph[n])walk(dep);visiting.delete(n);done.add(n);
 };
 Object.keys(graph).forEach(walk);return true;
}
// Legacy script dependencies are intentionally not treated as an acyclic graph.
// Extracted modules must declare dependencies here before being registered.
export const EXTRACTED_GRAPH=Object.freeze({'src/ui/character-view.js':[],'src/ui/navigation.js':[]});
export function checkExtractedModules(files,graph=EXTRACTED_GRAPH){
 const extracted=files.filter(f=>!Object.hasOwn(LEGACY,f)).sort();
 if(JSON.stringify(extracted)!==JSON.stringify(Object.keys(graph).sort()))throw Error('Extracted modules need explicit dependency contracts');
 return checkDeclaredGraph(graph);
}
