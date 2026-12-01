import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../game/index.html",import.meta.url),"utf8"),js=html.split("<script>")[1].split("</script>")[0];
const nodes={};let stored=null;const document={getElementById(id){return nodes[id]??={style:{},addEventListener(){},replaceChildren(){},innerHTML:"",textContent:""}},createElement(){return {textContent:""}}};
const localStorage={getItem(){return stored},setItem(k,v){stored=v}};
const checks=`
let result=[];function check(n,v){if(!v)throw Error(n);result.push(n)}
check("content counts",clients.length+extraClients.length===24&&skillDefs.length===15&&trophyDefs.length===16);
const offer=s.offers[0];accept(offer.id);let remaining=s.jobs[0].left;tick();check("hourly output",s.hour===1&&s.day===1&&s.jobs[0].left<remaining);
const mid=JSON.parse(JSON.stringify(s));check("mid-day save",normalize(mid).hour===1&&normalize(mid).jobs[0].left===s.jobs[0].left);
advance();check("day transition",s.day===2&&s.hour===0&&s.history.length===1);
let cash=s.cash;check("loan",businessAction("loan")&&s.debt===10000&&s.cash===cash+10000);check("repay",businessAction("repay")&&s.debt===0&&s.cash===cash);
let capacity=cap(0);check("training",businessAction("train")&&s.training===1&&cap(0)>capacity);
check("marketing",businessAction("campaign")&&s.marketing===1);
let o=overhead();check("energy",businessAction("energy")&&s.efficiency===1&&overhead()<o);
s.cash=1e7;while(s.day<8)advance();check("weekly market",s.event>=0);check("ledger",s.history.length===7);
s.offers=[];generate();check("new offers valid",normalize(s).offers.length===3);
let raw=JSON.parse(JSON.stringify(s));for(const k of Object.keys(simDefaults()))delete raw[k];check("old saves migrate",normalize(raw).hour===0&&normalize(raw).debt===0);
let bad={...s,hour:24};let refused=false;try{normalize(bad)}catch{refused=true}check("invalid clock rejected",refused);
for(let i=0;i<5;i++)businessAction("loan");check("loan limit",s.debt===50000&&!businessAction("loan"));
s.cash=1e7;for(let i=0;i<365;i++){if(s.jobs.length<3&&s.offers.length)accept(s.offers[0].id);advance();if(s.cash<0)throw Error("stress insolvency");normalize(s)}
check("365-day stress",s.history.length===14&&s.done>0&&s.day>=373);return result;
`;
const results=new Function("document","localStorage",js+checks)(document,localStorage);assert.equal(results.length,15);console.log(results.map(x=>"PASS "+x).join("\n"));
