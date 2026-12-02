import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {VM_CORE,VM_AFTER_SHIM} from '../scripts/load-order.mjs';

export function simulation(saved){
 const store=new Map(),nodes=new Map();let rejectWrites=false;const key='druckereimanager-alpha-v1';
 if(saved)store.set(key,JSON.stringify(saved));
 const element=id=>{
  if(!nodes.has(id))nodes.set(id,{style:{},textContent:'',value:'',addEventListener(){},replaceChildren(){}});
  return nodes.get(id);
 };
 const ctx=vm.createContext({console,assert,TextEncoder,TextDecoder,btoa,atob,document:{getElementById:element,querySelector:element,createElement:()=>({})},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>{if(rejectWrites)throw Error('QuotaExceeded');store.set(k,v)}},readSave:()=>JSON.parse(store.get(key)),rawSave:()=>store.get(key),writeExternal:v=>store.set(key,v),failWrites:v=>{rejectWrites=v}});
 const run=code=>vm.runInContext(code,ctx);
 for(const name of VM_CORE)run(fs.readFileSync(new URL('../game/werkstatt/'+name,import.meta.url),'utf8'));
 run("const money=String;let g=null,speed=0;const makeWorldSeed=()=>13;function start(w){g=w;Career.bind(w);ensureShop(w);Career.checkpoint()}");
 for(const name of VM_AFTER_SHIM)run(fs.readFileSync(new URL('../game/werkstatt/'+name,import.meta.url),'utf8'));
 return run;
}
