import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("../game/index.html",import.meta.url),"utf8");
const js=html.split("<script>")[1].split("</script>")[0];
const nodes={};let stored=null;
const document={getElementById(id){return nodes[id]??={style:{},addEventListener(){},replaceChildren(){},innerHTML:"",textContent:""}},createElement(){return {textContent:""}}};
const localStorage={getItem(){return stored},setItem(k,v){stored=v}};
const checks=`
let results=[];function check(n,v){if(!v)throw Error(n);results.push(n)}
check("Startkapital",s.cash===45000);check("Drei Angebote",s.offers.length===3);check("Drei Maschinen",s.machines.length===3);
let j=s.offers[0], cash=s.cash;accept(j.id);check("Materialkosten",s.cash===cash-j.cost);check("Auftragsannahme",s.jobs.length===1);accept(j.id);check("Keine Doppelbuchung",s.jobs.length===1);
for(let i=0;i<5;i++)advance();check("Fertigung und Lieferung",s.done===1&&s.jobs.length===0);check("Umsatz",s.revenue>0);check("Maschinenverschleiss",s.machines[j.machine].condition<100);selected=j.machine;repair();check("Wartung",s.machines[selected].condition===100);let staff=s.staff;hire();check("Personal",s.staff===staff+1);let level=s.machines[selected].level;upgrade();check("Ausbau",s.machines[selected].level===level+1);check("Speicherung",JSON.parse(localStorage.getItem(KEY)).done===1);check("Isometrische Ansicht",document.getElementById("scene").innerHTML.includes("data-machine"));s.cash=0;staff=s.staff;hire();check("Budgetgrenze",s.staff===staff);s.cash=-1;let day=s.day;advance();check("Insolvenz",s.day===day);return results;
`;
const result=new Function("document","localStorage",js+checks)(document,localStorage);
assert.equal(result.length,16);
console.log(result.map(n=>"PASS "+n).join("\n"));
