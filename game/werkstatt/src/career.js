// SAVE CODEC START
// Bounded lossless UTF-8 LZ format. Tokens 0..127: literal length 1..128;
// tokens 128..255: match length 4..131 followed by 16-bit backwards offset.
// Plain v1 saves remain readable. CRC-32 detects accidental corruption, not cheating.
const SaveCodec=(()=>{
 const MAX_RAW=32*1024*1024,MAX_CLOUD=3900000,MAX_FILE=MAX_RAW+1024,THRESHOLD=128*1024,FORMAT='lz-utf8-v1';
 const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
 const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0});
 function crc(a){let n=0xffffffff;for(const b of a)n=(n>>>8)^table[(n^b)&255];return ((n^0xffffffff)>>>0).toString(16).padStart(8,'0')}
 function compress(a){
  const out=new Uint8Array(a.length+Math.ceil(a.length/128)+16),last=new Int32Array(65536);last.fill(-1);
  let p=0,o=0,start=0;
  const h=i=>Math.imul((a[i]<<16)|(a[i+1]<<8)|a[i+2],2654435761)>>>16;
  function flush(end){while(start<end){const n=Math.min(128,end-start);out[o++]=n-1;out.set(a.subarray(start,start+n),o);o+=n;start+=n}}
  while(p+3<a.length){
   const key=h(p),prev=last[key];last[key]=p;
   let n=0,dist=p-prev;
   if(prev>=0&&dist<=65535){const limit=Math.min(131,a.length-p);while(n<limit&&a[prev+n]===a[p+n])n++}
   if(n>=4){flush(p);out[o++]=128|(n-4);out[o++]=dist&255;out[o++]=dist>>>8;
    for(let i=p+1;i<p+n&&i+3<a.length;i++)last[h(i)]=i;
    p+=n;start=p;
   }else{p++;if(p-start===128)flush(p)}
  }
  flush(a.length);return out.subarray(0,o);
 }
 function base64(a){let s='';for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)}
 function unpack(state){
  if(!state||typeof state!=='object'||!Object.hasOwn(state,'encoding'))return state;
  if(state.v!==1||state.encoding!==FORMAT||!Number.isSafeInteger(state.rawBytes)||state.rawBytes<2||state.rawBytes>MAX_RAW||typeof state.data!=='string'||state.data.length>Math.ceil(MAX_RAW/3)*4+1024||typeof state.crc32!=='string'||!/^[0-9a-f]{8}$/.test(state.crc32))throw Error('Invalid compressed save');
  const input=atob(state.data),out=new Uint8Array(state.rawBytes);let p=0,o=0;
  while(p<input.length){const tag=input.charCodeAt(p++),n=tag<128?tag+1:(tag&127)+4;
   if(o+n>out.length)throw Error('Compressed save overflow');
   if(tag<128){if(p+n>input.length)throw Error('Truncated literal');for(let i=0;i<n;i++)out[o++]=input.charCodeAt(p++)}
   else{if(p+2>input.length)throw Error('Truncated match');const dist=input.charCodeAt(p++)|(input.charCodeAt(p++)<<8);if(dist<1||dist>o)throw Error('Invalid match');for(let i=0;i<n;i++){out[o]=out[o-dist];o++}}
  }
  if(o!==out.length||crc(out)!==state.crc32)throw Error('Corrupt compressed save');
  const result=JSON.parse(dec.decode(out));if(!result||result.v!==1||Object.hasOwn(result,'encoding'))throw Error('Invalid decoded save');return result;
 }
 function pack(state){
  const raw=JSON.stringify(state);if(typeof raw!=='string')throw Error('Invalid save');
  const a=enc.encode(raw);if(a.length>MAX_RAW)throw Error('Save exceeds 32 MiB decoded limit');
  if(a.length<THRESHOLD)return state;
  const data=base64(compress(a)),envelope={v:1,encoding:FORMAT,rawBytes:a.length,crc32:crc(a),data};
  return JSON.stringify(envelope).length<a.length?envelope:state;
 }
 function stringify(state){return JSON.stringify(pack(state))}
 function cloud(state){const packed=pack(state);if(enc.encode(JSON.stringify(packed)).length>MAX_CLOUD){const e=Error('Cloud save exceeds size limit');e.saveSize=true;throw e}return packed}
 return {pack,unpack,stringify,cloud,MAX_RAW,MAX_FILE,MAX_CLOUD};
})();
// SAVE CODEC END
const CLOUD_CONFIG = null; // CLOUD_CONFIG_INJECT
const Career=(()=>{
const VERSION=1, LEGACY_KEY="druckereimanager-alpha-v1", PROFILES_KEY=LEGACY_KEY+"-profiles", ACTIVE_KEY=LEGACY_KEY+"-active";let KEY=LEGACY_KEY,profile="guest",profiles=[],zoom=0;const fmt=n=>Math.round(n).toLocaleString(lang==="de"?"de-DE":"en-GB")+" €", $=id=>document.getElementById(id);
const machineSpecs=[{name:"Flexodruck",cost:9500,cap:18000,color:"#648e88"},{name:"Digitaldruck",cost:8000,cap:11000,color:"#b78e58"},{name:"Konfektion",cost:6500,cap:24000,color:"#819c60"}];
const clients=[["Kaffeerösterei Adler","Kaffee-Etiketten",0],["Brauerei Hopfenkrone","Flaschenetiketten",0],["Manufaktur Morgenrot","Kleinauflage",1],["Apotheke am Markt","Pharmaetiketten",1],["Fruchtwerk","Rollenkonfektion",2],["Papierkontor","Schneiden & Wickeln",2]];
let lang="de";
const extraClients=[
["Nordlicht Kosmetik","Kosmetiketiketten",1,"Cosmetics labels"],["Bergtal Molkerei","Molkereietiketten",0,"Dairy labels"],["Terra Bio","Bio-Verpackung",0,"Organic packaging"],["Urban Soda","Getränkeetiketten",0,"Beverage labels"],["Medica Labor","Labor-Etiketten",1,"Lab labels"],["VitaPet","Tierfutteretiketten",0,"Pet food labels"],["Studio 17","Sonderedition",1,"Special edition"],["PrintUnion","Lohnkonfektion",2,"Contract finishing"],["Fjord Seafood","Tiefkühletiketten",0,"Frozen food labels"],["Alba Chemie","Gefahrstoffetiketten",1,"Hazard labels"],["GreenLeaf","Recyclingetiketten",1,"Recycling labels"],["Rollenwerk","Prüfen und Wickeln",2,"Inspection and rewinding"],["Hanse Handel","Aktionsetiketten",1,"Promotional labels"],["Royal Tea","Tee-Etiketten",0,"Tea labels"],["Nova Wine","Weinetiketten",0,"Wine labels"],["Pixel Atelier","Variable Daten",1,"Variable data"],["LogiPack","Versandetiketten",0,"Shipping labels"],["Karton & Co","Bogenkonfektion",2,"Sheet finishing"]];
const eventDefs=[["Papierpreis steigt","Paper prices rise",125,100],["Energiekrise","Energy crisis",100,145],["Nachfrageboom","Demand boom",100,100],["Lieferantenrabatt","Supplier discount",85,100],["Ruhiger Markt","Quiet market",100,100],["Effizienzbonus","Efficiency bonus",100,85],["Messewoche","Trade fair week",95,100],["Konjunkturdelle","Market slowdown",110,110]];
const simDefaults=()=>({mgmt:managementDefaults(),hour:0,debt:0,training:0,marketing:0,efficiency:0,event:-1,used:[false,false,false],history:[],dayRevenue:0,dayCosts:0});

const tr=(de,en)=>lang==="en"?en:de, num=n=>n.toLocaleString(lang==="en"?"en-GB":"de-DE");
const mname=i=>tr(machineSpecs[i].name,["Flexo press","Digital press","Finishing"][i]);
const jobname=j=>tr(j.name,({"Kaffee-Etiketten":"Coffee labels","Flaschenetiketten":"Bottle labels","Kleinauflage":"Short run","Pharmaetiketten":"Pharma labels","Rollenkonfektion":"Roll finishing","Schneiden & Wickeln":"Slitting & rewinding"})[j.name]||extraClients.find(c=>c[1]===j.name)?.[3]||j.name);
const jobnameEN=j=>({"Kaffee-Etiketten":"Coffee labels","Flaschenetiketten":"Bottle labels","Kleinauflage":"Short run","Pharmaetiketten":"Pharma labels","Rollenkonfektion":"Roll finishing","Schneiden & Wickeln":"Slitting & rewinding"})[j.name]||extraClients.find(c=>c[1]===j.name)?.[3]||j.name;
// Career-specific character: neutral migration, irreversible archetype, separate XP allocation.
const CHARACTER_CLASSES=[
 ['operator','Maschinenflüsterer','Press whisperer','Kapazität +18 %, Verschleiß −20 %, Vertrieb −8 %.','Capacity +18%, wear −20%, sales −8%.',{capacity:1.18,wear:.80,sales:.92}],
 ['controller','Zahlenmensch','Numbers person','Material −16 %, Fixkosten −12 %, Zinsen −20 %, Kapazität −8 %.','Materials −16%, fixed costs −12%, interest −20%, capacity −8%.',{supplies:.84,fixed:.88,interest:.80,capacity:.92}],
 ['leader','Menschenkenner','People leader','Personalaufwand −8 %, bessere Stimmung, Material +8 %.','Payroll −8%, better morale, materials +8%.',{payroll:.92,people:2,supplies:1.08}],
 ['visionary','Digitalpionier','Digital pioneer','Prepress-Zeit −25 %, Ausschussfaktor −12 %, Fixkosten +12 %.','Prepress time −25%, waste factor −12%, fixed costs +12%.',{studio:.75,quality:.88,fixed:1.12}],
 ['deal','Verhandlungstalent','Deal maker','Vertrieb +15 %, Material −8 %, Auditwert −5 Punkte.','Sales +15%, materials −8%, audit score −5 points.',{sales:1.15,supplies:.92,audit:-5}],
 ['guardian','Qualitätswächter','Quality guardian','Auditwert +12, Ausschussfaktor −20 %, Kapazität −10 %.','Audit score +12, waste factor −20%, capacity −10%.',{audit:12,quality:.80,capacity:.90}]
];
const CHARACTER_STATS=[
 ['engineering','Technik','Engineering','Je Rang: +3 % Kapazität, −4 % Verschleiß.','Per rank: +3% capacity, −4% wear.'],
 ['finance','Finanzen','Finance','Je Rang: −3 % Material und Fixkosten, −5 % Zinsen.','Per rank: −3% materials and fixed costs, −5% interest.'],
 ['leadership','Führung','Leadership','Je Rang: bessere Tagesentwicklung, −2 % Personalaufwand.','Per rank: better daily staff development, −2% payroll.'],
 ['innovation','Innovation','Innovation','Je Rang: −4 % Prepress-Zeit, −3 % Ausschussfaktor.','Per rank: −4% prepress time, −3% waste factor.'],
 ['negotiation','Verhandlung','Negotiation','Je Rang: +3 % Vertrieb, −4 % Krisenkosten.','Per rank: +3% sales, −4% crisis costs.'],
 ['discipline','Disziplin','Discipline','Je Rang: +2 Auditpunkte, weniger Stress.','Per rank: +2 audit points, less stress.']
];
// Mastery is derived from existing validated XP and ranks; never persisted or awarded twice.
const CHARACTER_MASTERY_XP=15000;
const CHARACTER_MASTERIES=Object.freeze({
 operator:['engineering','wear',.95,'Werkzeugmeister','Tooling master','Verschleiß zusätzlich −5 %','Additional wear −5%'],
 controller:['finance','interest',.95,'Kapitalstratege','Capital strategist','Zinsfaktor zusätzlich −5 %','Additional interest factor −5%'],
 leader:['leadership','payroll',.97,'Teamarchitekt','Team architect','Personalaufwand zusätzlich −3 %','Additional payroll factor −3%'],
 visionary:['innovation','studio',.95,'Workflow-Architekt','Workflow architect','Prepress-Zeit zusätzlich −5 %','Additional prepress time −5%'],
 deal:['negotiation','crisis',.95,'Krisenverhandler','Crisis negotiator','Krisenkosten zusätzlich −5 %','Additional crisis costs −5%'],
 guardian:['discipline','quality',.95,'Qualitätsmeister','Quality master','Ausschussfaktor zusätzlich −5 %','Additional waste factor −5%']
});
function characterMastery(ch,xp){
 const def=ch.classId&&CHARACTER_MASTERIES[ch.classId];if(!def)return null;
 const [stat,factor,multiplier,de,en,description,descriptionEn]=def;
 const rank=ch.ranks[stat]||0;
 return {stat,factor,multiplier,name:tr(de,en),description:tr(description,descriptionEn),rank,xp:Math.min(xp,CHARACTER_MASTERY_XP),targetXP:CHARACTER_MASTERY_XP,active:rank===5&&xp>=CHARACTER_MASTERY_XP};
}
function characterDefaults(){return {v:1,classId:null,ranks:{},stress:0}}
function characterBudget(xp){return Math.min(18,Math.floor(xp/500))}
function normalizeCharacter(raw,xp){
 if(raw===undefined)return characterDefaults();
 if(!raw||raw.v!==1||!(raw.classId===null||CHARACTER_CLASSES.some(x=>x[0]===raw.classId))||!raw.ranks||typeof raw.ranks!=='object'||Array.isArray(raw.ranks)||!validInt(raw.stress,0,100))throw Error('Invalid character');
 const ranks={};for(const [id,n] of Object.entries(raw.ranks)){if(!CHARACTER_STATS.some(x=>x[0]===id)||!validInt(n,1,5))throw Error('Invalid character rank');ranks[id]=n}
 if(Object.values(ranks).reduce((a,b)=>a+b,0)>characterBudget(xp)||(!raw.classId&&(Object.keys(ranks).length||raw.stress)))throw Error('Invalid character allocation');
 return {v:1,classId:raw.classId,ranks,stress:raw.stress};
}
function characterPoints(){return characterBudget(s.xp)-Object.values(s.character.ranks).reduce((a,b)=>a+b,0)}
function characterFactors(){
 const ch=s.character,r=ch.ranks,base=CHARACTER_CLASSES.find(x=>x[0]===ch.classId)?.[5]||{},rank=id=>r[id]||0;
 const stress=ch.classId?Math.max(0,ch.stress-35)/65:0;
 const factors={capacity:(base.capacity??1)*(1+.03*rank('engineering'))*(1-.18*stress),wear:(base.wear??1)*(1-.04*rank('engineering')),supplies:(base.supplies??1)*(1-.03*rank('finance')),fixed:(base.fixed??1)*(1-.03*rank('finance')),interest:(base.interest??1)*(1-.05*rank('finance')),payroll:(base.payroll??1)*(1-.02*rank('leadership')),people:(base.people??0)+rank('leadership'),studio:(base.studio??1)*(1-.04*rank('innovation'))*(1+.15*stress),quality:(base.quality??1)*(1-.03*rank('innovation'))*(1+.12*stress),sales:(base.sales??1)*(1+.03*rank('negotiation')),crisis:1-.04*rank('negotiation'),audit:(base.audit??0)+2*rank('discipline')-Math.round(6*stress)};
 const mastery=characterMastery(ch,s.xp);if(mastery?.active)factors[mastery.factor]*=mastery.multiplier;
 return factors;
}
function characterBrief(){
 const ch=s.character,f=characterFactors();return {classId:ch.classId,name:ch.classId?tr(...CHARACTER_CLASSES.find(x=>x[0]===ch.classId).slice(1,3)):tr('Noch nicht spezialisiert','Not specialised'),stress:ch.stress,points:characterPoints(),budget:characterBudget(s.xp),nextPointXP:characterBudget(s.xp)<18?(characterBudget(s.xp)+1)*500:null,mastery:characterMastery(ch,s.xp),factors:f,classes:CHARACTER_CLASSES.map(([id,de,en,description,descriptionEn])=>({id,name:tr(de,en),description:tr(description,descriptionEn),enabled:!ch.classId&&!s.mgmt.fired})),stats:CHARACTER_STATS.map(([id,de,en,description,descriptionEn])=>({id,name:tr(de,en),description:tr(description,descriptionEn),rank:ch.ranks[id]||0,enabled:!!ch.classId&&characterPoints()>0&&(ch.ranks[id]||0)<5&&!s.mgmt.fired}))};
}
function characterAction(key){
 const ch=s.character;if(s.mgmt.fired)return false;
 if(key.startsWith('class-')){const id=key.slice(6),def=CHARACTER_CLASSES.find(x=>x[0]===id);if(!def||ch.classId)return false;ch.classId=id;note('Charakter gewählt: '+def[1],'Character selected: '+def[2]);return true}
 if(key.startsWith('rank-')){const id=key.slice(5);if(!ch.classId||!CHARACTER_STATS.some(x=>x[0]===id)||characterPoints()<=0||(ch.ranks[id]||0)>=5)return false;ch.ranks[id]=(ch.ranks[id]||0)+1;return true}
 return false;
}
function characterDay(busy,resting){
 const ch=s.character;if(!ch.classId)return;const m=s.mgmt,discipline=ch.ranks.discipline||0;
 ch.stress=bound(ch.stress+(resting?-12:busy?3:-5)+(m.overtime?4:0)+(m.crisis>=0?3:0)-discipline);
 const people=characterFactors().people;
 if(people){m.morale=bound(m.morale+Math.ceil(people/2));m.trust=bound(m.trust+Math.floor(people/2));m.fatigue=bound(m.fatigue-Math.ceil(people/2))}
}
// Long-term objectives use actual cumulative career counters. Rewards are derived
// from unique claimed IDs, never credited repeatedly through the cash ledger.
const CAREER_TITLES=[
 [1,'Gründer','Founder'],[5,'Schichtleiter','Shift supervisor'],[10,'Produktionsleiter','Production manager'],[15,'Werksleiter','Plant manager'],[20,'Geschäftsführer','Managing director'],[30,'Industriestratege','Industry strategist'],[40,'Konzernlenker','Group executive'],[50,'Druckbaron','Printing baron'],[75,'Industrielegende','Industry legend'],[100,'Druckimperium','Printing empire']
];
const GOAL_TRACKS=[
 {id:'career',de:'Karriereleiter',en:'Career ladder',metric:'level',unit:'level',targets:[5,10,20,30,50,100],reward:'capacity',step:.01},
 {id:'orders',de:'Auftragsmeister',en:'Order master',metric:'done',unit:'orders',targets:[5,25,100,250,500,1000],reward:'sales',step:.01},
 {id:'quality',de:'Termintreue',en:'Delivery excellence',metric:'onTime',unit:'orders',targets:[5,20,75,200,400,800],reward:'quality',step:.015},
 {id:'finance',de:'Umsatzmillionäre',en:'Revenue champions',metric:'revenue',unit:'money',targets:[10000,50000,250000,1000000,5000000,10000000],reward:'fixed',step:.01},
 {id:'people',de:'Audit & Verantwortung',en:'Audit & responsibility',metric:'auditPass',unit:'audits',targets:[1,3,10,25,50,100],reward:'audit',step:1},
 {id:'digital',de:'Digitalisierung',en:'Digital transformation',metric:'digital',unit:'projects',targets:[1,2,3,4,5,6],reward:'studio',step:.015},
 {id:'skills',de:'Talentschmiede',en:'Talent forge',metric:'ranks',unit:'ranks',targets:[5,20,60,120,250,525],reward:'wear',step:.01},
 {id:'sites',de:'Standortnetz',en:'Site network',metric:'sites',unit:'sites',targets:[1,2,3,4,5],reward:'supplies',step:.01}
];
function careerGoalDefaults(){return {v:1,claimed:[],tracked:null}}
function goalDefinition(id){if(typeof id!=='string')return null;for(const track of GOAL_TRACKS){const i=track.targets.findIndex((_,n)=>id===track.id+'-'+(n+1));if(i>=0)return {track,index:i,target:track.targets[i]}}return null}
function normalizeCareerGoals(raw){if(raw===undefined)return careerGoalDefaults();if(!raw||raw.v!==1||!Array.isArray(raw.claimed)||raw.claimed.length>47||new Set(raw.claimed).size!==raw.claimed.length||raw.claimed.some(id=>!goalDefinition(id))||!(raw.tracked===null||goalDefinition(raw.tracked)))throw Error('Invalid career goals');for(const id of raw.claimed){const d=goalDefinition(id);if(d.index>0&&!raw.claimed.includes(d.track.id+'-'+d.index))throw Error('Invalid goal sequence')}return {v:1,claimed:[...raw.claimed],tracked:raw.tracked}}
function goalValue(track){return ({level:()=>levelInfo(s).level,done:()=>s.done,onTime:()=>s.onTime,revenue:()=>s.revenue,auditPass:()=>s.mgmt.auditPass,digital:()=>exp().digital,ranks:()=>totalRanks(s),sites:()=>s.workshop?.sites?.length??0})[track.metric]()}
let cachedGoalClaims=null,cachedGoalCount=-1,cachedGoalBonuses={};
function goalBonus(type){const claims=s.careerGoals.claimed;if(cachedGoalClaims!==claims||cachedGoalCount!==claims.length){cachedGoalClaims=claims;cachedGoalCount=claims.length;cachedGoalBonuses={};for(const id of claims){const d=goalDefinition(id);if(d)cachedGoalBonuses[d.track.reward]=(cachedGoalBonuses[d.track.reward]??0)+d.track.step}}return cachedGoalBonuses[type]??0}
function goalRewardText(track){const p=Math.round(track.step*1000)/10;return track.reward==='audit'?tr('+1 Auditpunkt','+1 audit point'):({capacity:tr('+'+p+' % Kapazität','+'+p+'% capacity'),sales:tr('+'+p+' % Vertrieb','+'+p+'% sales'),quality:tr('−'+p+' % Ausschussfaktor','−'+p+'% waste factor'),fixed:tr('−'+p+' % Fixkosten','−'+p+'% fixed costs'),studio:tr('−'+p+' % Prepress-Zeit','−'+p+'% prepress time'),wear:tr('−'+p+' % Verschleiß','−'+p+'% wear'),supplies:tr('−'+p+' % Materialkosten','−'+p+'% material costs')})[track.reward]}
function careerGoalsBrief(){
 const info=levelInfo(s),title=CAREER_TITLES.filter(x=>x[0]<=info.level).at(-1),nextTitle=CAREER_TITLES.find(x=>x[0]>info.level);
 const tracks=GOAL_TRACKS.map(track=>{const value=goalValue(track),goals=track.targets.map((target,i)=>{const id=track.id+'-'+(i+1),claimed=s.careerGoals.claimed.includes(id),unlocked=i===0||s.careerGoals.claimed.includes(track.id+'-'+i);return {id,tier:i+1,value,target,claimed,ready:!claimed&&unlocked&&value>=target&&!s.mgmt.fired,unlocked,reward:goalRewardText(track)}});return {id:track.id,name:tr(track.de,track.en),unit:track.unit,goals}});
 const all=tracks.flatMap(track=>track.goals.map(goal=>({...goal,name:track.name,unit:track.unit}))),tracked=all.find(x=>x.id===s.careerGoals.tracked&&!x.claimed)||all.find(x=>x.ready)||all.find(x=>!x.claimed&&x.unlocked)||null;
 return {...info,title:tr(title[1],title[2]),nextTitle:nextTitle?{level:nextTitle[0],name:tr(nextTitle[1],nextTitle[2])}:null,titles:CAREER_TITLES.map(([level,de,en])=>({level,name:tr(de,en),earned:info.level>=level})),tracks,claimed:s.careerGoals.claimed.length,total:all.length,ready:all.filter(x=>x.ready).length,tracked};
}
function careerGoalAction(key){
 if(s.mgmt.fired)return false;const id=key.slice(key.indexOf('-')+1),d=goalDefinition(id);if(!d||s.careerGoals.claimed.includes(id))return false;
 if(key.startsWith('track-')){s.careerGoals.tracked=id;return true}
 if(!key.startsWith('claim-')||goalValue(d.track)<d.target||(d.index>0&&!s.careerGoals.claimed.includes(d.track.id+'-'+d.index)))return false;
 s.careerGoals.claimed.push(id);if(s.careerGoals.tracked===id)s.careerGoals.tracked=null;
 note('Karriereziel erreicht: '+d.track.de+' '+(d.index+1),'Career goal achieved: '+d.track.en+' '+(d.index+1));notify(tr('Zielbelohnung: ','Goal reward: ')+goalRewardText(d.track));return true;
}
// Serious industrial incidents, deterministic in game time and scoped to one site.
const DISASTER_DEFS=[
 ['cyber','Cyberangriff / ERP-Ausfall','Cyber attack / ERP outage','IT isolieren, Backup wiederherstellen, Daten prüfen.','Isolate IT, restore backups, validate data.','it',2,3,650,1800,{capacity:.55,studio:1.75,delay:'prepress'}],
 ['customer','Großkunde springt ab','Key customer lost','Kundengespräch und Wiedergewinnungsplan.','Customer meeting and recovery plan.','customer',3,5,500,1300,{sales:.78}],
 ['complaint','Reklamation / Rückruf','Complaint / recall','Sperrbestand, Ursachenanalyse und Ersatzlieferung.','Quarantine, root-cause analysis and replacement.','quality',2,3,700,2200,{quality:1.35,delay:'quality'}],
 ['press','Druckmaschine ausgefallen','Press breakdown','Servicetechniker und Ersatzteile organisieren.','Arrange service engineer and spare parts.','maintenance',2,3,850,2400,{capacity:.62,delay:'press'}],
 ['material','Substrat / Klebstoff nicht lieferbar','Substrate / adhesive unavailable','Ersatzlieferant und Materialfreigabe.','Alternative supplier and material approval.','supply',3,4,500,1500,{supplies:1.35,delivery:1.6}],
 ['power','Stromausfall / Netzstörung','Power outage / grid disruption','Notversorgung und Wiederanlauf koordinieren.','Coordinate backup power and restart.','maintenance',1,2,450,1600,{capacity:.45,delay:'press'}],
 ['fire','Brand- oder Wasserschaden','Fire or water damage','Schadensanierung und sichere Wiederfreigabe.','Remediation and safe restart.','safety',2,5,1100,3000,{capacity:.35,delay:'all'}],
 ['staff','Personalausfall / Krankheitswelle','Staff shortage / illness wave','Vertretung und Entlastung organisieren.','Organise cover and relieve workload.','safety',2,3,550,1400,{capacity:.70}],
 ['plate','CTP / Klischee / Stanzform defekt','CTP / plate / die failure','Neue Druckform herstellen und prüfen.','Replace and inspect printing tooling.','maintenance',2,3,480,1300,{studio:1.5,delay:'prepress'}],
 ['ink','Farbabweichung / falsche Rezeptur','Colour deviation / wrong recipe','Messung, Farbkorrektur und Freigabe.','Measurement, colour correction and approval.','quality',2,3,400,1250,{quality:1.25,delay:'quality'}],
 ['logistics','Speditionsausfall / Lieferung verloren','Carrier failure / shipment lost','Ersatztransport und Kundeninformation.','Replacement transport and customer notice.','supply',2,3,420,1200,{delivery:1.4,delay:'ship'}],
 ['compliance','Pharma-/Lebensmittel-Audit eskaliert','Pharma / food audit escalation','Rückverfolgbarkeit und Korrekturmaßnahmen.','Traceability and corrective actions.','quality',3,4,750,2500,{quality:1.2,sales:.86}],
 ['credit','Zahlungsausfall eines Kunden','Customer insolvency','Forderungsmanagement und Ersatzaufträge.','Receivables management and replacement orders.','customer',3,4,400,1800,{sales:.90}],
 ['data','Stammdaten- / Versionsfehler','Master data / version error','Aufträge und Freigabestände abgleichen.','Reconcile orders and approved versions.','it',2,3,500,1400,{studio:1.45,delay:'prepress'}]
];
const DISASTER_PREVENTION=[['it','IT & Backup','IT & backup'],['customer','Kundenbindung','Customer retention'],['quality','Qualität & Rückverfolgung','Quality & traceability'],['maintenance','Wartung & Notstrom','Maintenance & backup power'],['supply','Lieferanten & Logistik','Supplier & logistics'],['safety','Arbeitsschutz & Notfallplan','Safety & continuity']];
function disasterDefaults(day=1){return {v:1,next:day+9,active:null,prevention:{},recovery:null,resolved:0,failed:0,loss:0,history:[]}}
function normalizeDisaster(raw,day){
 if(raw===undefined)return disasterDefaults(day);
 if(!raw||raw.v!==1||!validInt(raw.next,1,1e7)||!validInt(raw.resolved,0,1e7)||!validInt(raw.failed,0,1e7)||!Number.isFinite(raw.loss)||raw.loss<0||raw.loss>1e12||!raw.prevention||Array.isArray(raw.prevention)||typeof raw.prevention!=='object'||!Array.isArray(raw.history)||raw.history.length>12)throw Error('Invalid disaster state');
 const prevention={};for(const [id,n] of Object.entries(raw.prevention)){if(!DISASTER_PREVENTION.some(x=>x[0]===id)||!validInt(n,1,3))throw Error('Invalid prevention');prevention[id]=n}
 const check=a=>a&&DISASTER_DEFS.some(d=>d[0]===a.id)&&typeof a.site==='string'&&Object.hasOwn(REGIONS,a.site)&&validInt(a.start,1,day)&&validInt(a.due,a.start,1e7)&&validInt(a.severity,1,3)&&typeof a.customer==='string'&&a.customer.length<=150;
 if(raw.active!==null&&!check(raw.active))throw Error('Invalid active disaster');
 if(!raw.history.every(a=>check(a)&&['resolved','failed'].includes(a.result)&&Number.isFinite(a.cost)&&a.cost>=0&&a.cost<=1e9))throw Error('Invalid disaster history');
 const recovery=raw.recovery??null;if(recovery!==null&&(!check(recovery)||!validInt(recovery.until,1,1e7)||recovery.until<recovery.start))throw Error('Invalid recovery');return {v:1,next:raw.next,active:raw.active?{...raw.active}:null,recovery,prevention,resolved:raw.resolved,failed:raw.failed,loss:raw.loss,history:raw.history.map(a=>({...a}))};
}
function disasterDef(){return s.disaster.active?DISASTER_DEFS.find(d=>d[0]===s.disaster.active.id):null}
function disasterFactor(kind,site){
 const active=s.disaster.active,r=s.disaster.recovery,a=active||(r&&r.until>s.day?r:null),d=a&&DISASTER_DEFS.find(x=>x[0]===a.id);if(!a||!d||(site&&site.id!==a.site))return 1;
 const factor=d[10][kind];return typeof factor==='number'?1+(factor-1)*(.55+.15*a.severity)*(active?1:.4):1;
}
function disasterBlocked(site,key){
 const a=s.disaster.active,d=disasterDef();if(!a||!d||a.site!==site.id)return '';
 const kind=d[10].delay;
 const groups={prepress:['preflight','correct','proof','approval'],press:['makeready','print'],quality:['quality','inspect'],ship:['dispatch','ship'],all:['preflight','correct','proof','approval','makeready','print','quality','inspect','dispatch','ship']};
 return groups[kind]?.includes(key)?tr('Krisenbedingter Stillstand','Incident-related hold'):'';
}
function disasterCustomerBlocked(site,client){return [s.disaster.active,s.disaster.recovery&&s.disaster.recovery.until>s.day?s.disaster.recovery:null].some(a=>a&&a.site===site.id&&['customer','credit'].includes(a.id)&&a.customer&&a.customer===client)}
function disasterPrice(){const a=s.disaster.active,d=disasterDef();return a&&d?Math.round(d[8]*(.65+.35*a.severity)*(1+difficulty().pressure*.12)*(1-.12*(s.disaster.prevention[d[5]]||0))*characterFactors().crisis):0}
function disasterLoss(){const a=s.disaster.active,d=disasterDef();return a&&d?Math.round(d[9]*(.65+.35*a.severity)*(1+difficulty().pressure*.2)*(1-.10*(s.disaster.prevention[d[5]]||0))):0}
function disasterPay(n,site){const before=totals(g);book(g,'penalty',-n,site,g.t,true);const cost=Math.max(0,totals(g).spent-before.spent);s.costs+=cost;s.dayCosts+=cost;s.cash=g.cash;s.disaster.loss=Math.min(1e12,s.disaster.loss+n)}
function disasterFinish(resolved){
 const state=s.disaster,a=state.active,d=disasterDef();if(!a||!d)return false;const site=g.sites.find(x=>x.id===a.site),cost=resolved?disasterPrice():disasterLoss();
 if(resolved&&s.cash<cost)return false;
 disasterPay(cost,site);if(resolved){state.resolved++;s.mgmt.board=bound(s.mgmt.board+2);earnXP('management',60+a.severity*20)}
 else{state.failed++;s.rep=bound(s.rep-2*a.severity);s.mgmt.board=bound(s.mgmt.board-3*a.severity);if(site?.shop)site.shop.reputation=Math.max(65,(site.shop.reputation??100)-3*a.severity)}
 state.recovery=resolved?null:{...a,until:s.day+d[7]};state.history.unshift({...a,result:resolved?'resolved':'failed',cost});state.history=state.history.slice(0,12);state.active=null;
 state.next=s.day+Math.max(4,10-difficulty().pressure*2)+worldRoll(g.worldSeed??13,'disaster-next',s.day)%5;
 mgNote((resolved?'Notfall bewältigt: ':'Notfall eskaliert: ')+d[1],(resolved?'Incident contained: ':'Incident escalated: ')+d[2]);return true;
}
function disasterDay(){
 const state=s.disaster;if(state.recovery&&s.day>=state.recovery.until)state.recovery=null;if(state.active){if(s.day>=state.active.due)disasterFinish(false);return}
 if(s.day<state.next||s.day<10||!g.sites.length||s.mgmt.fired)return;
 const site=g.sites[worldRoll(g.worldSeed??13,'disaster-site',s.day)%g.sites.length],risk=DISASTER_DEFS.map(d=>{
 const prevention=(state.prevention[d[5]]||0)+(d[5]==='it'?(livingSite(g,site)?.security||0):d[5]==='quality'?(livingSite(g,site)?.cert||0):0);
 const extra=d[5]==='quality'&&s.mgmt.quality<65?3:d[5]==='safety'&&s.mgmt.fatigue>55?3:d[5]==='maintenance'&&site.presses.some(p=>p.wear>65)?3:0;
 return Math.max(1,8+extra-2*prevention);
 });
 let roll=worldRoll(g.worldSeed??13,'disaster-type',s.day)%risk.reduce((a,b)=>a+b,0),i=0;while(i<risk.length-1&&roll>=risk[i])roll-=risk[i++];
 const d=DISASTER_DEFS[i],severity=Math.max(1,Math.min(3,1+worldRoll(g.worldSeed??13,'disaster-severity',s.day)%2+(difficulty().pressure===2?1:0)-Math.floor((state.prevention[d[5]]||0)/2)));
 const customer=(site.shop.customers??[]).slice().sort((a,b)=>b.revenue-a.revenue)[0]?.client??'';
 state.active={id:d[0],site:site.id,start:s.day,due:s.day+d[6],severity,customer:customer.slice(0,150)};
 mgNote('NOTFALL: '+d[1],'EMERGENCY: '+d[2]);notify(tr('Notfall: ','Emergency: ')+tr(d[1],d[2]));
}
function disasterBrief(){
 const state=s.disaster,a=state.active,d=disasterDef();return {recovery:state.recovery&&state.recovery.until>s.day?{until:state.recovery.until,site:state.recovery.site,title:tr(...DISASTER_DEFS.find(x=>x[0]===state.recovery.id).slice(1,3))}:null,active:a&&d?{...a,title:tr(d[1],d[2]),response:tr(d[3],d[4]),cost:disasterPrice(),loss:disasterLoss(),enabled:s.cash>=disasterPrice()&&!s.mgmt.fired}:null,next:state.next,resolved:state.resolved,failed:state.failed,loss:state.loss,prevention:DISASTER_PREVENTION.map(([id,de,en])=>{const level=state.prevention[id]||0,cost=450*(level+1);return {id,name:tr(de,en),level,cost,enabled:level<3&&s.cash>=cost&&!s.mgmt.fired}}),history:state.history.map(a=>{const d=DISASTER_DEFS.find(x=>x[0]===a.id);return {...a,title:tr(d[1],d[2])}})};
}
function disasterAction(key){
 if(s.mgmt.fired)return false;if(key==='resolve')return disasterFinish(true);
 if(!key.startsWith('prevent-'))return false;const id=key.slice(8),p=disasterBrief().prevention.find(x=>x.id===id);if(!p?.enabled)return false;
 const before=totals(g);book(g,'overhead',-p.cost,null,g.t,true);const cost=Math.max(0,totals(g).spent-before.spent);s.costs+=cost;s.dayCosts+=cost;s.cash=g.cash;s.disaster.prevention[id]=p.level+1;return true;
}
function initial(mode="normal"){return {v:VERSION,unified:true,...simDefaults(),mgmt:managementDefaults(mode),character:characterDefaults(),careerGoals:careerGoalDefaults(),disaster:disasterDefaults(),xp:0,xpSources:{orders:0,studio:0,management:0,projects:0,legacy:0},expansion:expansionDefaults(),skills:[],skillRanks:{},focus:null,keystone:null,keystoneDay:0,trophies:[],onTime:0,shift:1,lang:"de",cash:mode==="hardcore"?28000:mode==="hard"?36000:45000,day:1,rep:10,staff:4,done:0,revenue:0,costs:0,serial:0,machines:machineSpecs.map(()=>({level:1,condition:100})),offers:[],jobs:[],log:[{day:1,de:"Werk eröffnet.",en:"Factory opened."}]}}
let s=initial(), selected=0;
const skillDefs=[
["lean","production",1,null,"Lean Production","Lean production","15 % mehr Kapazität","+15% capacity"],
["maint","production",2,"lean","Predictive Maintenance","Predictive maintenance","20 % weniger Verschleiß","20% less wear"],
["auto","production",3,"maint","Smart Factory","Smart factory","Weitere 25 % Kapazität","+25% additional capacity"],
["buy","finance",1,null,"Strategischer Einkauf","Strategic sourcing","10 % weniger Materialkosten","10% lower material cost"],
["cost","finance",2,"buy","Kostenkontrolle","Cost control","15 % weniger Fixkosten","15% lower overhead"],
["margin","finance",3,"cost","Premium-Margen","Premium margins","10 % mehr Auftragsumsatz","10% higher job revenue"],
["people","management",1,null,"Teamführung","Team leadership","15 % günstigere Einstellungen","15% cheaper hiring"],
["quality","management",2,"people","Qualitätsmanagement","Quality management","Zusätzlicher Ruf bei pünktlicher Lieferung","Extra reputation for on-time deliveries"],
["sales","management",3,"quality","Key Account Manager","Key account manager","15 % mehr Auftragsumsatz","15% higher job revenue"]];
const trophyDefs=[
["first","Erster Auftrag","First delivery","Einen Auftrag abschließen","Complete one order",x=>x.done>=1],
["five","Serienproduktion","Serial production","Fünf Aufträge abschließen","Complete five orders",x=>x.done>=5],
["ten","Druckmeister","Print master","Zehn Aufträge abschließen","Complete ten orders",x=>x.done>=10],
["cash","Sechsstelliger Erfolg","Six figures","100.000 € Kapital erreichen","Reach €100,000 capital",x=>x.cash>=100000],
["team","Starkes Team","Strong team","Mindestens acht Mitarbeiter","At least eight employees",x=>x.staff>=8],
["machine","Hightech-Pionier","High-tech pioneer","Vier Druckmaschinen betreiben oder historische Maschinenstufe 4 erreichen","Operate four presses or reach legacy machine level four",x=>x.machines.some(m=>m.level>=4)||(x.workshop?.sites||[]).reduce((n,site)=>n+site.presses.length,0)>=4],
["reputation","Branchenstar","Industry star","Ruf von mindestens 50","Reputation of at least 50",x=>x.rep>=50],
["expert","Meisterstratege","Master strategist","Neun Talente freischalten","Unlock nine talents",x=>x.skills.length>=9],
["ontime","Termintreue","On-time champion","Zehn pünktliche Lieferungen","Ten on-time deliveries",x=>x.onTime>=10]];
skillDefs.push(
["setup","production",2,"lean","Rüstoptimierung","Setup optimisation","10 % mehr Kapazität","+10% capacity"],
["flow","production",3,"setup","Materialfluss","Material flow","Weitere 15 % Kapazität","+15% capacity"],
["energy","finance",2,"cost","Energiemanagement","Energy management","10 % weniger Fixkosten","10% lower overhead"],
["risk","finance",3,"energy","Finanzstrategie","Financial strategy","Halbierte Kreditzinsen","Half loan interest"],
["coach","management",2,"people","Ausbildungsbetrieb","Training academy","25 % günstigere Schulungen","25% cheaper training"],
["market","management",3,"sales","Marktführer","Market leader","10 % mehr Angebotswert","+10% offer value"]);
trophyDefs.push(
["hundred","Hundert Aufträge","Hundred orders","100 Aufträge liefern","Deliver 100 orders",x=>x.done>=100],
["million","Millionär","Millionaire","1 Mio. € Kontostand","Reach €1m cash",x=>x.cash>=1000000],
["trained","Meisterschule","Master academy","Training auf Stufe 5","Training level 5",x=>x.training>=5],
["green","Grünes Werk","Green factory","Effizienz auf Stufe 5","Efficiency level 5",x=>x.efficiency>=5],
["brand","Markenname","Brand name","Marketing auf Stufe 5","Marketing level 5",x=>x.marketing>=5],
["survivor","Ein Jahr am Markt","One year in business","Tag 365 erreichen","Reach day 365",x=>x.day>=365],
["empire","Industrie-Champion","Industry champion","15 Talente freischalten","Unlock 15 talents",x=>x.skills.length>=15]);
skillDefs.push(
["union","management",2,"people","Sozialpartnerschaft","Labour relations","Weniger Belastung und mehr Vertrauen","Less fatigue and more trust"],
["governance","management",3,"union","Corporate Governance","Corporate governance","Stärkeres Aufsichtsratsvertrauen","Stronger board confidence"],
["qa","production",2,"maint","Audit Excellence","Audit excellence","+12 Punkte Auditbereitschaft","+12 audit readiness"],
["safety","production",2,"qa","Zero Harm","Zero harm","Weniger Ermüdung und bessere Sicherheitsaudits","Less fatigue and better safety audits"],
["capital","finance",3,"risk","Kapitalstrategie","Capital strategy","10 % günstigerer Anteilsrückkauf","10% cheaper buybacks"],
["crisis","management",3,"governance","Krisenmanagement","Crisis management","25 % günstigere Krisenlösung","25% cheaper crisis resolution"]);
trophyDefs.push(
["peace","Sozialpartner","Social partner","Betriebsratvertrauen 90","Council trust 90",x=>x.mgmt.trust>=90],
["auditmaster","Audit-Meister","Audit master","Drei Audits bestanden","Pass three audits",x=>x.mgmt.auditPass>=3],
["cleanrun","Compliance-Profi","Compliance pro","Zehn Audits ohne Misserfolg","Ten audits without failure",x=>x.mgmt.auditPass>=10&&x.mgmt.auditFail===0],
["funding","Kapitalrunde","Funding round","Investor beteiligt","Secure investor funding",x=>x.mgmt.rounds>0],
["independent","Unabhängig","Independent","Alle Anteile zurückgekauft","Buy back all shares",x=>x.mgmt.rounds>0&&x.mgmt.equity===0],
["boardstar","Vorstandsstar","Board star","Aufsichtsratsvertrauen 95","Board confidence 95",x=>x.mgmt.board>=95],
["crisispro","Krisenprofi","Crisis pro","Fünf Krisen aktiv gelöst","Resolve five crises",x=>x.mgmt.resolved>=5],
["hardcore30","Hardcore-CEO","Hardcore CEO","30 Tage Hardcore ohne Abberufung","30 hardcore days without dismissal",x=>x.mgmt.mode==="hardcore"&&x.day>=31&&!x.mgmt.fired]);
const studioSites=x=>(x.workshop?.sites||[]).map(site=>site.studio).filter(Boolean);
trophyDefs.push(
 ["studio-first","Druckfreigabe","Print approval","Erstes Studioprojekt abschließen","Complete one studio commission",x=>studioSites(x).some(s=>s.completed>=1)],
 ["studio-nine","Vom Proof zum Archiv","Proof to archive","Alle neun Studioprojekte abschließen","Complete nine studio commissions",x=>studioSites(x).some(s=>s.completed>=9)],
 ["studio-skills","Workflow-Leitung","Workflow lead","Alle drei Fachgebiete auf Stufe drei ausbauen","Master all three studio disciplines",x=>studioSites(x).some(s=>Object.values(s.skills).filter(n=>n===3).length===3)]);
skillDefs.push(
 ["preflight-specialist","prepress",1,null,"Preflight-Spezialist","Preflight specialist","15 % schnellere Datenprüfung","15% faster file checks"],
 ["proof-expert","prepress",2,"preflight-specialist","Proof-Experte","Proof expert","20 % schnellere Proofs und Korrekturen","20% faster proofs and corrections"],
 ["workflow-architect","prepress",3,"proof-expert","Workflow-Architekt","Workflow architect","20 % schnellere Druckformen und Übergaben","20% faster plates and handovers"],
 ["studio-commercial","prepress",2,"preflight-specialist","Vorstufenkalkulation","Prepress estimating","10 % höheres Studiohonorar","10% higher studio fees"],
 ["resilience","prepress",3,"workflow-architect","Workflow-Resilienz","Workflow resilience","25 % günstigere Studio-Störungsbehebung","25% cheaper studio incident recovery"],
 ["precision","production",3,"qa","Prozessstabilität","Process stability","8 % geringerer Qualitätsrisikofaktor","8% lower quality risk factor"],
 ["mentor","management",3,"coach","Mentoring","Mentoring","10 % mehr Auftrags-XP","10% more order XP"]);
trophyDefs.push(
 ["studio-punctual","Terminsicheres Studio","Reliable studio","Fünf pünktliche Studioprojekte","Five on-time studio commissions",x=>studioSites(x).some(s=>s.completed-s.late>=5)],
 ["studio-all","Digitales Vorstufenlabor","Digital prepress lab","Alle 15 Studioprojekte abschließen","Complete all 15 studio commissions",x=>studioSites(x).some(s=>s.completed>=15)],
 ["studio-rescue","Workflow-Retter","Workflow rescue","Drei Studio-Störungen beheben","Resolve three studio incidents",x=>studioSites(x).some(s=>(s.resolved||0)>=3)],
 ["native-expert","Digitaler Meisterbetrieb","Digital master plant","Alle fünf Vorstufen-Karriereskills besitzen","Own all five prepress career skills",x=>["preflight-specialist","proof-expert","workflow-architect","studio-commercial","resilience"].every(id=>x.skills.includes(id))],
 ["plant-network","Werksverbund","Plant network","Drei Standorte betreiben","Operate three sites",x=>(x.workshop?.sites.length||0)>=3],
 ["delivery25","Verlässlicher Partner","Reliable partner","25 pünktliche Lieferungen","25 on-time deliveries",x=>x.onTime>=25]);
// Two specialist talents open a switchable focus for each discipline.
skillDefs.push(
 ["inline-register","production",2,"setup","Inline-Registerregelung","Inline register control","6 % geringerer Qualitätsrisikofaktor","6% lower quality risk factor"],
 ["tool-care","production",2,"maint","Werkzeugpflege","Tool care","8 % weniger Verschleiß","8% less wear"],
 ["ink-pooling","finance",2,"buy","Sammelbestellung","Pooled purchasing","5 % weniger Materialkosten","5% lower material costs"],
 ["peak-shaving","finance",2,"energy","Lastspitzensteuerung","Peak shaving","6 % weniger Stromkosten","6% lower electricity costs"],
 ["shift-relief","management",2,"union","Schichtablösung","Shift relief","Zwei Punkte weniger Ermüdung pro Arbeitstag","Two fewer fatigue points per working day"],
 ["peer-review","management",2,"coach","Kollegiale Auditprüfung","Peer audit review","Sechs zusätzliche Punkte Auditbereitschaft","Six extra audit readiness points"],
 ["proof-routing","prepress",2,"proof-expert","Paralleles Proofing","Parallel proofing","8 % kürzere Proofzeit","8% shorter proof time"],
 ["plate-batch","prepress",2,"workflow-architect","Sammelbelichtung","Batch platemaking","8 % kürzere Druckformzeit","8% shorter platemaking time"]);
const focusPaths=[
 {id:'production',de:'Serienfertigung',en:'Volume production',effectDE:'8 % zusätzliche Kapazität',effectEN:'8% extra capacity',pair:['inline-register','tool-care'],reward:'capacity'},
 {id:'finance',de:'Premiumgeschäft',en:'Premium contracts',effectDE:'6 % zusätzlicher Auftragsumsatz',effectEN:'6% extra order revenue',pair:['ink-pooling','peak-shaving'],reward:'sales'},
 {id:'management',de:'Auditführung',en:'Audit leadership',effectDE:'8 zusätzliche Punkte Auditbereitschaft',effectEN:'8 extra audit readiness points',pair:['shift-relief','peer-review'],reward:'quality'},
 {id:'prepress',de:'Schnellfreigabe',en:'Fast approval',effectDE:'10 % kürzere Freigabezeit',effectEN:'10% shorter approval time',pair:['proof-routing','plate-batch'],reward:'studioPay'}
];
const linkedTalents=[
 {id:'plate-logistics',group:'production',parents:['setup','plate-batch'],de:'Druckformlogistik',en:'Plate logistics',base:5,effect:['kürzere Rüstzeit in der Vorstufe','shorter prepress makeready'],metric:['Studioprojekte','studio commissions'],value:x=>studioSites(x).reduce((n,a)=>n+a.completed,0),goals:[5,25,100],reward:'studioSpeed'},
 {id:'ink-recovery',group:'finance',parents:['ink-pooling','inline-register'],de:'Farbrückgewinnung',en:'Ink recovery',base:4,effect:['weniger Materialkosten','lower supply costs'],metric:['gelieferte Aufträge','delivered orders'],value:x=>x.done,goals:[10,50,200],reward:'capacity'},
 {id:'shift-academy',group:'management',parents:['coach','tool-care'],de:'Werkstattakademie',en:'Workshop academy',base:8,effect:['weniger Schulungskosten','lower training costs'],metric:['bestandene Audits','passed audits'],value:x=>x.mgmt.auditPass,goals:[1,5,20],reward:'quality'},
 {id:'proof-contract',group:'prepress',parents:['proof-routing','margin'],de:'Farbverbindlicher Kontraktproof',en:'Contract proofing',base:5,effect:['höheres Studiohonorar','higher studio fees'],metric:['pünktliche Studioprojekte','on-time studio commissions'],value:x=>studioSites(x).reduce((n,a)=>n+a.completed-a.late,0),goals:[3,20,75],reward:'studioPay'}
];
const linksById=Object.fromEntries(linkedTalents.map(link=>[link.id,link]));
for(const link of linkedTalents){
 skillDefs.push([link.id,link.group,3,link.parents[0],link.de,link.en,link.base+' % '+link.effect[0],link.base+'% '+link.effect[1]]);
}
function linkedBonus(id){
 const link=linksById[id];
 return bonus(id,link.base/100)*(s.focus===link.group?1.5:1);
}
function meetsPrerequisites(state,def,currentRank){
 const special=advancedById[def[0]];if(special?.legend)return special.parents.every(id=>rankOf(state,id)>=currentRank+1);
 const link=linksById[def[0]];
 if(link)return link.parents.every(id=>rankOf(state,id)>=currentRank+1);
 return !def[3]||rankOf(state,def[3])>=requiredRank(currentRank);
}
function focusDepth(state,path){return Math.min(...path.pair.map(id=>rankOf(state,id)))}
function setFocus(id){
 const path=focusPaths.find(p=>p.id===id);
 if(!path||focusDepth(s,path)<1||s.focus===id)return false;
 s.focus=id;
 return true;
}
// Version 1 saves remain compatible: an old unlocked skill is rank 1.
const MAX_RANK=5;
const rankOf=(state,id)=>state.skills.includes(id)?(state.skillRanks?.[id]??1):0;
const rank=id=>rankOf(s,id);
const strength=id=>rank(id)?1+.15*(rank(id)-1):0;
const bonus=(id,base)=>base*strength(id);
const rankCost=(d,r)=>r===0?d[2]:d[2]+r;
function rankSpend(d,r){let n=0;for(let j=0;j<r;j++)n+=rankCost(d,j);return n}
function totalRanks(x){return skillDefs.reduce((n,d)=>n+rankOf(x,d[0]),0)}
function levelInfo(x){const n=Math.floor(Math.sqrt(x.xp/100)),start=n*n*100,next=(n+1)*(n+1)*100;return {level:n+1,levelXP:x.xp-start,levelTarget:next-start,nextXP:next}}
function levelPerk(){return Math.min(.05,Math.floor((levelInfo(s).level-1)/5)*.01)}
function xpSources(raw,xp){const keys=['orders','studio','management','projects','legacy'];if(raw&&keys.every(k=>validInt(raw[k],0,xp))&&keys.reduce((n,k)=>n+raw[k],0)===xp)return Object.fromEntries(keys.map(k=>[k,raw[k]]));return {orders:0,studio:0,management:0,projects:0,legacy:xp}}
function earnXP(kind,n){n=Math.max(0,Math.min(1e12-s.xp,Math.round(n)));if(!n)return;const old=levelInfo(s).level;s.xp+=n;s.xpSources[kind]+=n;const next=levelInfo(s).level;if(next>old){note('Karrierestufe '+next+' erreicht.','Career level '+next+' reached.');notify(tr('Karrierestufe ','Career level ')+next)}}
function orderExperience(job,workshop=s.workshop){const price=Math.max(0,Number(job.price)||0),spec=workshop?.shop?.templates?.[job.spec]??(typeof BY_ORDER!=='undefined'?BY_ORDER[job.spec]:null);
 const size=Math.max(50,Number(spec?.copies)||500),steps=spec?.route?.length??1;
 const complexity=Math.min(35,Math.round(Math.sqrt(size/100)*3+steps*5));
 const value=Math.min(95,Math.round(Math.sqrt(price)*3));
 const timely=Number.isFinite(job.delivered)&&job.delivered<=job.due;
 const costs=Object.values(job.costs||{}).reduce((n,v)=>n+(Number.isFinite(v)?Math.max(0,v):0),0);
 const margin=price>0?(price-costs)/price:0;
 const base=Math.min(180,15+value+complexity+(timely?20:0));
 return Math.max(10,Math.round(base*(margin<0?.45:margin<.08?.7:1)*(job.production?.path==='partner'?.7:1)));
}
function softCap(raw,threshold,limit){return raw<=threshold?raw:threshold+(limit-threshold)*(1-Math.exp(-(raw-threshold)/(limit-threshold)));}

const milestones=[
 {id:'volume',de:'Produktionsmeister',en:'Production master',metricDE:'Gelieferte Aufträge',metricEN:'Delivered orders',targets:[25,250,1000],value:x=>x.done,reward:'capacity'},
 {id:'delivery',de:'Terminmeister',en:'Delivery master',metricDE:'Pünktliche Lieferungen',metricEN:'On-time deliveries',targets:[50,250,1000],value:x=>x.onTime,reward:'sales'},
 {id:'studio',de:'Workflow-Meister',en:'Workflow master',metricDE:'Studioprojekte',metricEN:'Studio commissions',targets:[25,100,500],value:x=>studioSites(x).reduce((n,a)=>n+a.completed,0),reward:'studioSpeed'},
 {id:'audit',de:'Audit-Legende',en:'Audit legend',metricDE:'Bestandene Audits',metricEN:'Passed audits',targets:[15,50,150],value:x=>x.mgmt.auditPass,reward:'quality'},
 {id:'talent',de:'Talent-Meister',en:'Talent master',metricDE:'Erworbene Skillränge',metricEN:'Purchased skill ranks',targets:[30,75,140],value:totalRanks,reward:'incidentCost'}
];
for(const path of focusPaths){
 milestones.push({id:'specialist-'+path.id,de:path.de,en:path.en,
  metricDE:'Niedrigster Rang der beiden Fokustalente',metricEN:'Lower of the two focus talent ranks',
  targets:[1,3,5],value:state=>focusDepth(state,path),reward:path.reward});
}
const milestoneMeta={};
for(const m of milestones)for(const [j,target] of m.targets.entries()){
 const key='mastery-'+m.id+'-'+(j+1),tier=['I','II','III'][j];
 milestoneMeta[key]={family:m.id,target,tier:j+1,value:m.value,metricDE:m.metricDE,metricEN:m.metricEN,reward:m.reward};
 trophyDefs.push([key,m.de+' '+tier,m.en+' '+tier,m.metricDE+': '+target,m.metricEN+': '+target,x=>m.value(x)>=target]);
}
const trophyRewards={"studio-punctual":["studioPay",.03],"studio-rescue":["incidentCost",.05],"native-expert":["studioSpeed",.05],"delivery25":["sales",.03],"auditmaster":["quality",.03],"plant-network":["capacity",.03]};
for(const [key,m] of Object.entries(milestoneMeta))trophyRewards[key]=[m.reward,m.tier*.01];
const challengesById={};
for(const link of linkedTalents){
 for(const [index,neededRank] of [1,3,5].entries()){
  const id='challenge-'+link.id+'-'+neededRank,target=link.goals[index],tier=['I','II','III'][index];
  challengesById[id]={link,neededRank,target};
  trophyDefs.push([id,link.de+' '+tier,link.en+' '+tier,
   'Talent auf Rang '+neededRank+' und '+target+' '+link.metric[0],
   'Talent rank '+neededRank+' and '+target+' '+link.metric[1],
   state=>rankOf(state,link.id)>=neededRank&&link.value(state)>=target]);
  trophyRewards[id]=[link.reward,(index+1)*.01];
 }
}
function challengeProgress(id){
 const challenge=challengesById[id];
 if(!challenge)return null;
 const {link,neededRank,target}=challenge;
 return {rank:rank(link.id),neededRank,target,value:link.value(s),metric:tr(...link.metric)};
}
function reward(key){return Object.entries(trophyRewards).reduce((n,[id,[kind,value]])=>n+(kind===key&&s.trophies.includes(id)?value:0),0)}
function studioBonus(key){
 const stage=({preflight:bonus("preflight-specialist",.15),proof:bonus("proof-expert",.2)+bonus("proof-routing",.08),correct:bonus("proof-expert",.2),ctp:bonus("workflow-architect",.2)+bonus("plate-batch",.08),makeready:bonus("workflow-architect",.2)+linkedBonus("plate-logistics"),approval:bonus("workflow-architect",.2)+(s.focus==="prepress"?.1:0),dispatch:bonus("workflow-architect",.2)})[key]||0;
 if(key==="pay")return 1+linkedBonus("proof-contract")+(bonus("studio-commercial",.1))+reward("studioPay");
 if(key==="incident")return Math.max(.35,1-bonus('resilience',.25)-reward('incidentCost')-(exp().digital>=6?.10:0));
 return Math.max(.25,Math.min(1.25,1-stage-reward('studioSpeed')-digitalStage(key)-(['preflight','proof','correct','ctp','makeready','approval','dispatch'].includes(key)?advancedBonus('stage'):0)-advancedBonus(key)))*incidentFactor('prepress')*characterFactors().studio*(1-goalBonus('studio'));
}
const has=id=>rank(id)>0, points=()=>Math.floor(s.xp/100)-skillDefs.reduce((n,d)=>n+rankSpend(d,rank(d[0])),0);
function requiredRank(r){return Math.min(3,Math.max(1,r))}
function canRank(d){const r=rank(d[0]);return !s.mgmt.fired&&r<MAX_RANK&&points()>=rankCost(d,r)&&meetsPrerequisites(s,d,r)}
function skillDepth(d){let depth=0,prior=d[3];while(prior){depth++;prior=skillDefs.find(x=>x[0]===prior)?.[3]}return depth}
function milestoneProgress(key){const m=milestoneMeta[key];if(!m)return null;return {family:m.family,tier:m.tier,value:m.value(s),target:m.target,metric:tr(m.metricDE,m.metricEN)}}
function progress(){const level=levelInfo(s),ranks=totalRanks(s),next=Object.keys(milestoneMeta).filter(k=>!s.trophies.includes(k)).map(k=>({key:k,...milestoneProgress(k)})).sort((a,b)=>b.value/b.target-a.value/a.target)[0]||null;const active=focusPaths.find(p=>p.id===s.focus);return {...level,focusName:active?tr(active.de,active.en):null,xp:s.xp,xpSources:{...s.xpSources},levelPerk:levelPerk(),nextPerk:levelPerk()>=.05?null:1+5*(Math.floor((level.level-1)/5)+1),spent:skillDefs.reduce((n,d)=>n+rankSpend(d,rank(d[0])),0),totalCost:skillDefs.reduce((n,d)=>n+rankSpend(d,MAX_RANK),0),points:points(),owned:s.skills.length,skills:skillDefs.length,ranks,maxRanks:skillDefs.length*MAX_RANK,earned:s.trophies.length,trophies:trophyDefs.length,next};}
skillDefs.push(...[["card-control","finance",1,"buy","Firmenkarte","Company card","10 % höherer Kartenrahmen","10% larger card limit"],["treasury","finance",2,"card-control","Treasury","Treasury","20 % weniger Kartenzinsen","20% lower card interest"],["credit-rating","finance",2,"treasury","Bonitätsmanagement","Credit management","Zusätzliche Bonität bei Tilgung","Extra credit rating on repayment"],["expense-policy","finance",2,"card-control","Ausgabenrichtlinie","Expense policy","5 % weniger Ereigniskosten","5% lower event costs"],["cfo-master","finance",3,"credit-rating","CFO-Meister","CFO master","10 % günstigerer Liefervertrag","10% cheaper supply contract"],["colleague","management",1,"people","Kollegialität","Collegiality","Teamgespräche: zusätzliche Motivation","Team meetings: extra morale"],["mentor-pro","management",2,"colleague","Mentor","Mentor","Mehr Praxis je Mentoring","More practice per mentoring session"],["mediation","management",2,"colleague","Konfliktmoderation","Conflict mediation","Zusätzliches Vertrauen bei Teamgesprächen","Extra trust from team meetings"],["wellbeing","management",2,"mediation","Gesunde Schicht","Healthy shift","2 Punkte weniger tägliche Ermüdung","2 less daily fatigue"],["culture-master","management",3,"mentor-pro","Teamarchitekt","Team architect","4 % Kapazitätsbonus mit Belegschaft","4% capacity bonus with staff"],["digital-ticket","prepress",1,"preflight-specialist","Digitale Auftragstasche","Digital job ticket","4 % schnellere Digitalprojekte","4% faster digital projects"],["erp-integrator","prepress",2,"digital-ticket","ERP/MIS-Integrator","ERP/MIS integrator","5 % geringere Projektkosten","5% lower project costs"],["xjdf-expert","prepress",2,"erp-integrator","XJDF / DFE","XJDF / DFE","4 % schnellere Vorstufe nach Projektabschluss","4% faster prepress after project completion"],["data-quality","prepress",2,"digital-ticket","Stammdatenqualität","Master data quality","4 % weniger Qualitätsrisiko nach ERP","4% lower quality risk after ERP"],["digital-master","prepress",3,"xjdf-expert","Digitalisierungsexperte","Digitalisation expert","5 % mehr Kapazität nach MES","5% more capacity after MES"],["buyer-network","finance",1,"buy","Lieferanten-Netzwerk","Supplier network","4 % zusätzlicher Materialrabatt mit Vertrag","4% extra material discount with contract"],["tender-pro","management",2,"sales","Ausschreibungsexperte","Tender expert","2 % mehr Angebotspreisspielraum","2% more quote headroom"],["customer-care","management",2,"tender-pro","Kundenbindung","Customer retention","Mehr Ruf bei Marktaktion","More reputation from market action"],["rival-watch","management",2,"tender-pro","Wettbewerbsanalyse","Competitive intelligence","Weniger Konkurrenzdruck","Lower rival pressure"],["market-master","management",3,"rival-watch","Marktstratege","Market strategist","4 % mehr Umsatz bei aktiver Marktaktion","4% more sales during market action"],["hub-planner","production",2,"flow","Hub-Planer","Hub planner","3 % weniger Transportkosten im Netzwerk","3% lower network freight cost"],["central-buy","finance",2,"buyer-network","Zentrale Beschaffung","Central sourcing","4 % weniger Materialkosten im Netzwerk","4% lower network material cost"],["group-leader","management",3,"governance","Konzernleitung","Group leadership","Mehr Beiratsvertrauen bei Netzwerkprojekt","More board confidence on network project"],["turnaround","management",2,"crisis","Turnaround-Manager","Turnaround manager","10 % günstigere Ereignisbewältigung","10% cheaper event resolution"],["legacy-master","production",3,"hub-planner","Industrie-Legende","Industry legend","3 % Kapazitätsbonus je Prestigestufe","3% capacity per prestige tier"]]);

// Original branching mastery system inspired by action-RPG progression; IDs remain stable.
const ADVANCED_PATHS=[["press","production","lean","maint","Druckmaschinen-Meister","Press master",[["Rüstzeit-Analyse","Setup analysis","makeready",0.04],["Schmierstoff-Optimierung","Lubrication optimisation","wear",0.04],["Taktsynchronisation","Cycle synchronisation","capacity",0.03],["Inline-Qualitätsregelung","Inline quality control","quality",0.03],["Unaufhaltsame Presse","Unstoppable press","capacity",0.08]]],["logistics","production","hub-planner","flow","Materialfluss-Meister","Material flow master",[["Materialdisposition","Material planning","supplytime",0.06],["Frachtkonsolidierung","Freight consolidation","freight",0.04],["Versandautomatik","Dispatch automation","dispatch",0.04],["Engpass-Manager","Bottleneck manager","capacity",0.025],["Synchroner Werksverbund","Synchronous factory network","supplytime",0.15]]],["sourcing","finance","buyer-network","cost","Einkaufs-Meister","Sourcing master",[["Bedarfsbündelung","Demand consolidation","supplies",0.025],["Partnerkalkulation","Partner costing","partner",0.03],["Gemeinkostenanalyse","Overhead analysis","fixed",0.03],["Zinsoptimierung","Interest optimisation","interest",0.04],["Einkaufs-Großmeister","Grandmaster buyer","supplies",0.09]]],["treasury","finance","credit-rating","margin","Finanz-Meister","Treasury master",[["Angebotskalkulation","Bid costing","quote",0.012],["Fremdvergabe-Verhandlung","Outsourcing negotiation","partner",0.035],["SLA-Kalkulation","SLA costing","service",0.015],["Kartencontrolling","Card controlling","cardInterest",0.05],["Kaufmännische Legende","Commercial legend","quote",0.05]]],["people","management","mentor-pro","union","Personal-Meister","People master",[["Lernwerkstatt","Learning workshop","training",0.06],["Ergonomische Schichten","Ergonomic shifts","fatigue",1],["Audit-Coaching","Audit coaching","audit",2],["Deeskalation","De-escalation","crisis",0.04],["Vertrauensarchitekt","Trust architect","fatigue",3]]],["customer","management","customer-care","market-master","Kunden-Meister","Customer master",[["Wertbasierte Angebote","Value-based offers","quote",0.012],["Kundenportfolio","Customer portfolio","sales",0.025],["Vertragsexzellenz","Contract excellence","service",0.015],["Kunden-Audit","Customer audit","audit",2],["Vertragspapst","Contract champion","service",0.04]]],["workflow","prepress","workflow-architect","proof-expert","Workflow-Meister","Workflow master",[["Automatisierte Eingangskontrolle","Automated intake checks","preflight",0.04],["Spektral-Proofing","Spectral proofing","proof",0.04],["Korrekturschleifen","Correction loops","correct",0.04],["CTP-Warteschlange","CTP queue","ctp",0.04],["Zero-Touch-Meister","Zero-touch master","stage",0.08]]],["digital","prepress","digital-master","erp-integrator","Digital-Meister","Digital master",[["Projektcontrolling","Project controlling","project",0.035],["Rollout-Orchestrierung","Rollout orchestration","projectTime",0.06],["Digitale Freigabe","Digital approval","approval",0.04],["Automatische Montage","Automatic imposition","makeready",0.04],["Industrie 4.0 Architekt","Industry 4.0 architect","stage",0.06]]]];
const ADVANCED_LABELS={"makeready":["kürzere Rüstzeit","shorter makeready"],"wear":["weniger Verschleiß","less wear"],"capacity":["mehr Kapazität","extra capacity"],"quality":["geringeres Qualitätsrisiko","lower quality risk"],"supplytime":["kürzere Lieferzeit","shorter supply lead time"],"freight":["geringere Frachtkosten","lower freight costs"],"dispatch":["kürzere Versandvorbereitung","shorter dispatch preparation"],"supplies":["geringere Materialkosten","lower material costs"],"partner":["geringere Fremdvergabekosten","lower outsourcing costs"],"fixed":["geringere Fixkosten","lower fixed costs"],"interest":["geringere Kreditzinsen","lower loan interest"],"quote":["zusätzlicher Angebotspreisspielraum (Prozentpunkte)","additional quote headroom (percentage points)"],"service":["zusätzlicher SLA-Bonus bei Erfolg (Prozentpunkte)","additional SLA bonus on success (percentage points)"],"cardInterest":["geringere Kartenzinsen","lower card interest"],"training":["kürzere Fachschulung","shorter role training"],"fatigue":["Punkte weniger Ermüdung täglich","less fatigue points per day"],"audit":["zusätzliche Auditpunkte","additional audit points"],"crisis":["geringere Krisenkosten","lower crisis costs"],"sales":["mehr Standardwaren-Umsatz","higher standard goods revenue"],"preflight":["kürzerer Preflight","shorter preflight"],"proof":["kürzere Proofzeit","shorter proof time"],"correct":["kürzere Korrekturzeit","shorter correction time"],"ctp":["kürzere Druckformzeit","shorter platemaking"],"stage":["kürzere Vorstufenzeit","shorter prepress time"],"project":["geringere Digitalkosten","lower digital project cost"],"projectTime":["kürzere Projektlaufzeit","shorter project duration"],"approval":["kürzere Freigabezeit","shorter approval time"]};
const advancedById={},advancedPaths=[];
for(const [id,group,root,second,de,en,nodes] of ADVANCED_PATHS){
 const ids=[];
 for(const [i,[name,english,kind,value]] of nodes.entries()){
  const key='master-'+id+'-'+(i+1),prior=i?ids[i-1]:root,legend=i===4;
  const labels=ADVANCED_LABELS[kind],unit=['audit','fatigue'].includes(kind)?String(value):Math.round(value*1000)/10+' %';
  advancedById[key]={key,path:id,kind,value,legend,parents:legend?[prior,second]:[prior]};
  skillDefs.push([key,group,2+Math.floor(i/2),prior,name,english,unit+' '+labels[0],unit+' '+labels[1]]);
  ids.push(key);
 }
 advancedPaths.push({id,group,de,en,ids,key:ids[4]});
}
const advancedByKind={};for(const a of Object.values(advancedById))(advancedByKind[a.kind]??=[]).push(a);
const ADVANCED_CAPS={capacity:.18,wear:.18,quality:.12,supplytime:.24,freight:.12,supplies:.15,partner:.13,fixed:.1,interest:.15,quote:.10,service:.07,cardInterest:.15,training:.18,fatigue:6,audit:8,crisis:.12,sales:.10,preflight:.15,proof:.15,correct:.15,ctp:.15,makeready:.15,approval:.15,dispatch:.12,stage:.15,project:.12,projectTime:.18};
function advancedBonus(kind){
 let n=0;for(const a of advancedByKind[kind]??[])if(!a.legend||s.keystone===a.key)n+=bonus(a.key,a.value);
 return Math.min(ADVANCED_CAPS[kind]??0,n)
}
function advancedFactor(kind){return 1-advancedBonus(kind)}
function activateKeystone(id){
 if(!advancedById[id]?.legend||!rank(id)||s.keystone===id||s.mgmt.fired||s.keystone&&s.day<(s.keystoneDay??0)+3)return false;
 s.keystone=id;s.keystoneDay=s.day;note('Schlüsseltalent aktiviert: '+skillDefs.find(d=>d[0]===id)[4],'Keystone activated: '+skillDefs.find(d=>d[0]===id)[5]);return true
}
function masteryValue(x,id){
 const jobs=['press','customer'].includes(id)?x.workshop?.sites.flatMap(site=>site.shop.jobs)||[]:[];
 if(id==='press')return jobs.filter(j=>j.phase==='paid'&&!j.partner&&Number(j.printed)>0).length;
 if(id==='logistics')return x.onTime;
 if(id==='sourcing')return x.expansion?.contracts??0;
 if(id==='treasury')return x.expansion?.paid??0;
 if(id==='people')return x.expansion?.mentors??0;
 if(id==='customer')return jobs.filter(j=>j.phase==='paid'&&j.serviceResult?.success).length;
 if(id==='workflow')return studioSites(x).reduce((n,a)=>n+a.completed,0);
 return x.expansion?.digital??0
}
const masteryGoals={press:[3,25,100],logistics:[10,75,250],sourcing:[1,5,15],treasury:[1,5,15],people:[2,10,30],customer:[2,15,50],workflow:[5,25,100],digital:[1,3,6]};
const masteryMetrics={press:['eigene Druckaufträge','in-house print jobs'],logistics:['pünktliche Lieferungen','on-time deliveries'],sourcing:['Lieferverträge','supply contracts'],treasury:['qualifizierte Tilgungen','qualified repayments'],people:['Mentoring-Einsätze','mentoring sessions'],customer:['erfüllte Serviceverträge','fulfilled service contracts'],workflow:['Studioprojekte','studio commissions'],digital:['Digitalprojekte','digital projects']};
for(const path of advancedPaths){
 for(const [i,r] of [1,3,5].entries()){
  const target=masteryGoals[path.id][i],metric=masteryMetrics[path.id];
  trophyDefs.push(['legend-'+path.id+'-'+r,path.de+' '+['I','II','III'][i],path.en+' '+['I','II','III'][i],'Schlüsseltalent Rang '+r+' und '+target+' '+metric[0],'Keystone rank '+r+' and '+target+' '+metric[1],x=>rankOf(x,path.key)>=r&&masteryValue(x,path.id)>=target]);
 }
 trophyDefs.push(['legend-'+path.id+'-complete',path.de+' · Vollendet',path.en+' · Complete','Alle fünf Talente des Pfads auf Rang 5','All five path talents at rank 5',x=>path.ids.every(k=>rankOf(x,k)===5)]);
}
function advancedBrief(){return advancedPaths.map(p=>({id:p.id,group:p.group,name:tr(p.de,p.en),ids:p.ids,key:p.key,active:s.keystone===p.key,ready:rank(p.key)>0&&(!s.keystone||s.day>=(s.keystoneDay??0)+3)&&!s.mgmt.fired,rank:rank(p.key),metric:tr(...masteryMetrics[p.id]),value:masteryValue(s,p.id),goals:masteryGoals[p.id]}))}

const ADDON_EVENTS=[["coffee","Kaffeemaschine kaputt","Coffee machine broken",120,8,2],["replyall","Antwort an alle","Reply all",80,5,1],["wrong-label","10.000 Testetiketten","10,000 test labels",450,7,3],["excel","Excel abgestürzt","Spreadsheet crashed",180,5,2],["final-pdf","final_final_3.pdf","final_final_3.pdf",180,4,2],["audit-friday","Audit am Freitag","Friday audit",350,6,3],["consultant","Berater im Haus","Consultant arrives",300,4,3],["erp-monday","ERP-Go-live am Montag","ERP go-live Monday",500,8,4],["urgent","Kunde braucht es gestern","Customer needs it yesterday",250,6,2],["meeting","Meeting zum Meeting","Meeting about meetings",100,5,2],["chair","CEO bestellt Luxus-Bürostuhl","CEO orders luxury chair",220,3,2],["duplicate","Doppelte Rechnung","Duplicate invoice",160,4,3],["font","Schriftart verschwunden","Missing font",190,5,2],["barcode","Barcode liest sich nicht","Unreadable barcode",240,6,3],["supplier","Papier steckt im Stau","Paper stuck in traffic",420,7,3]],DIGITAL_PROJECTS=[["ticket","Digitale Auftragstasche","Digital job ticket",900,3],["erp","ERP/MIS und Stammdaten","ERP/MIS and master data",2200,5],["xjdf","XJDF / DFE-Workflow","XJDF / DFE workflow",3200,6],["mes","MES / OEE","MES / OEE",4500,7],["predict","Predictive Maintenance","Predictive maintenance",5500,8],["twin","Digital Twin & Cybersecurity","Digital twin & cybersecurity",7500,10]];
const NEW_OPERATION_EVENTS=[["plate-damage","Druckplatte beschädigt","Damaged printing plate",370,6,3,"quality"],["register-drift","Register driftet","Register drift",260,5,3,"quality"],["uv-fault","UV-Trockner ausgefallen","UV dryer fault",480,7,3,"capacity"],["cut-die","Stanzwerkzeug stumpf","Blunt cutting die",290,4,3,"capacity"],["material-tolerance","Material außerhalb Toleranz","Substrate out of tolerance",390,7,3,"supplies"],["supplier-strike","Lieferantenstreik","Supplier strike",460,7,4,"supplies"],["freight-delay","Spedition verpasst Abholung","Carrier missed pickup",220,5,2,"sales"],["spec-revision","Kunde ändert Spezifikation","Customer changes specification",200,4,2,"prepress"],["icc-profile","Falsches ICC-Profil","Wrong ICC profile",210,5,2,"prepress"],["dfecache","DFE-Warteschlange hängt","DFE queue stuck",320,6,3,"prepress"],["erp-dedup","Doppelte ERP-Stammdaten","Duplicate ERP master data",240,5,2,"prepress"],["cyber-drill","IT-Sicherheitsübung","Cybersecurity drill",280,4,2,"capacity"],["sick-shift","Krankheitswelle Frühschicht","Early shift sickness",350,6,4,"capacity"],["complaint","Kundenreklamation","Customer complaint",420,8,3,"sales"],["audit-trace","Chargennachweis fehlt","Missing batch traceability",310,6,3,"quality"],["tender-change","Ausschreibung neu kalkulieren","Tender repricing",240,5,2,"sales"]];
const originalEventCount=ADDON_EVENTS.length;
const eventCategory=Object.fromEntries(NEW_OPERATION_EVENTS.map(e=>[e[0],e[6]]));
ADDON_EVENTS.push(...NEW_OPERATION_EVENTS.map(e=>e.slice(0,6)));
const CARD_LIMITS=[0,2000,10000,30000];
const ADDON_TROPHIES=[
 ['card-first','Erste Firmenkarte','First company card','cardTier',1],['card-gold','Goldkarte','Gold card','cardTier',2],['card-black','Die schwarze Firmenkarte','Black company card','cardTier',3],
 ['card-paid','Pünktlich bezahlt','Paid on time','paid',1],['cashflow','Cashflow-Magier','Cash flow wizard','paid',12],
 ['coffee-diplomacy','Kaffeediplomatie','Coffee diplomacy','meetings',1],['team-player','Kollegialer Chef','Team player','meetings',10],['mentor-master','Meistermacher','Master maker','mentors',20],['safe-shifts','Starkes Team','Strong team','mentors',50],
 ['paperless','Papierloses Werk','Paperless factory','digital',1],['erp-survivor','ERP-Go-live-Survivor','ERP go-live survivor','digital',2],['zero-touch','Zero-Touch-Workflow','Zero-touch workflow','digital',3],['digital-pope','Digitalisierungspapst','Digitalisation expert','digital',6],
 ['supply-first','Lieferantenfreund','Supplier ally','contracts',1],['supply-master','Einkaufskönig','Sourcing champion','contracts',10],['market-hero','Marktstratege','Market strategist','campaigns',10],
 ['network-first','Hub-Gründer','Hub founder','network',1],['network-master','Konzernlenker','Group leader','network',2],
 ['prestige-1','Industrieaufstieg I','Industrial prestige I','prestige',1],['prestige-2','Industrieaufstieg II','Industrial prestige II','prestige',2],['prestige-3','Industrie-Legende','Industrial legend','prestige',3],
 ['humor-first','Bürochaos überlebt','Office chaos survivor','resolved',1],['humor-ten','Nerven aus Stahl','Nerves of steel','resolved',10],['humor-fifty','Chaosmeister','Chaos master','resolved',50],['bonitaet','Bonitätskönig','Credit champion','score',100]
];
for(const [id,de,en,key,target] of ADDON_TROPHIES)trophyDefs.push(['industry-'+id,de,en,de+' · '+target,en+' · '+target,x=>(x.expansion?.[key]??0)>=target]);
function expansionDefaults(){return {v:1,cardTier:0,cardBalance:0,cardDue:0,cardOn:false,score:50,paid:0,late:0,meetings:0,mentors:0,teamDay:0,mentorDay:0,digital:0,projectDue:0,projectCost:0,invested:0,contracts:0,contractUntil:0,campaigns:0,campaignUntil:0,network:0,prestige:0,event:-1,eventDue:0,resolved:0,ignored:0,lastEvent:0,lastQualifiedPayment:0,statementVolume:0,projectDelay:0,projectFailures:0,projectMitigations:0,projectReserve:0,incidentUntil:0,incidentKind:-1,trainingUntil:0}}
function normalizeExpansion(raw,day){const d=expansionDefaults();if(raw===undefined)return d;if(!raw||raw.v!==1)throw Error('Invalid expansion version');
 for(const [key,max] of Object.entries({cardTier:3,cardDue:10000010,score:100,paid:10000000,late:10000000,meetings:10000000,mentors:10000000,teamDay:day,mentorDay:day,digital:6,projectDue:10000010,projectCost:1000000000,invested:1000000000,contracts:10000000,contractUntil:10000020,campaigns:10000000,campaignUntil:10000020,network:2,prestige:3,eventDue:10000010,resolved:10000000,ignored:10000000,lastEvent:day,lastQualifiedPayment:day,statementVolume:1000000000,projectDelay:1,projectFailures:10000000,projectMitigations:10000000,projectReserve:1,incidentUntil:10000010,trainingUntil:10000010})){if(raw[key]===undefined&&['lastQualifiedPayment','statementVolume','projectDelay','projectFailures','projectMitigations','projectReserve','incidentUntil','trainingUntil'].includes(key))continue;if(!validInt(raw[key],0,max))throw Error('Invalid expansion '+key);d[key]=raw[key]}
 if(typeof raw.cardOn!=='boolean'||!Number.isFinite(raw.cardBalance)||raw.cardBalance<0||raw.cardBalance>50000||!validInt(raw.event,-1,ADDON_EVENTS.length-1)||(!raw.cardTier&&(raw.cardBalance||raw.cardOn))||(!raw.cardBalance&&raw.cardDue)|| (raw.cardBalance>0&&!raw.cardDue)||(!raw.projectDue&&raw.projectCost)||(raw.projectDue&&(!raw.projectCost||raw.digital>=6))||((raw.event<0)!==(!raw.eventDue)))throw Error('Invalid expansion state');
 d.cardOn=raw.cardOn;d.cardBalance=raw.cardBalance;d.event=raw.event;if(raw.incidentKind!==undefined){if(!validInt(raw.incidentKind,-1,ADDON_EVENTS.length-1))throw Error('Invalid incident kind');d.incidentKind=raw.incidentKind;}return d
}
function exp(){return s.expansion}
function cardLimit(){return Math.round(CARD_LIMITS[exp().cardTier]*(1+bonus('card-control',.1)))}
function cardAvailable(){const e=exp();return e.cardOn&&(!e.cardDue||s.day<=e.cardDue)?Math.max(0,moneyRound(cardLimit()-e.cardBalance)):0}
function cardFunding(amount){const e=exp(),n=moneyRound(Math.min(amount,cardAvailable()));if(n<=0)return 0;e.cardBalance=moneyRound(e.cardBalance+n);e.statementVolume=Math.min(1000000000,e.statementVolume+Math.ceil(n));if(!e.cardDue)e.cardDue=s.day+30;return n}
function cardRate(){return .001*(1+difficulty().pressure*.25)*(1-bonus('treasury',.2))*advancedFactor('cardInterest')}
function teamCost(){return 120}
function mentorCost(){return 180}
function projectCost(){return exp().digital>=DIGITAL_PROJECTS.length?0:Math.round(DIGITAL_PROJECTS[exp().digital][3]*(1-bonus('erp-integrator',.05))*advancedFactor('project'))}
function contractCost(){return Math.round(500*(1-bonus('cfo-master',.1)))}
function eventCost(){return exp().event<0?0:Math.round(ADDON_EVENTS[exp().event][3]*(1+difficulty().pressure*.25)*(1-bonus('expense-policy',.05)-bonus('turnaround',.1)))}
function networkCost(){return 2500*(exp().network+1)}
function prestigeReady(){const e=exp(),n=e.prestige+1;return n<=3&&(g?.sites.length??0)>=Math.min(3,n+1)&&s.done>=25*n&&e.digital>=2*n&&e.network>=Math.min(2,n)&&s.cash>=5000*n}
function expansionActions(){const e=exp(),cash=n=>s.cash>=n,staff=g?.sites.flatMap(site=>site.people)||[],fired=s.mgmt.fired;
 const list=[
 ['card-upgrade',tr('Firmenkarte beantragen / erweitern','Apply / upgrade company card'),e.cardTier<3&&(e.cardTier===0||e.paid>=e.cardTier*2&&e.score>=60+e.cardTier*10)],
 ['card-toggle',e.cardOn?tr('Karte sperren','Freeze card'):tr('Materialkäufe über Karte','Fund material purchases by card'),e.cardTier>0&&(e.cardOn||!e.cardDue||s.day<=e.cardDue)],
 ['card-pay',tr('Karte vollständig tilgen','Pay full card balance')+' · '+money(e.cardBalance),e.cardBalance>0&&cash(e.cardBalance)],
 ['card-part',tr('Teilzahlung','Partial payment')+' · '+money(Math.min(500,e.cardBalance)),e.cardBalance>500&&cash(500)],
 ['team',tr('Teamgespräch','Team meeting')+' · '+money(teamCost()),staff.length>0&&e.teamDay!==s.day&&cash(teamCost())],
 ['mentor',tr('Praxis-Mentoring','Practical mentoring')+' · '+money(mentorCost()),(g?.sites.some(site=>site.people.length>=2)??false)&&e.mentorDay!==s.day&&cash(mentorCost())],
 ['project',e.digital<6?tr('Projekt starten: ','Start project: ')+tr(DIGITAL_PROJECTS[e.digital][1],DIGITAL_PROJECTS[e.digital][2])+' · '+money(projectCost()):tr('Alle Projekte abgeschlossen','All projects complete'),e.digital<6&&!e.projectDue&&cash(projectCost())],
 ['project-mitigate',tr('Rollout absichern','Mitigate rollout')+' · '+money(350),e.projectDue>0&&!e.projectReserve&&cash(350)],
 ['contract',tr('30-Tage-Liefervertrag','30-day supplier contract')+' · '+money(contractCost()),e.contractUntil<s.day&&cash(contractCost())],
 ['campaign',tr('Wettbewerbsoffensive (7 Tage)','Competitive campaign (7 days)')+' · '+money(350),e.campaignUntil<s.day&&cash(350)],
 ['network',tr('Netzwerk ausbauen','Expand network')+' · '+money(networkCost()),e.network<2&&(g?.sites.length??0)>=e.network+2&&cash(networkCost())],
 ['prestige',tr('Prestigeprüfung','Prestige review')+' · '+money(5000*(e.prestige+1)),prestigeReady()],
 ['event-resolve',tr('Ereignis lösen','Resolve event')+' · '+money(eventCost()),e.event>=0&&cash(eventCost())],
 ['event-ignore',tr('Konsequenzen akzeptieren','Accept consequences'),e.event>=0]
 ];return list.map(([key,label,enabled])=>({key,label,enabled:!fired&&!!enabled}))
}
function eventFinish(resolved){const e=exp();if(e.event<0)return;const data=ADDON_EVENTS[e.event];if(resolved){book(g,'overhead',-eventCost());e.resolved++;s.mgmt.morale=bound(s.mgmt.morale+2);earnXP('management',25);note('Ereignis gelöst: '+data[1],'Event resolved: '+data[2])}else{e.ignored++;e.incidentKind=e.event;e.incidentUntil=s.day+3;s.mgmt.morale=bound(s.mgmt.morale-data[4]);s.mgmt.fatigue=bound(s.mgmt.fatigue+data[5]);book(g,'penalty',-Math.round(data[3]*1.5));note('Ereignisfolgen: '+data[1],'Event consequences: '+data[2])}e.event=-1;e.eventDue=0}
function expansionAction(key){const e=exp();if(!expansionActions().some(a=>a.key===key&&a.enabled))return false;
 if(key==='card-upgrade'){e.cardTier++;note('Firmenkarte Stufe '+e.cardTier,'Company card tier '+e.cardTier)}
 else if(key==='card-toggle')e.cardOn=!e.cardOn;
 else if(key==='card-pay'||key==='card-part'){const n=key==='card-pay'?e.cardBalance:500;book(g,'cardRepay',-n);e.cardBalance=moneyRound(e.cardBalance-n);if(!e.cardBalance){if(s.day<=e.cardDue&&e.statementVolume>=200&&(!e.lastQualifiedPayment||s.day-e.lastQualifiedPayment>=7)){e.paid++;e.lastQualifiedPayment=s.day;e.score=bound(e.score+8+Math.round(bonus('credit-rating',3)))}e.cardDue=0;e.statementVolume=0;}}
 else if(key==='team'){book(g,'overhead',-teamCost());e.teamDay=s.day;e.meetings++;s.mgmt.morale=bound(s.mgmt.morale+8+Math.round(bonus('colleague',4)));s.mgmt.trust=bound(s.mgmt.trust+4+Math.round(bonus('mediation',4)));for(const site of g.sites)for(const person of site.people)remember(g,person,'Teamgespräch / Team meeting');}
 else if(key==='mentor'){book(g,'overhead',-mentorCost());e.mentorDay=s.day;e.trainingUntil=s.day+1;e.mentors++;for(const site of g.sites)if(site.people.length>=2){const team=site.people.slice().sort((a,b)=>learnedSkill(a,a.role)-learnedSkill(b,b.role)||a.id-b.id);const trainee=team[0];practice(g,trainee,trainee.role,8+Math.round(bonus('mentor-pro',4)));remember(g,trainee,'Mentoring / Mentorship');}s.mgmt.fatigue=bound(s.mgmt.fatigue-3);}
 else if(key==='project'){const cost=projectCost();book(g,'capex',-cost);e.projectCost=cost;e.projectDelay=0;e.projectReserve=0;e.invested+=cost;e.projectDue=s.day+Math.max(2,Math.ceil(DIGITAL_PROJECTS[e.digital][4]*(1-bonus('digital-ticket',.04))*advancedFactor('projectTime')));note('Digitalprojekt gestartet: '+DIGITAL_PROJECTS[e.digital][1],'Digital project started: '+DIGITAL_PROJECTS[e.digital][2]);}
 else if(key==='project-mitigate'){book(g,'overhead',-350);e.projectReserve=1;e.projectMitigations++;s.mgmt.trust=bound(s.mgmt.trust+3);}
 else if(key==='contract'){book(g,'overhead',-contractCost());e.contracts++;e.contractUntil=s.day+29;}
 else if(key==='campaign'){book(g,'overhead',-350);e.campaigns++;e.campaignUntil=s.day+6;s.rep=bound(s.rep+3+Math.round(bonus('customer-care',3)));shopReputation(1);}
 else if(key==='network'){book(g,'capex',-networkCost());e.network++;s.mgmt.board=bound(s.mgmt.board+5+Math.round(bonus('group-leader',4)));}
 else if(key==='prestige'){book(g,'overhead',-5000*(e.prestige+1));e.prestige++;earnXP('projects',500);note('Prestige '+e.prestige,'Prestige '+e.prestige);}
 else if(key==='event-resolve'||key==='event-ignore')eventFinish(key==='event-resolve');
 return true
}
function expansionDay(){const e=exp(),before=totals(g);
 if(e.cardBalance&&s.day>e.cardDue){book(g,'cardInterest',-moneyRound(e.cardBalance*cardRate()));if(s.day===e.cardDue+1){e.late++;e.score=bound(e.score-12);e.cardOn=false;note('Firmenkarte überfällig.','Company card overdue.');}}
 if(e.projectDue&&s.day>=e.projectDue){
  if(!e.projectDelay&&!e.projectReserve&&difficulty().pressure>0&&(s.mgmt.fatigue>65||s.mgmt.trust<35)){
   e.projectDelay=1;e.projectFailures++;e.projectDue=s.day+2;book(g,'overhead',-Math.round(e.projectCost*.12));note('Rollout verzögert: Nacharbeit und Schulung.','Rollout delayed: rework and training.');
  }else{e.digital++;e.projectDue=0;e.projectCost=0;e.projectDelay=0;e.projectReserve=0;earnXP('projects',100);note('Digitalprojekt abgeschlossen: '+DIGITAL_PROJECTS[e.digital-1][1],'Digital project completed: '+DIGITAL_PROJECTS[e.digital-1][2]);}
 }
 if(e.event>=0&&s.day>=e.eventDue)eventFinish(false);
 if(e.event<0&&s.day>=5&&s.day%(5-difficulty().pressure)===0&&e.lastEvent!==s.day){const cycle=Math.floor(s.day/(5-difficulty().pressure))+(g.worldSeed??0);e.event=s.day>=20&&cycle%2===0?originalEventCount+Math.floor(cycle/2)%NEW_OPERATION_EVENTS.length:cycle%originalEventCount;e.eventDue=s.day+2;e.lastEvent=s.day;note('Betriebsalltag: '+ADDON_EVENTS[e.event][1],'Factory life: '+ADDON_EVENTS[e.event][2]);}
 const after=totals(g);const cost=Math.max(0,after.spent-before.spent);s.costs+=cost;s.dayCosts+=cost;s.cash=g.cash;
}
function incidentFactor(kind){const e=exp();if(e.incidentUntil<s.day||e.incidentKind<0)return 1;const id=ADDON_EVENTS[e.incidentKind][0];return (eventCategory[id]===kind||({capacity:['coffee','replyall','meeting','consultant'],prepress:['excel','final-pdf','font','erp-monday'],quality:['wrong-label','barcode','audit-friday'],supplies:['supplier','duplicate'],sales:['urgent','chair']})[kind]?.includes(id))?(kind==='capacity'?.92:kind==='prepress'?1.18:kind==='quality'?1.12:kind==='supplies'?1.15:.94):1}
function digitalStage(key){const e=exp();let gain=0;if(e.digital>=1&&['preflight','approval','dispatch'].includes(key))gain+=.04;if(e.digital>=2&&['preflight','correct','approval'].includes(key))gain+=.03;if(e.digital>=3&&['proof','ctp','makeready','dispatch'].includes(key))gain+=.07+bonus('xjdf-expert',.04);if(e.digital>=6&&['preflight','proof','correct','ctp','makeready'].includes(key))gain+=.03;return gain}
function expansionCapacity(){const e=exp();return (e.projectDue?(e.projectReserve?.97:.94):1)*(e.trainingUntil>=s.day?.98:1)*incidentFactor('capacity')*Math.min(1.30,1+(e.digital>=4?.05+bonus('digital-master',.05):0)+(s.staff?bonus('culture-master',.04):0)+e.prestige*(.015+bonus('legacy-master',.03)))}
function networkTravel(){return 1-Math.min(.25,exp().network*.07+bonus('hub-planner',.03))}
function expansionCost(type){const e=exp(),network=e.network>0&&(g?.sites.length??0)>=2;return type==='supplies'?incidentFactor('supplies')*Math.max(.7,1-(e.contractUntil>=s.day?.07+bonus('buyer-network',.04):0)-(network?.02*e.network+bonus('central-buy',.04):0)):type==='freight'&&network?1-.03*e.network-bonus('hub-planner',.03):1}
function expansionBrief(){const e=exp();return {cardTier:e.cardTier,cardLimit:cardLimit(),cardBalance:e.cardBalance,cardDue:e.cardDue,cardOn:e.cardOn,score:e.score,paid:e.paid,late:e.late,cardRate:cardRate(),digital:e.digital,projectDue:e.projectDue,projectCost:e.projectCost,invested:e.invested,projectFailures:e.projectFailures,projectReserve:e.projectReserve,capacityFactor:expansionCapacity(),preflightFactor:studioBonus('preflight'),makeReadyFactor:studioBonus('makeready'),materialFactor:expansionCost('supplies'),freightFactor:expansionCost('freight'),travelFactor:networkTravel(),incidentKind:e.incidentUntil>=s.day?e.incidentKind:-1,contractUntil:e.contractUntil,campaignUntil:e.campaignUntil,network:e.network,prestige:e.prestige,meetings:e.meetings,mentors:e.mentors,staff:(g?.sites||[]).flatMap(site=>site.people.map(p=>({id:p.id,name:p.name,role:p.role,skill:learnedSkill(p,p.role),site:site.id}))),event:e.event<0?null:{title:tr(ADDON_EVENTS[e.event][1],ADDON_EVENTS[e.event][2]),due:e.eventDue},resolved:e.resolved,ignored:e.ignored,actions:expansionActions(),projects:DIGITAL_PROJECTS.map((p,i)=>({name:tr(p[1],p[2]),status:i<e.digital?'done':i===e.digital&&e.projectDue?'active':'locked'}))}}
const validInt=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
function normalize(raw){
 raw=SaveCodec.unpack(raw);
 if(!raw||raw.v!==VERSION||!(Number.isFinite(raw.cash)&&Math.abs(raw.cash)<=1e12)||!validInt(raw.day,1,1e7)||!validInt(raw.rep,0,100)||!validInt(raw.staff,0,10000)||!["done","revenue","costs","serial"].every(k=>validInt(raw[k],0,1e12))||!Array.isArray(raw.machines)||raw.machines.length!==3||!raw.machines.every(m=>m&&validInt(m.level,1,4)&&validInt(m.condition,15,100))||!Array.isArray(raw.jobs)||raw.jobs.length>8||!Array.isArray(raw.offers)||raw.offers.length>3||!Array.isArray(raw.log))throw Error("Invalid save");
 validateWorkshop(raw.workshop);
 const checkJob=(j,active)=>j&&validInt(j.id,1,raw.serial)&&validInt(j.machine,0,2)&&[...clients,...extraClients].some(c=>c[0]===j.client&&c[1]===j.name&&c[2]===j.machine)&&validInt(j.qty,1,1000000)&&validInt(j.value,1,1e9)&&validInt(j.cost,0,1e9)&&validInt(j.due,1,1e8)&&(!active||validInt(j.left,0,j.qty));
 if(!raw.offers.every(j=>checkJob(j,false))||!raw.jobs.every(j=>checkJob(j,true))||new Set([...raw.offers,...raw.jobs].map(j=>j.id)).size!==raw.offers.length+raw.jobs.length)throw Error("Invalid orders");
 const skills=Array.isArray(raw.skills)?[...new Set(raw.skills)]:[];
 const xp=raw.xp===undefined?raw.done*60:raw.xp;
 const inputRanks=raw.skillRanks??{};
 if(typeof inputRanks!=='object'||Array.isArray(inputRanks)||Object.entries(inputRanks).some(([id,r])=>!skills.includes(id)||!validInt(r,1,MAX_RANK)))throw Error("Invalid skill ranks");
 const skillRanks=Object.fromEntries(skills.map(id=>[id,inputRanks[id]??1]));
 const rankState={skills,skillRanks};
 if(!validInt(xp,0,1e12)||skills.some(id=>!skillDefs.some(d=>d[0]===id))||skillDefs.some(d=>rankOf(rankState,d[0])&&!meetsPrerequisites(rankState,d,rankOf(rankState,d[0])-1))||skillDefs.reduce((n,d)=>n+rankSpend(d,rankOf(rankState,d[0])),0)>Math.floor(xp/100))throw Error("Invalid skills");
 const keystone=advancedById[raw.keystone]?.legend&&rankOf(rankState,raw.keystone)>0?raw.keystone:null;
 return {...initial(),...raw,keystone,keystoneDay:keystone&&validInt(raw.keystoneDay,0,raw.day)?raw.keystoneDay:0,unified:raw.unified===true,...normalizeSim(raw),expansion:normalizeExpansion(raw.expansion,raw.day),character:normalizeCharacter(raw.character,xp),careerGoals:normalizeCareerGoals(raw.careerGoals),disaster:normalizeDisaster(raw.disaster,raw.day),xp,xpSources:xpSources(raw.xpSources,xp),skills,skillRanks,focus:focusPaths.some(p=>p.id===raw.focus&&focusDepth(rankState,p)>0)?raw.focus:null,trophies:Array.isArray(raw.trophies)?[...new Set(raw.trophies.filter(id=>trophyDefs.some(d=>d[0]===id)))]:[],onTime:validInt(raw.onTime,0,raw.done)?raw.onTime:0,shift:raw.shift===2?2:1,lang:raw.lang==="en"?"en":"de",log:raw.log.slice(0,45).map(l=>typeof l==="string"?l.slice(0,400):{day:validInt(l?.day,1,1e7)?l.day:raw.day,de:String(l?.de||"").slice(0,400),en:String(l?.en||l?.de||"").slice(0,400)})};
}
// CEO simulation uses deterministic game-time events; no external services or paid APIs.
function managementDefaults(mode="normal",day=1,done=0,revenue=0,costs=0){return {mode,morale:75,trust:75,fatigue:10,wage:1,overtime:false,rest:0,strike:0,quality:65,safety:65,environment:60,auditNext:day+(mode==="normal"?13:6),auditType:0,auditPass:0,auditFail:0,certificate:0,board:75,equity:0,rounds:0,boardNext:day+13,baseDone:done,baseRevenue:revenue,baseCosts:costs,misses:0,fired:false,crisis:-1,crisisDue:0,resolved:0,ignored:0,last:{},events:[]}}
function normalizeManagement(raw,day,done,revenue,costs){if(raw===undefined)return managementDefaults("normal",day,done,revenue,costs);if(!raw||!["normal","hard","hardcore"].includes(raw.mode))throw Error("Invalid management mode");const d=managementDefaults(raw.mode,day,done,revenue,costs);for(const [k,max] of Object.entries({morale:100,trust:100,fatigue:100,wage:3,rest:1,strike:3,quality:100,safety:100,environment:100,auditNext:1e7,auditType:2,auditPass:1e7,auditFail:1e7,certificate:3,board:100,equity:45,rounds:3,boardNext:1e7,baseDone:done,baseRevenue:revenue,baseCosts:costs,misses:1e7,crisisDue:1e7,resolved:1e7,ignored:1e7})){if(!validInt(raw[k],0,max))throw Error("Invalid management "+k);d[k]=raw[k]}if(!validInt(raw.crisis,-1,5)||!["overtime","fired"].every(k=>typeof raw[k]==="boolean")||raw.equity%15!==0||raw.equity>raw.rounds*15)throw Error("Invalid management state");d.crisis=raw.crisis;d.overtime=raw.overtime;d.fired=raw.fired;if(!raw.last||typeof raw.last!=="object"||Array.isArray(raw.last))throw Error("Invalid cooldown");for(const a of ["negotiate","wageup","wagedown","overtime","restday","layoff","qualitywork","safetywork","environmentwork","auditnow","investor","buyback","report"]){if(raw.last[a]!==undefined){if(!validInt(raw.last[a],1,day))throw Error("Invalid cooldown");d.last[a]=raw.last[a]}}if(!Array.isArray(raw.events)||raw.events.length>16||!raw.events.every(x=>x&&validInt(x.day,1,day)&&typeof x.de==="string"&&typeof x.en==="string"&&x.de.length<=240&&x.en.length<=240))throw Error("Invalid management history");d.events=raw.events.map(x=>({day:x.day,de:x.de,en:x.en}));return d}
function difficulty(){return s.mgmt.mode==="hardcore"?{cost:1.28,cap:.82,interest:1.8,audit:82,period:7,target:5,profit:6000,pressure:2}:s.mgmt.mode==="hard"?{cost:1.12,cap:.9,interest:1.3,audit:74,period:10,target:4,profit:3000,pressure:1}:{cost:1,cap:1,interest:1,audit:65,period:14,target:3,profit:0,pressure:0}}
function bound(n){return Math.max(0,Math.min(100,Math.round(n)))}
function mgNote(de,en){s.mgmt.events.unshift({day:s.day,de,en});s.mgmt.events=s.mgmt.events.slice(0,16);note(de,en)}
function safetyFactor(){return Math.max(.75,Math.min(1.1,1+(s.mgmt.safety-65)*.003))}
function environmentFactor(){return Math.max(.85,Math.min(1.15,1+(60-s.mgmt.environment)*.002))}
function inspectionFactor(){const cert=g?.sites?.length?Math.max(0,...g.sites.map(site=>livingSite(g,site)?.cert??0)):0;return Math.max(.65,Math.min(1.35,(1-.025*cert)*incidentFactor('quality')*(exp().digital>=2?1-.025-bonus('data-quality',.04):1)*(1+(65-s.mgmt.quality)*.004+Math.max(0,s.mgmt.fatigue-25)*.0015)*(1-bonus('inline-register',.06)-(bonus('precision',.08))-reward('quality')-advancedBonus('quality'))*characterFactors().quality*(1-goalBonus('quality'))))}
function brandFactor(){return Math.max(.82,Math.min(1.2,1+(s.rep-50)*.002+s.mgmt.certificate*.01))}
function marketFactor(){return incidentFactor('sales')*(exp().campaignUntil>=s.day?1.03+bonus('market-master',.04):1)*brandFactor()*(1+s.marketing*.04+(bonus('sales',.15))+(bonus('market',.1)))*characterFactors().sales*(1+goalBonus('sales'))}
function shopReputation(delta){for(const site of g?.sites||[])if(site.shop)site.shop.reputation=Math.max(65,Math.min(120,(site.shop.reputation??100)+delta))}
function managementCapacity(){const m=s.mgmt;if(m.fired)return .01;return difficulty().cap*(m.strike?.2:1)*(m.rest?.5:1)*(m.overtime?1.18:1)*(1-Math.max(0,m.fatigue-25)*.004)*(1-Math.max(0,50-m.morale)*.004)*(m.crisis===1?.75:m.crisis===4?.8:1)*safetyFactor()*characterFactors().capacity*(1+goalBonus('capacity'))}
function managementOverhead(){const m=s.mgmt;return difficulty().cost*(1+(m.wage-1)*.07)*(m.overtime?1.12:1)*(m.crisis===2?1.2:1)*environmentFactor()}
function auditScore(type){const m=s.mgmt;return bound([m.quality,m.safety,m.environment][type]+Math.round(advancedBonus('audit'))+Math.round(bonus("peer-review",6))+(s.focus==="management"?8:0)+(Math.round(bonus("qa",12)))+(type===1?Math.round(bonus("safety",8)):0)-Math.floor(m.fatigue/12)+characterFactors().audit+goalBonus('audit'))}
function auditLabel(type){return [["Qualitätsaudit","Quality audit"],["Arbeitssicherheitsaudit","Safety audit"],["Umweltaudit","Environmental audit"]][type]}
function managementCharge(n){s.cash-=n;s.costs+=n;s.dayCosts+=n}
function runAudit(){const m=s.mgmt,kind=m.auditType,score=auditScore(kind),pass=score>=difficulty().audit;m.auditType=(kind+1)%3;m.auditNext=s.day+difficulty().period;
 if(pass){m.auditPass++;m.certificate=Math.min(3,m.certificate+1);m.board=bound(m.board+6);s.rep=bound(s.rep+3);shopReputation(1);earnXP('management',50);mgNote(auditLabel(kind)[0]+" bestanden ("+score+")",auditLabel(kind)[1]+" passed ("+score+")")}
 else{m.auditFail++;m.certificate=Math.max(0,m.certificate-1);m.board=bound(m.board-12);s.rep=bound(s.rep-6);shopReputation(-4);managementCharge(1500*(1+difficulty().pressure));mgNote(auditLabel(kind)[0]+" nicht bestanden ("+score+")",auditLabel(kind)[1]+" failed ("+score+")")}return pass}
function crisisCatalog(){return [
["Kundenreklamation","Customer complaint",2200,4500,5],["Maschinenstörung","Machine disruption",1800,3900,3],["Energieversorger erhöht Preise","Energy supplier price increase",1300,3000,2],["Sicherheitsvorfall","Safety incident",2400,5000,6],["Lieferantenengpass","Supplier shortage",1600,3400,4],["Datenschutzvorfall","Data protection incident",2000,4200,5]]}
function crisisCost(){const m=s.mgmt;return m.crisis<0?0:Math.round(crisisCatalog()[m.crisis][2]*(1+difficulty().pressure*.25)*(1-bonus("crisis",0.25))*advancedFactor('crisis')*characterFactors().crisis)}
function settleCrisis(active){const m=s.mgmt;if(m.crisis<0)return false;const c=crisisCatalog()[m.crisis];if(active){if(!spend(crisisCost()))return false;m.resolved++;m.board=bound(m.board+3);if(m.crisis===3)m.safety=bound(m.safety+8);if(m.crisis===0){m.quality=bound(m.quality+8);shopReputation(2)}mgNote("Krise gelöst: "+c[0],"Crisis resolved: "+c[1])}else{m.ignored++;managementCharge(c[3]*(1+difficulty().pressure));s.rep=bound(s.rep-c[4]);m.board=bound(m.board-8);mgNote("Krisenfolgen: "+c[0],"Crisis consequences: "+c[1])}m.crisis=-1;m.crisisDue=0;return true}
function managementDay(produced){const m=s.mgmt,d=difficulty(),workshops=s.workshop?.sites||[],busy=produced||s.dayRevenue>0||workshops.some(site=>site.shop?.jobs?.some(job=>!['paid','cancelled'].includes(job.phase)));
 const characterRest=Boolean(m.rest);if(m.rest)m.rest=0;if(m.strike)m.strike--;
 const shiftCount=new Set(workshops.flatMap(site=>site.people.map(person=>person.shift||'legacy'))).size;
 const shiftLoad=Math.min(7,2+Math.max(0,shiftCount-1)*2);
 const load=(busy?shiftLoad-Math.round(bonus("shift-relief",2)): -4)+(m.crisis===3?4:0)+(m.overtime?6:0)+d.pressure-(Math.round(bonus("union",2)))-(Math.round(bonus("safety",2)));
 m.fatigue=bound(m.fatigue+load-Math.round(bonus('wellbeing',2)+advancedBonus('fatigue')));m.morale=bound(m.morale+(m.wage-1)*2-(m.fatigue>55?3:0)-(m.overtime?2:0)+(busy?0:1));m.trust=bound(m.trust+(m.wage>=2?1:0)-(m.fatigue>65?3:0)-(m.overtime?1:0)+(Math.round(bonus("union",1))));
 characterDay(busy,characterRest);
 if(s.day>=7&&m.trust<=25&&m.strike===0){m.strike=2+d.pressure%2;m.trust=bound(m.trust+10);mgNote("Betriebsrat ruft zum Streik auf – Kapazität -80 %.","Council calls a strike – capacity -80%.")}
 if(s.day>=7&&s.day%7===0){m.quality=bound(m.quality-(m.fatigue>50?4:1));m.safety=bound(m.safety-(m.fatigue>60?5:1));m.environment=bound(m.environment+(s.efficiency>=3?1:-1))}
 if(s.day>=m.auditNext)runAudit();
 if(m.crisis>=0&&s.day>=m.crisisDue)settleCrisis(false);
 if(s.day>=8&&m.crisis<0&&s.day%(d.pressure===2?5:d.pressure===1?7:9)===0){m.crisis=(Math.floor(s.day/(d.pressure===2?5:d.pressure===1?7:9))+d.pressure)%6;m.crisisDue=s.day+(d.pressure===2?2:3);const c=crisisCatalog()[m.crisis];mgNote("Krise: "+c[0],"Crisis: "+c[1]);if(d.pressure===2)speed=0}
 if(s.day>=m.boardNext){const delivered=s.done-m.baseDone,profit=(s.revenue-m.baseRevenue)-(s.costs-m.baseCosts),ok=delivered>=d.target&&profit>=d.profit&&m.auditFail<=m.auditPass+1;let dividend=0;if(m.equity&&profit>0){dividend=Math.round(profit*m.equity/100);managementCharge(dividend)}
  m.board=bound(m.board+(ok?12:-15)+(Math.round(bonus("governance",4))));m.misses=ok?0:m.misses+1;if(ok)earnXP('management',100);mgNote("CEO-Bewertung: "+(ok?"Ziel erreicht":"Ziel verfehlt")+" · "+delivered+"/"+d.target+" · Ergebnis "+profit+" € · Dividende "+dividend+" €","CEO review: "+(ok?"target met":"target missed")+" · "+delivered+"/"+d.target+" · profit €"+profit+" · dividend €"+dividend);
  m.baseDone=s.done;m.baseRevenue=s.revenue;m.baseCosts=s.costs;m.boardNext=s.day+14;
  if(m.mode==="hardcore"&&(m.misses>=3||m.board<=10)){m.fired=true;speed=0;mgNote("CEO abberufen – Karriere beendet.","CEO dismissed – career ended.")}
 }
}
function ceoPrice(a){const m=s.mgmt;return ({negotiate:600,restday:400,qualitywork:1200,safetywork:1200,environmentwork:1500,auditnow:800,buyback:Math.round(45000*(1-bonus("capital",0.09999999999999998))),report:500,layoff:1800,resolvecrisis:crisisCost()})[a]??0}
function ceoAllowed(a){const m=s.mgmt;if(m.fired)return false;const repeat=["wageup","wagedown","overtime","negotiate","restday","layoff","qualitywork","safetywork","environmentwork","auditnow","investor","buyback","report"];if(repeat.includes(a)&&m.last[a]===s.day)return false;if(ceoPrice(a)>s.cash&&a!=="investor"&&a!=="acceptcrisis")return false;
 if(a==="wageup")return m.wage<3&&m.last.wagedown!==s.day;if(a==="wagedown")return m.wage>0&&m.last.wageup!==s.day;if(a==="restday")return !m.rest;if(a==="layoff")return s.staff>0;if(a==="qualitywork")return m.quality<100;if(a==="safetywork")return m.safety<100;if(a==="environmentwork")return m.environment<100;if(a==="auditnow")return s.day>=m.auditNext-3;if(a==="investor")return m.rounds<3&&m.board>=40&&s.rep>=15;if(a==="buyback")return m.equity>0;if(a==="resolvecrisis"||a==="acceptcrisis")return m.crisis>=0;return true}
function ceoAction(a){const m=s.mgmt;if(!["negotiate","wageup","wagedown","overtime","restday","layoff","qualitywork","safetywork","environmentwork","auditnow","investor","buyback","report","resolvecrisis","acceptcrisis"].includes(a)||!ceoAllowed(a))return false;
 if(a==="resolvecrisis"||a==="acceptcrisis"){if(!settleCrisis(a==="resolvecrisis"))return false;return true}
 const price=ceoPrice(a);if(price&&!spend(price))return false;m.last[a]=s.day;
 if(a==="negotiate"){m.trust=bound(m.trust+20);m.morale=bound(m.morale+8);if(m.trust>=55)m.strike=0;mgNote("Betriebsvereinbarung erzielt.","Works council agreement reached.")}
 if(a==="wageup"){m.wage++;m.morale=bound(m.morale+12);m.trust=bound(m.trust+10)}
 if(a==="wagedown"){m.wage--;m.morale=bound(m.morale-16);m.trust=bound(m.trust-20)}
 if(a==="overtime"){m.overtime=!m.overtime;if(m.overtime)m.trust=bound(m.trust-8)}
 if(a==="restday"){m.rest=1;m.fatigue=bound(m.fatigue-30);m.morale=bound(m.morale+12);m.trust=bound(m.trust+8)}
 if(a==="layoff"){const branch=g.sites.find(site=>site.people.length);if(!branch)return false;branch.people.pop();s.staff--;m.morale=bound(m.morale-15);m.trust=bound(m.trust-22);mgNote("Personalabbau: Abfindung gezahlt.","Layoff: severance paid.")}
 if(a==="qualitywork")m.quality=bound(m.quality+15);if(a==="safetywork")m.safety=bound(m.safety+15);if(a==="environmentwork")m.environment=bound(m.environment+15);
 if(a==="auditnow")runAudit();
 if(a==="investor"){m.equity+=15;m.rounds++;s.cash+=35000;m.board=bound(m.board+5);mgNote("Investor: 35.000 € gegen 15 % Beteiligung.","Investor: €35,000 for 15% equity.")}
 if(a==="buyback"){m.equity-=15;mgNote("15 % Beteiligung zurückgekauft.","Bought back 15% equity.")}
 if(a==="report"){m.board=bound(m.board+8);mgNote("Strategiebericht an Aufsichtsrat.","Strategy report to the board.")}
 return true}
function normalizeSim(raw){const d=simDefaults();d.mgmt=normalizeManagement(raw.mgmt,raw.day,raw.done,raw.revenue,raw.costs);for(const [k,max] of Object.entries({hour:23,debt:1e12,training:5,marketing:5,efficiency:5,dayRevenue:1e12,dayCosts:1e12})){if(raw[k]!==undefined&&!(k==="debt"?Number.isFinite(raw[k])&&raw[k]>=0&&raw[k]<=max:validInt(raw[k],0,max)))throw Error("Invalid simulation save");d[k]=raw[k]??0}if(raw.event!==undefined&&!validInt(raw.event,-1,eventDefs.length-1))throw Error("Invalid event");d.event=raw.event??-1;if(raw.used!==undefined&&(!Array.isArray(raw.used)||raw.used.length!==3||!raw.used.every(x=>typeof x==="boolean")))throw Error("Invalid machine usage");d.used=raw.used??d.used;if(raw.history!==undefined){if(!Array.isArray(raw.history)||raw.history.length>14||!raw.history.every(x=>x&&validInt(x.day,1,1e7)&&validInt(x.revenue,0,1e12)&&validInt(x.costs,0,1e12)))throw Error("Invalid ledger");d.history=raw.history.map(x=>({day:x.day,revenue:x.revenue,costs:x.costs}))}return d}
const profileKey=id=>id==="guest"?LEGACY_KEY:LEGACY_KEY+"-user-"+encodeURIComponent(id);
const validName=name=>typeof name==="string"&&/^[\p{L}\p{N} _.-]{2,24}$/u.test(name)&&name===name.trim()&&!["guest","gast"].includes(name.toLowerCase());
function readProfiles(){try{const raw=JSON.parse(localStorage.getItem(PROFILES_KEY));return Array.isArray(raw)?raw.filter(p=>p&&validName(p.name)&&typeof p.id==="string"&&p.id===p.name.toLocaleLowerCase("en-US")).slice(0,50):[]}catch(e){return []}}
let storageOk=true,storageBlocked=false,lastStored=null,storageProblem="";
profiles=readProfiles();
try{const id=localStorage.getItem(ACTIVE_KEY);if(profiles.some(p=>p.id===id))profile=id;KEY=profileKey(profile);lastStored=localStorage.getItem(KEY);if(lastStored!==null)s=normalize(JSON.parse(lastStored))}catch(e){storageBlocked=true;storageOk=false;storageProblem="invalid";}
function profileName(){return profile==="guest"?tr("Gast","Guest"):(profiles.find(p=>p.id===profile)?.name||profile)}
function profileMessage(de,en){$("profilestatus").textContent=tr(de,en)}
function selectProfile(id){if(cloudBusy)return false;speed=0;if(id!=="guest"&&!profiles.some(p=>p.id===id))return false;if(id===profile)return true;let next,raw;try{if(g&&!checkpoint())throw Error("save failed");if(!g&&!storageBlocked&&!save())throw Error("save failed");raw=localStorage.getItem(profileKey(id));next=raw===null?initial():normalize(JSON.parse(raw));if(raw===null)next.lang=lang;localStorage.setItem(ACTIVE_KEY,id)}catch(e){profileMessage("Profilwechsel abgebrochen. Bestehende Spielstände bleiben erhalten.","Profile switch cancelled. Existing saves were preserved.");return false}stopCloudAuto();profile=id;KEY=profileKey(id);lastStored=raw;storageBlocked=false;storageOk=true;storageProblem="";s=next;lang=s.lang;selected=0;restore();profileMessage("Profil geladen: "+profileName(),"Profile loaded: "+profileName());return true}
function createProfile(name){if(cloudBusy)return false;name=String(name).trim().normalize("NFC");if(!validName(name)){profileMessage("2–24 Zeichen: Buchstaben, Zahlen, Leerzeichen, . _ -","2–24 characters: letters, numbers, spaces, . _ -");return false}const id=name.toLocaleLowerCase("en-US");if(profiles.some(p=>p.id===id)||profiles.length>=50){profileMessage("Name bereits vorhanden oder Profillimit erreicht.","Name already exists or profile limit reached.");return false}const next=[...profiles,{id,name}];try{localStorage.setItem(PROFILES_KEY,JSON.stringify(next));profiles=next}catch(e){profileMessage("Profil konnte nicht gespeichert werden.","Profile could not be saved.");return false}return selectProfile(id)}
function renderProfiles(){const el=$("profileselect");const options=[{id:"guest",name:tr("Gast","Guest")},...profiles].map(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.name;return o});el.replaceChildren(...options);el.value=profile;$("activeprofile").textContent=tr("Aktives Profil: ","Active profile: ")+profileName();renderSessionStatus();const chip=$("profile-context");if(chip){chip.textContent=profileName();chip.setAttribute?.("aria-label",tr("Spielerprofil wechseln","Switch player profile"))}}

lang=s.lang;
// The previously observed primary value is the write precondition. Never overwrite an
// unrecognised value or a damaged save during automatic checkpoints.
function persist(next,backup=false){
 const packed=SaveCodec.stringify(next),current=localStorage.getItem(KEY);
 if(current!==lastStored){const e=Error("Local save changed in another tab");e.localConflict=true;throw e}
 if(current!==packed){
  if(backup&&current!==null){localStorage.setItem(KEY+":previous",current)}
  localStorage.setItem(KEY,packed);
 }
 lastStored=packed;storageBlocked=false;storageOk=true;storageProblem="";return true;
}
function storageStatus(){return storageOk?tr("Spielstand lokal gespeichert.","Game saved locally."):storageProblem==="invalid"?tr("Beschädigter Spielstand geschützt. Sicherung laden oder exportieren.","Damaged save protected. Restore a backup or export it."):storageProblem==="conflict"?tr("Speicherkonflikt: anderer Tab. Exportiere deinen Stand und lade neu.","Save conflict: another tab. Export your game and reload."):tr("Speichern fehlgeschlagen: Speicher voll oder gesperrt. Bitte exportieren.","Save failed: storage full or blocked. Please export.")}
function save(){try{if(storageBlocked)throw Error("Protected save");s.lang=lang;persist(s);scheduleCloud();return true}catch(e){storageOk=false;if(e.localConflict)storageProblem="conflict";else if(!storageBlocked)storageProblem="write";return false}finally{renderSessionStatus()}}
function replaceState(next){
 speed=0;
 if(g&&!checkpoint())throw Error("Current progress could not be saved");
 // Commit the new primary only after the old primary has been backed up.
 persist(next,true);stopCloudAuto();s=next;lang=s.lang;selected=0;restore();
}
function decodeImport(raw,slotId){
 raw=SaveCodec.unpack(raw);
 if(raw?.version===1&&Array.isArray(raw.slots)){
  const slots=raw.slots.filter(x=>x?.game?.version===2);
  const slot=slotId===undefined?(slots.length===1?slots[0]:null):slots.find(x=>x.id===slotId);
  if(!slot)throw Error("Select an original ZIP slot");
  raw=slot.game;
 }else if(raw?.game?.version===2)raw=raw.game;
 if(raw?.version===1&&Array.isArray(raw.workers)&&Number.isFinite(raw.cash))raw=migrateLegacy(raw);
 if(raw?.version!==2)return normalize(raw);
 const w=JSON.parse(JSON.stringify(raw));
 if(!Array.isArray(w.sites))throw Error("Invalid original workshop");
 w.shop??={next:1,selected:{},onboarding:true,templates:{}};
 for(const site of w.sites){site.shop??={jobs:[],stock:{},completed:0,reputation:100,workAuto:false,heat:0,autoRepair:true}}
 validateWorkshop(w);
 const t=workshopTotals(w),day=sameDay(w.t),xp=t.orderXP;
 return normalize({...initial(),workshop:w,day,dayOffset:0,cash:w.cash,debt:w.debt??0,staff:w.sites.reduce((v,site)=>v+site.people.length,0),done:t.done,onTime:t.onTime,revenue:t.earned,costs:t.spent,xp,xpSources:{orders:xp,studio:0,management:0,projects:0,legacy:0},mgmt:managementDefaults("normal",day,t.done,t.earned,t.spent),hour:Math.floor((w.t/30+8)%24),lang});
}
// CLOUD CLIENT START
class CloudClient {
 constructor(config,request=(url,options)=>fetch(url,options)){if(!config||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(config.key))throw Error("Cloud not configured");this.config=config;this.request=request;this.session=null}
 async call(path,method="GET",body,auth=false){if(auth)await this.ensure();return this.raw(path,method,body,auth?this.session.access_token:null)}
 async raw(path,method,body,token){const headers={apikey:this.config.key,Accept:"application/json"};if(body!==undefined)headers["Content-Type"]="application/json";if(token)headers.Authorization="Bearer "+token;const result=await this.request(this.config.url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store",credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",...(typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function"?{signal:AbortSignal.timeout(20000)}:{})});if(!result.ok){const err=Error("Cloud request failed");err.status=result.status;throw err}return result.status===204?null:await result.json()}
 sessionFrom(data){if(!data?.access_token||!data?.refresh_token||!data?.user?.id)throw Error("Invalid session");this.session={...data,expires_at:Math.floor(Date.now()/1000)+(Number(data.expires_in)||3600)};return this.session}
 async signup(email,password,name){const target=this.config.redirectUrl?"/auth/v1/signup?redirect_to="+encodeURIComponent(this.config.redirectUrl):"/auth/v1/signup";const data=await this.call(target,"POST",{email,password,data:{display_name:name}});return !!data?.access_token&&!!this.sessionFrom(data)}
 async login(email,password){return this.sessionFrom(await (this.config.inviteAccounts===true&&!email.includes("@")?this.account({action:"login",username:email,password}):this.call("/auth/v1/token?grant_type=password","POST",{email,password})))}
 async account(body){return this.call("/functions/v1/game-account","POST",body)}
 async ensure(){if(!this.session)throw Error("Sign in first");if(this.session.expires_at<=Date.now()/1000+60){const old=this.session;try{this.sessionFrom(await this.raw("/auth/v1/token?grant_type=refresh_token","POST",{refresh_token:old.refresh_token},null))}catch(e){this.session=null;throw e}}}
 async read(){const rows=await this.call("/rest/v1/game_saves?select=state,revision,updated_at","GET",undefined,true);if(!Array.isArray(rows)||rows.length>1)throw Error("Invalid cloud data");return rows[0]?{...rows[0],state:SaveCodec.unpack(rows[0].state)}:null}
 async write(state,revision){const rows=await this.call("/rest/v1/rpc/game_save_write","POST",{p_state:SaveCodec.cloud(state),p_expected_revision:revision},true);if(!Array.isArray(rows)||rows.length!==1){const err=Error("Conflict");err.conflict=true;throw err}return rows[0]}
 async logout(){const token=this.session?.access_token;this.session=null;if(token)try{await this.raw("/auth/v1/logout","POST",undefined,token)}catch(e){}}
}
// CLOUD CLIENT END
let cloud=null,cloudBusy=false,cloudRevision=null,cloudBound=null,cloudAuto=false,cloudTimer=null,cloudLast="",cloudMessage=null,cloudFault="",cloudSyncedAt=0;
if(CLOUD_CONFIG){try{cloud=new CloudClient(CLOUD_CONFIG)}catch(e){}}
function renderSessionStatus(){
 const set=(id,value)=>{const node=$(id);if(node&&node.textContent!==value)node.textContent=value};
 const user=cloud?.session?.user,workshop=s.workshop,linked=!!user&&cloudBound===KEY;
 const account=user?(user.user_metadata?.display_name||user.email||tr("Online-Konto","Online account")):null;
 set("session-account",user?tr("Online: ","Online: ")+account:tr("Nicht angemeldet","Not signed in"));
 set("session-profile",tr("Profil: ","Profile: ")+profileName());
 set("session-company",workshop?.name||(!s.unified?tr("Bestehende Firma","Existing company"):tr("Kein aktiver Spielstand","No active save")));
 const day=workshop?Math.max(1,sameDay(workshop.t)+(s.dayOffset||0)):s.day;
 set("session-day",workshop||!s.unified?tr("Tag ","Day ")+day+" · "+tr("Jahr ","Year ")+(Math.floor((day-1)/365)+1):tr("Noch keine Firma","No company yet"));
 let tone="local",label=tr("Nur lokal","Local only"),detail=tr("Nicht geräteübergreifend","Not synced across devices");
 if(!storageOk){tone="error";label=tr("Lokaler Speicherfehler","Local save error");detail=storageStatus()}
 else if(cloudFault){tone="error";label=cloudFault==="conflict"?tr("Cloud-Konflikt","Cloud conflict"):tr("Cloud-Fehler","Cloud error");detail=tr("Lokaler Stand bleibt erhalten","Local save preserved")}
 else if(cloudBusy){tone="pending";label=tr("Cloud-Verbindung läuft","Cloud operation in progress");detail=tr("Bitte noch nicht schließen","Do not close yet")}
 else if(user&&!linked){tone="pending";label=tr("Online · nicht verknüpft","Online · not linked");detail=cloudRevision>0?tr("Cloud-Stand verfügbar","Cloud save available"):tr("Spielstand verbinden","Connect a save")}
 else if(linked){tone=cloudAuto?"online":"pending";label=cloudAuto?(cloudTimer!==null?tr("Cloud · ausstehend","Cloud · pending"):tr("Cloud-Sync aktiv","Cloud sync active")):tr("Cloud · manuell","Cloud · manual");detail=cloudSyncedAt?tr("Letzter Abgleich: ","Last sync: ")+new Date(cloudSyncedAt).toLocaleTimeString(lang==="en"?"en-GB":"de-DE",{hour:"2-digit",minute:"2-digit"}):tr("Cloud-Version ","Cloud revision ")+cloudRevision}
 set("session-sync-state",label);set("session-sync-detail",detail);
 const button=$("navsaves");button?.setAttribute?.("data-sync-state",tone);button?.setAttribute?.("aria-label",tr("Konto, Profil und Spielstand: ","Account, profile and save: ")+(account||tr("Nicht angemeldet","Not signed in"))+", "+profileName()+", "+label);
}
function cloudStatus(de,en){cloudMessage=[de,en];$("cloudstatus").textContent=tr(de,en);renderSessionStatus()}
let inviteMode="",accountView="";
function cloudUI(){const labels={cloudtitle:inviteMode==="register"?tr("Neues Online-Konto","New online account"):inviteMode==="recover"?tr("Konto wiederherstellen","Recover account"):tr("Online-Konto & Cloud-Spielstand","Online account & cloud save"),cloudintro:cloud?(cloud.config.inviteAccounts===true?tr("Mit Benutzername und Passwort anmelden. Neue Konten benötigen einen einmaligen Einladungscode. Bestehende E-Mail-Konten funktionieren weiterhin.","Sign in with username and password. New accounts require a single-use invitation. Existing email accounts still work."):(cloud.config.registrationEnabled===true?tr("Registriere dich mit E-Mail, Passwort und Spielernamen. Lade oder speichere deinen Spielstand geräteübergreifend.","Register with email, password and player name. Load or save your game across devices."):tr("Cloud-Beta: Melde dich mit deinem persönlichen Konto an. Neue Konten werden vorerst vom Betreiber angelegt, bis der E-Mail-Versand eingerichtet ist.","Cloud beta: Sign in with your personal account. New accounts are provisioned by the administrator until email delivery is configured."))):tr("Cloud-Speicherung ist vorbereitet, aber noch nicht mit dem Server verbunden. Lokale Spielstände funktionieren weiterhin.","Cloud saving is prepared but not connected to a server. Local saves still work."),cloudnamelabel:tr("Spielername (Registrierung)","Player name (registration)"),cloudemaillabel:inviteMode?tr("Benutzername","Username"):cloud?.config.inviteAccounts===true?tr("Benutzername oder E-Mail","Username or email"):tr("E-Mail","Email"),cloudpasslabel:inviteMode?tr("Neues Passwort (mindestens 12 Zeichen)","New password (at least 12 characters)"):tr("Kontopasswort","Account password"),cloudregister:tr("Online-Konto erstellen","Create online account"),cloudrecover:tr("Passwort vergessen","Forgot password"),invitelabel:tr("Einladungscode","Invitation code"),recoverylabel:tr("Bisheriger Wiederherstellungscode","Previous recovery code"),recoverywarning:tr("Sichere diesen neuen Wiederherstellungscode außerhalb des Spiels. Er ersetzt bei Erfolg jeden bisherigen Code. Ohne ihn ist eine automatische Wiederherstellung nicht möglich.","Keep this new recovery code outside the game. It replaces any previous code on success. Automatic recovery is impossible without it."),recoveryconfirmtext:tr("Ich habe den neuen Code sicher gespeichert.","I have securely saved the new code."),invitesubmit:inviteMode==="recover"?tr("Passwort zurücksetzen","Reset password"):tr("Online-Konto anlegen","Create online account"),invitecancel:tr("Abbrechen","Cancel"),cloudlogin:tr("Anmelden","Sign in"),cloudload:tr("Cloud-Spielstand laden","Load cloud save"),cloudsave:tr("In Cloud speichern","Save to cloud"),cloudlogout:tr("Konto abmelden","Sign out of account"),cloudrefresh:tr("Cloud-Stand neu prüfen","Check cloud save again"),cloudautolabel:tr("Automatisch synchronisieren (für dieses lokale Profil)","Auto-sync (for this local profile)")};for(const [id,value] of Object.entries(labels))$(id).textContent=value;const logged=!!cloud?.session;$("cloudauthfields").hidden=!cloud||logged;$("cloudcontrols").hidden=!logged;const invited=cloud?.config.inviteAccounts===true,canRegister=cloud?.config.registrationEnabled===true||invited;const registration=inviteMode==="register",recovering=inviteMode==="recover";$("accounts").setAttribute?.("data-account-view",inviteMode||accountView);$("account-heading").textContent=registration?tr("Konto erstellen","Create account"):recovering?tr("Passwort zurücksetzen","Reset password"):accountView?tr("Online-Konto","Online account"):tr("Profil & Spielstand","Profile & save");$("cloud-start-actions").hidden=!cloud;$("cloud-start-register").hidden=!canRegister||logged;$("cloud-start-login").textContent=logged?tr("Mein Online-Konto","My online account"):tr("Anmelden & spielen","Sign in & play");$("cloud-start-register").textContent=tr("Konto erstellen","Create account");$("cloud-start-hint").textContent=tr("Spiele auf mehreren Geräten mit demselben Konto.","Play on multiple devices with the same account.");$("cloudintro").hidden=!!inviteMode;$("cloud-form-hint").hidden=!inviteMode;$("cloud-form-hint").textContent=registration?tr("1. Wähle einen Benutzernamen (3–24 Zeichen, a–z, 0–9, _ oder -; keine E-Mail). 2. Lege ein Passwort fest. 3. Füge den Einladungscode des Betreibers ein und sichere deinen Wiederherstellungscode.","1. Choose a username (3–24 characters, a–z, 0–9, _ or -; no email). 2. Set a password. 3. Enter the administrator’s invitation and keep your recovery code."):tr("Gib deinen Benutzernamen, ein neues Passwort und deinen bisherigen Wiederherstellungscode ein.","Enter your username, a new password and your previous recovery code.");$("cloudpassword").setAttribute?.("autocomplete",inviteMode?"new-password":"current-password");$("cloudemail").setAttribute?.("placeholder",inviteMode?"druckerei123":"");$("invitecode").setAttribute?.("placeholder",tr("64 Zeichen vom Betreiber","64 characters from the administrator"));$("copy-recovery").textContent=tr("Wiederherstellungscode kopieren","Copy recovery code");$("account-close").disabled=cloudBusy;$("cloud-show-password-label").textContent=tr("Passwort anzeigen","Show password");$("cloud-show-password").disabled=cloudBusy;$("cloud-continue").disabled=cloudBusy||cloudRevision===null||storageBlocked;const bound=cloudBound===KEY;$("cloud-continue").textContent=bound?tr("Weiterspielen","Continue playing"):cloudRevision>0?tr("Cloud-Spielstand laden & spielen","Load cloud save & play"):tr("Lokalen Spielstand verbinden & spielen","Connect local save & play");$("cloud-next-info").textContent=cloudRevision===null?tr("Cloud-Stand nicht verfügbar. Prüfe den Cloud-Stand erneut.","Cloud save unavailable. Check the cloud save again."):bound?tr(cloudAuto?"Automatische Synchronisierung aktiv.":"Spielstand verbunden. Beim Weiterspielen wird die automatische Synchronisierung aktiviert.",cloudAuto?"Automatic sync is active.":"Save connected. Continuing enables automatic sync."):cloudRevision>0?tr("Der Online-Spielstand wird geladen. Vorhandener lokaler Fortschritt wird nur nach deiner Bestätigung ersetzt und gesichert.","Load the online save. Existing local progress is replaced only after confirmation and backed up."):tr("Verbinde das aktuelle lokale Profil "+profileName()+" mit diesem Online-Konto. Danach wird automatisch gespeichert.","Connect the current local profile "+profileName()+" to this online account. Automatic saving follows.");$("cloudregister").hidden=!canRegister;$("cloudrecover").hidden=!invited;$("cloudnamefield").hidden=invited||!canRegister;$("invitepanel").hidden=!inviteMode||logged;$("invitefield").hidden=inviteMode!=="register";$("recoveryfield").hidden=inviteMode!=="recover";$("cloudlogin").hidden=!!inviteMode;$("cloudregister").hidden=!canRegister||!!inviteMode;$("cloudrecover").hidden=!invited||!!inviteMode;$("invitesubmit").disabled=cloudBusy||!$("recoveryconfirmed").checked;$("cloudwho").textContent=logged?tr("Konto: ","Account: ")+(cloud.session.user.user_metadata?.display_name||cloud.session.user.email||""):"";$("cloudrev").textContent=cloudRevision===null?tr("Cloud-Stand noch nicht abgefragt.","Cloud save not checked yet."):cloudRevision===0?tr("Noch kein Cloud-Spielstand.","No cloud save yet."):tr("Cloud-Version: ","Cloud revision: ")+cloudRevision;for(const id of ["cloudregister","cloudlogin","cloudload","cloudsave","cloudlogout","cloudrecover","invitecancel"])$(id).disabled=cloudBusy||(["cloudload","cloudsave"].includes(id)&&cloudRevision===null);$("cloudrefresh").disabled=cloudBusy||!logged;$("cloudrefresh").hidden=!logged||cloudRevision!==null;for(const id of ["createprofile","switchprofile","profileselect","username","new-career","importsave","zip-load","logout"])$(id).disabled=cloudBusy;$("cloudauto").disabled=cloudBusy||!logged||cloudBound!==KEY;$("cloudauto").checked=cloudAuto&&cloudBound===KEY;if(cloudMessage)$("cloudstatus").textContent=tr(...cloudMessage);renderSessionStatus()}
function resetPasswordVisibility(){$("cloud-show-password").checked=false;$("cloudpassword").type="password"}
function inviteStart(mode){if(!cloud?.config.inviteAccounts||cloudBusy)return;inviteMode=mode;const bytes=crypto.getRandomValues(new Uint8Array(32));$("newrecovery").value=Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");$("recoveryconfirmed").checked=false;$("invitecode").value="";$("recoverycode").value="";$("cloudpassword").value="";resetPasswordVisibility();if(mode==="register")$("cloudemail").value="";$("recovery-copy-status").textContent="";cloudStatus("","");cloudUI();$("accounts").scrollTop=0;$("cloudemail").focus?.()}
function inviteCancel(){inviteMode="";for(const id of ["newrecovery","invitecode","recoverycode","cloudpassword"])$(id).value="";$("recoveryconfirmed").checked=false;resetPasswordVisibility();$("recovery-copy-status").textContent="";cloudStatus("","");cloudUI()}
async function inviteSubmit(){if(!inviteMode||cloudBusy||!$("recoveryconfirmed").checked)return;const username=$("cloudemail").value.trim().toLowerCase(),password=$("cloudpassword").value,newRecovery=$("newrecovery").value,mode=inviteMode,code=$(mode==="register"?"invitecode":"recoverycode").value.trim().toLowerCase();const invalid=(id,de,en)=>{cloudStatus(de,en);$(id).focus?.({preventScroll:true})};if(!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(username)){invalid("cloudemail","Benutzername ungültig: 3–24 Zeichen, keine E-Mail-Adresse, nur a–z, 0–9, _ oder -.","Invalid username: 3–24 characters, no email address, only a–z, 0–9, _ or -.");return}if(password.length<12||password.length>128){invalid("cloudpassword","Das Passwort muss 12–128 Zeichen enthalten.","Password must contain 12–128 characters.");return}if(!/^[a-f0-9]{64}$/.test(code)){invalid(mode==="register"?"invitecode":"recoverycode",mode==="register"?"Bitte gib den gültigen 64-stelligen Einladungscode vom Betreiber ein.":"Bitte gib deinen bisherigen 64-stelligen Wiederherstellungscode ein.",mode==="register"?"Enter the valid 64-character invitation code from the administrator.":"Enter your previous 64-character recovery code.");return}cloudBusy=true;cloudUI();try{await cloud.account({action:mode,username,password,newRecovery,...(mode==="register"?{invite:code}:{recovery:code})});inviteCancel();if(mode==="register"&&accountView==="online"){try{await cloud.login(username,password);await finishCloudLogin();cloudStatus("Konto angelegt und angemeldet. Verbinde jetzt deinen Spielstand.","Account created and signed in. Connect your save now.")}catch{await cloud.logout();cloudRevision=null;cloudStatus("Konto angelegt. Automatische Anmeldung nicht möglich. Bitte mit deinem Passwort anmelden.","Account created. Automatic sign-in unavailable. Sign in with your password.")}}else cloudStatus(mode==="register"?"Konto angelegt. Jetzt anmelden.":"Passwort geändert. Jetzt anmelden.",mode==="register"?"Account created. Sign in now.":"Password changed. Sign in now.")}catch(e){cloudStatus("Vorgang nicht bestätigt. Bewahre beide Codes auf. Prüfe den Benutzernamen oder kontaktiere den Betreiber; ein Code kann bereits verbraucht sein.","Operation not confirmed. Keep both codes. Check the username or contact the administrator; a code may already have been consumed.")}finally{$("cloudpassword").value="";resetPasswordVisibility();cloudBusy=false;cloudUI()}}
function stopCloudAuto(){cloudAuto=false;cloudBound=null;cloudLast="";cloudSyncedAt=0;if(cloudTimer!==null&&typeof clearTimeout==="function")clearTimeout(cloudTimer);cloudTimer=null}
function cloudError(e){cloudFault=e.conflict?"conflict":"connection";if(e.localSave){stopCloudAuto();cloudStatus("Cloud-Speichern abgebrochen: lokaler Stand konnte nicht gesichert werden.","Cloud save cancelled: local state could not be saved.");return}if(e.saveSize){stopCloudAuto();cloudStatus("Cloud-Speicherlimit erreicht. Bitte Spielstand als Datei exportieren. Lokaler Stand bleibt erhalten.","Cloud save size limit reached. Export a save file. Your local save is unchanged.")}else if(e.conflict){stopCloudAuto();cloudRevision=null;cloudStatus("Konflikt: Ein anderes Gerät hat gespeichert. Erneut anmelden und Cloud-Stand laden. Lokaler Stand bleibt erhalten.","Conflict: Another device saved. Sign in again and load the cloud save. Your local save is unchanged.")}else{stopCloudAuto();cloudRevision=null;cloudStatus("Cloud-Verbindung oder Anmeldung fehlgeschlagen. Lokaler Stand bleibt erhalten.","Cloud connection or sign-in failed. Your local save is unchanged.")}}
async function finishCloudLogin(){const remote=await cloud.read();cloudFault="";cloudRevision=remote?.revision||0;cloudStatus("Angemeldet. "+(remote?"Lade deinen Cloud-Spielstand oder verwende die erweiterten Optionen.":"Verbinde deinen lokalen Spielstand, um automatisch zu speichern."),"Signed in. "+(remote?"Load your cloud save or use advanced options.":"Connect your local save to save automatically."))}
async function cloudAuth(register){if(!cloud||cloudBusy||register&&cloud.config.registrationEnabled!==true)return;const email=$("cloudemail").value.trim(),password=$("cloudpassword").value,name=$("cloudname").value.trim().normalize("NFC");if(!email){cloudStatus("Bitte Benutzernamen oder E-Mail eingeben.","Enter your username or email.");$("cloudemail").focus?.();return}if(!password){cloudStatus("Bitte Passwort eingeben.","Enter your password.");$("cloudpassword").focus?.();return}if(register&&(!validName(name)||password.length<12)){cloudStatus("Für die Registrierung sind ein gültiger Spielername und mindestens 12 Passwortzeichen erforderlich.","Registration requires a valid player name and at least 12 password characters.");return}cloudBusy=true;stopCloudAuto();cloudRevision=null;cloudUI();try{if(register){const active=await cloud.signup(email,password,name);if(!active){cloudStatus("Prüfe deine E-Mail zur Bestätigung und melde dich danach an.","Check your email to confirm, then sign in.");return}}else await cloud.login(email.includes("@")?email:email.toLowerCase(),password);await finishCloudLogin()}catch(e){if(!cloud?.session&&[400,401,403].includes(e.status))cloudStatus("Anmeldung fehlgeschlagen: Benutzername oder Passwort prüfen.","Sign-in failed: check username or password.");else cloudError(e)}finally{$("cloudpassword").value="";resetPasswordVisibility();cloudBusy=false;cloudUI()}}
function pristineLocal(){try{return !g&&!storageBlocked&&!localStorage.getItem(KEY+":previous")&&!localStorage.getItem(slotKey())&&JSON.stringify(normalize(s))===JSON.stringify(normalize({...initial(),lang:s.lang}))}catch{return false}}
async function cloudPull(guided=false){if(!cloud?.session||cloudBusy)return;if((!guided||!pristineLocal())&&!confirm(tr("Cloud-Stand in dieses lokale Profil laden? Der bisherige lokale Stand wird gesichert und ersetzt.","Load cloud save into this local profile? The previous local save will be backed up and replaced.")))return false;cloudBusy=true;const key=KEY,localBefore=JSON.stringify(s);stopCloudAuto();cloudUI();try{const remote=await cloud.read();cloudRevision=remote?.revision||0;if(!remote){cloudStatus("Noch kein Cloud-Spielstand vorhanden.","No cloud save exists yet.");return}const next=normalize(remote.state);if(key!==KEY||JSON.stringify(s)!==localBefore)throw Error("Local state changed during load");replaceState(next);cloudBound=KEY;cloudLast=JSON.stringify(s);cloudFault="";cloudSyncedAt=Date.now();cloudUI();cloudStatus("Cloud-Spielstand geladen.","Cloud save loaded.");return true}catch(e){cloudError(e);return false}finally{cloudBusy=false;cloudUI()}}
async function cloudPush(automatic=false){if(!cloud?.session||cloudBusy||cloudRevision===null)return;if(automatic&&(!cloudAuto||cloudBound!==KEY))return;if(!automatic&&cloudBound!==KEY&&cloudRevision>0&&!confirm(tr("Vorhandenen Cloud-Spielstand mit diesem lokalen Profil ersetzen?","Replace the existing cloud save with this local profile?")))return;const key=KEY,state=JSON.stringify(s),expected=cloudRevision;if(automatic&&state===cloudLast)return true;cloudBusy=true;cloudUI();try{if(!checkpoint())throw Object.assign(Error("Local save failed"),{localSave:true});const snapshot=JSON.stringify(s);if(automatic&&snapshot===cloudLast)return true;const row=await cloud.write(JSON.parse(snapshot),expected);cloudRevision=row.revision;if(key===KEY){cloudBound=key;cloudLast=snapshot;cloudFault="";cloudSyncedAt=Date.now()}cloudStatus("Cloud-Spielstand gespeichert.","Cloud save saved.");return key===KEY}catch(e){cloudError(e);return false}finally{cloudBusy=false;cloudUI();scheduleCloud()}}
async function cloudContinue(){
 if(!cloud?.session||cloudBusy||cloudRevision===null||storageBlocked)return;
 if(!checkpoint()){cloudStatus(storageStatus(),storageStatus());return}
 const key=KEY;
 if(cloudBound!==key){
  const success=cloudRevision>0?await cloudPull(true):await cloudPush(false);
  if(!success||KEY!==key||cloudBound!==key)return;
 }
 if(!cloud.session||cloudRevision===null)return;
 cloudAuto=true;cloudUI();scheduleCloud();
 $("accounts").close();
 if(!g){const startButton=document.querySelector('[data-act=new]');startButton?.click?.()}
}
function scheduleCloud(){if(!cloudAuto||cloudBusy||cloudBound!==KEY||!cloud?.session||JSON.stringify(s)===cloudLast||typeof setTimeout!=="function"||cloudTimer!==null)return;cloudTimer=setTimeout(()=>{cloudTimer=null;cloudPush(true)},5000)}
// Flush only the already bound account/profile. Never choose a different cloud save implicitly.
async function flushBeforeLeaving(){
 if(cloudBusy)return false;
 if(!cloud?.session||!cloudAuto||cloudBound!==KEY||cloudRevision===null)return true;
 if(!checkpoint())return confirm(tr("Lokale Sicherung fehlgeschlagen. Trotzdem abmelden oder wechseln?","Local save failed. Sign out or switch anyway?"));
 if(JSON.stringify(s)===cloudLast)return true;
 if(await cloudPush(true))return true;
 return confirm(tr("Cloud-Abgleich fehlgeschlagen. Der lokale Stand bleibt erhalten. Trotzdem fortfahren?","Cloud sync failed. The local save remains intact. Continue anyway?"));
}
async function cloudRefresh(){
 if(!cloud?.session||cloudBusy)return;
 cloudBusy=true;stopCloudAuto();cloudRevision=null;cloudUI();
 try{await finishCloudLogin()}catch(e){cloudError(e)}finally{cloudBusy=false;cloudUI()}
}
async function cloudLogout(){if(cloudBusy||!await flushBeforeLeaving())return;stopCloudAuto();cloudRevision=null;cloudBusy=true;cloudUI();try{await cloud?.logout()}finally{cloudBusy=false;cloudFault="";cloudStatus("Konto abgemeldet.","Signed out of account.");cloudUI()}}
function note(de,en=de){s.log.unshift({day:s.day,de,en});s.log=s.log.slice(0,45)}
function notify(msg){const el=$("toast");el.textContent=msg;el.hidden=false;if(typeof setTimeout==="function"){clearTimeout(notify.timer);notify.timer=setTimeout(()=>el.hidden=true,3200)}}
function unlock(id){const d=skillDefs.find(x=>x[0]===id);if(!d||!canRank(d))return false;const r=rank(id)+1;if(r===1)s.skills.push(id);s.skillRanks??={};s.skillRanks[id]=r;note("Skill: "+d[4]+" · Rang "+r,"Skill: "+d[5]+" · Rank "+r);notify(tr(d[4]+" · Rang "+r,d[5]+" · Rank "+r));return true}
function achievements(){for(const t of trophyDefs)if(!s.trophies.includes(t[0])&&t[5](s)){s.trophies.push(t[0]);note("Trophäe: "+t[1],"Trophy: "+t[2]);notify(tr("Trophäe: "+t[1],"Trophy: "+t[2]))}}
function material(j){return Math.round(j.cost*(1-bonus("buy",0.09999999999999998)-bonus("ink-pooling",.05)-linkedBonus("ink-recovery")))}
function overhead(){return Math.round(managementOverhead()*(450+s.staff*165)*(1-bonus("cost",0.15000000000000002))*(s.shift===2?1.55:1)*(1-s.efficiency*.04)*(1-bonus("energy",0.09999999999999998))*(s.event<0?1:eventDefs[s.event][3]/100))}
function hireprice(){return Math.round(1400*(1-bonus("people",.15)))}
function status(de,en){$("savestatus").textContent=tr(de,en)}
function slotKey(){return profile==="guest"?LEGACY_KEY+"-slot":KEY+":slot"}
function manualSave(){try{if(!checkpoint())throw Error("save failed");localStorage.setItem(slotKey(),SaveCodec.stringify(s));status("Manueller Spielstand gespeichert.","Manual save created.");slotInfo();return true}catch(e){status("Speichern fehlgeschlagen. Bestehende Sicherung bleibt erhalten.","Save failed. Existing backup preserved.");return false}}
function slotInfo(){$("savequicktitle").textContent=tr("Spielstand speichern","Save game");$("savenow").textContent=tr("Jetzt speichern","Save now");$("savequickinfo").textContent=tr("Lokal im Browser. Für andere Geräte mit dem Online-Konto verbinden und Cloud speichern.","Local browser storage. Sign in and save to cloud for other devices.");$("savequickstatus").textContent=storageStatus();$("manualsave").textContent=tr("Sicherung anlegen","Create backup");$("loadslot").textContent=tr("Sicherung laden","Load backup");try{$("restoreprevious").disabled=!localStorage.getItem(KEY+":previous");$("exportprevious").disabled=!localStorage.getItem(KEY+":previous")&&!storageBlocked}catch(e){$("restoreprevious").disabled=true;$("exportprevious").disabled=true}$("restoreprevious").textContent=tr("Vorherigen Stand wiederherstellen","Restore previous save");$("exportprevious").textContent=tr("Vorherigen Stand exportieren","Export previous save");$("account-day").textContent=tr("Tag ","Day ")+s.day;try{const raw=SaveCodec.unpack(JSON.parse(localStorage.getItem(slotKey())));$("slotstatus").textContent=raw?tr("Manueller Spielstand: Tag ","Manual save: Day ")+raw.day:tr("Kein manueller Spielstand.","No manual save.");$("loadslot").disabled=!raw}catch(e){$("loadslot").disabled=true}}
function loadSlot(){if(cloudBusy)return;try{const raw=localStorage.getItem(slotKey());if(raw){const next=normalize(JSON.parse(raw));if(confirm(tr("Manuellen Spielstand laden?","Load manual save?"))){replaceState(next);status("Spielstand geladen.","Save loaded.")}}}catch(e){status("Ungültiger Spielstand.","Invalid save.")}}
function exportSave(){collect();s.lang=lang;const packed=SaveCodec.pack(s);const data=packed===s?JSON.stringify(s):JSON.stringify(packed);const u=URL.createObjectURL(new Blob([data],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="druckereimanager-"+profile+"-day-"+s.day+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);status("Spielstand exportiert.","Save exported.")}
async function importSave(file){if(cloudBusy)return false;const key=KEY;let raw,next;try{
 if(!file||file.size>SaveCodec.MAX_FILE)throw Error("Invalid file");raw=JSON.parse(await file.text());
 let slotId;if(raw?.version===1&&Array.isArray(raw.slots)&&raw.slots.length>1){
  const slots=raw.slots.filter(x=>x?.game?.version===2);const choice=prompt(tr("ZIP-Spielstand auswählen (Nummer):","Choose ZIP save (number):")+"\n"+slots.map((x,i)=>(i+1)+": "+String(x.label??x.id)).join("\n"),"1");
  if(choice===null)return false;const i=Number(choice)-1;if(!Number.isInteger(i)||!slots[i])throw Error("Invalid slot");slotId=slots[i].id;
 }
 next=decodeImport(raw,slotId);
 }catch(e){status("Ungültige Spielstanddatei.","Invalid save file.");return false}
 if(KEY!==key||cloudBusy){status("Profil geändert oder Cloud-Abgleich läuft. Import abgebrochen.","Profile changed or cloud sync is running. Import cancelled.");return false}
 if(!confirm(tr("Aktuellen Spielstand ersetzen? Der bisherige Stand wird separat gesichert.","Replace current save? The previous save will be backed up separately.")))return false;
 try{replaceState(next);status("Spielstand importiert.","Save imported.");return true}catch(e){status("Import abgebrochen. Bestehender Spielstand geschützt.","Import cancelled. Existing save protected.");return false}
}
function restorePrevious(){if(cloudBusy)return;try{const raw=localStorage.getItem(KEY+":previous");if(raw&&confirm(tr("Vorherigen Stand wiederherstellen? Der aktuelle Stand wird gesichert.","Restore previous save? The current save will be backed up."))){replaceState(normalize(JSON.parse(raw)));status("Vorheriger Stand wiederhergestellt.","Previous save restored.")}}catch(e){status("Wiederherstellung fehlgeschlagen. Bestehender Stand geschützt.","Restore failed. Existing save protected.")}}
function exportPrevious(){try{const raw=localStorage.getItem(KEY+":previous")??(storageBlocked?lastStored:null);if(raw===null)return;const u=URL.createObjectURL(new Blob([raw],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="druckereimanager-"+profile+"-recovery.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch(e){status("Export fehlgeschlagen.","Export failed.")}}
function spend(n){if(s.mgmt.fired||s.cash<n){note("Nicht genügend Kapital.","Insufficient funds.");return false}s.cash-=n;s.costs+=n;s.dayCosts+=n;return true}
function businessAction(action){if(s.mgmt.fired)return false;if(s.cash<0&&action!=="loan")return false;
 if(action==="loan"&&s.debt<=40000){s.debt+=10000;s.cash+=10000;note("Kredit aufgenommen: 10.000 €","Loan taken: €10,000")}
 else if(action==="repay"&&s.debt>0&&s.cash>=Math.min(10000,s.debt)){const n=Math.min(10000,s.debt);s.debt-=n;s.cash-=n;note("Kredit getilgt: "+n+" €","Loan repaid: €"+n)}
 else if(action==="train"&&s.training<5&&spend(trainingCost())){s.training++;note("Team geschult","Team trained")}
 else if(action==="campaign"&&s.marketing<5&&spend(2000*(s.marketing+1))){s.marketing++;note("Marketing ausgebaut","Marketing expanded")}
 else if(action==="energy"&&s.efficiency<5&&spend(2500*(s.efficiency+1))){s.efficiency++;note("Energieeffizienz verbessert","Energy efficiency improved")}
 else return false;return true
}
function trainingCost(){return Math.round(1500*(s.training+1)*(1-bonus("coach",0.25)-linkedBonus("shift-academy")))}
function workshopTotals(w) {
 const jobs=w?.sites.flatMap(site=>site.shop.jobs)||[];
 const amounts=Object.entries(w?.total||{}).filter(([key])=>!["loan","repay","equity","cardDraw","cardRepay"].includes(key));
 return {
  earned:Math.round(amounts.reduce((n,[,v])=>n+Math.max(0,v),0)),
  spent:Math.round(amounts.reduce((n,[,v])=>n-Math.min(0,v),0)),
  orderXP:jobs.filter(job=>job.phase==='paid').reduce((n,job)=>n+orderExperience(job,w),0),
  done:jobs.filter(job=>job.phase==="paid").length,
  onTime:jobs.filter(job=>job.phase==="paid"&&job.delivered<=job.due).length,
  hours:Math.floor((w?.t||0)/30+1e-7),paidOut:w?.careerDividend||0
 };
}
function operationsBrief(){
 const actions=[["wageup","Löhne erhöhen"],["wagedown","Löhne senken"],["layoff","Entlassung"],["safetywork","Arbeitsschutz"],["environmentwork","Umweltprojekt"],["report","Strategiebericht"],["buyback","Anteile zurückkaufen"],["acceptcrisis","Krisenfolgen akzeptieren"],["negotiate","Betriebsvereinbarung"],["overtime",s.mgmt.overtime?"Überstunden beenden":"Überstunden anordnen"],["restday","Erholungstag"],["qualitywork","Qualitätsprogramm"],["auditnow","Sonderaudit"],["investor","Beteiligung anbieten"],["resolvecrisis","Krise bearbeiten"]];
 const m=s.mgmt;
 return {metrics:[['Modus',({normal:'Normal',hard:'Manager',hardcore:'Hardcore'})[m.mode]],['Zufriedenheit',m.morale+'/100'],['Ermüdung',m.fatigue+'/100'],['Lohnstufe',m.wage+'/3'],['Streik',m.strike+' Tage'],['Nächstes Audit',auditLabel(m.auditType)[0]+' · Tag '+m.auditNext],['Bereitschaft',auditScore(m.auditType)+' / '+difficulty().audit],['Auditbilanz',m.auditPass+' bestanden · '+m.auditFail+' verfehlt'],['Eigene Anteile',(100-m.equity)+' %'],['Nächste Bewertung','Tag '+m.boardNext],['Lieferziel',(s.done-m.baseDone)+' / '+difficulty().target],['Gewinnziel',money(s.revenue-m.baseRevenue-s.costs+m.baseCosts)+' / '+money(difficulty().profit)]],
 events:m.events.map(e=>({day:e.day,text:lang==='en'?e.en:e.de})),qualityFactor:inspectionFactor(),brandFactor:brandFactor(),crisis:m.fired?tr('Geschäftsführung abberufen.','CEO dismissed.'):m.crisis<0?tr('Keine aktive Krise.','No active crisis.'):tr('Krise: ','Crisis: ')+crisisCatalog()[m.crisis][lang==='en'?1:0]+' · '+tr('Frist Tag ','Deadline day ')+m.crisisDue,
 business:[['loan','Kredit +10.000 €',s.debt<=40000],['repay','Kredit tilgen',s.debt>0&&s.cash>=Math.min(10000,s.debt)],['train','Teamschulung · '+money(trainingCost()),s.training<5&&s.cash>=trainingCost()],['campaign','Vertrieb · '+money(2000*(s.marketing+1)),s.marketing<5&&s.cash>=2000*(s.marketing+1)],['energy','Energieeffizienz · '+money(2500*(s.efficiency+1)),s.efficiency<5&&s.cash>=2500*(s.efficiency+1)]].map(([key,label,enabled])=>({key,label,enabled})),
 expansion:expansionBrief(),cash:s.cash,day:s.day,trust:s.mgmt.trust,board:s.mgmt.board,xp:s.xp,points:points(),rate:rate(),
 actions:actions.map(([key,label])=>({key,label,cost:ceoPrice(key),enabled:ceoAllowed(key)})),
 focuses:focusPaths.map(p=>({id:p.id,name:tr(p.de,p.en),effect:tr(p.effectDE,p.effectEN),pair:p.pair,active:s.focus===p.id,available:focusDepth(s,p)>0})),
 advanced:advancedBrief(),skills:skillDefs.map(d=>{const [key,group,cost,prior,label,en,effect,effectEn]=d,r=rank(key);return {key,group,cost:r===MAX_RANK?0:rankCost(d,r),prior,advanced:advancedById[key]??null,link:linksById[key]?{parents:linksById[key].parents,boosted:s.focus===group,percent:Number((100*linkedBonus(key)).toFixed(2)),unit:tr(...linksById[key].effect)}:null,required:linksById[key]||advancedById[key]?.legend?Math.min(r+1,MAX_RANK):requiredRank(r),rank:r,maxRank:MAX_RANK,depth:skillDepth(d),strength:strength(key),nextStrength:r<MAX_RANK?1+.15*r:strength(key),label:tr(label,en),effect:tr(effect,effectEn),owned:r>0,enabled:canRank(d)}}),
 trophies:trophyDefs.map(([key,label,en,goal,goalEn])=>({key,label:tr(label,en),goal:tr(goal,goalEn),challenge:challengeProgress(key),earned:s.trophies.includes(key),reward:trophyRewards[key]||null,progress:milestoneProgress(key)}))};
}
function validateWorkshop(w){
 if(w==null)return;
 if(typeof livingValidate==='function'&&!livingValidate(w.living))throw Error('Invalid Living Industry state');
 if(w.version!==2||!Number.isFinite(w.t)||w.t<0||!Number.isFinite(w.cash)||!w.total||
 !Array.isArray(w.sites)||w.sites.length>Object.keys(REGIONS).length||new Set(w.sites.map(site=>site?.id)).size!==w.sites.length||!w.sites.every(site=>site&&Object.hasOwn(REGIONS,site.id)&&Array.isArray(site.people)&&Array.isArray(site.presses)&&Array.isArray(site.shop?.jobs))||
 !Object.values(w.total).every(Number.isFinite)||!validInt(w.careerDividend??0,0,1e12))throw Error("Invalid workshop");
}
$("savenow").onclick=async()=>{if(!checkpoint()){status(storageStatus(),storageStatus());slotInfo();return}status("Spielstand lokal gespeichert.","Game saved locally.");slotInfo();if(cloud?.session&&cloudBound===KEY&&cloudRevision!==null){await cloudPush(false);slotInfo()}};
$("restoreprevious").onclick=restorePrevious;$("exportprevious").onclick=exportPrevious;$("manualsave").onclick=manualSave;$("loadslot").onclick=loadSlot;$("exportsave").onclick=exportSave;$("importsave").onclick=()=>$("savefile").click();$("savefile").onchange=async()=>{await importSave($("savefile").files[0]);$("savefile").value=""};
$("copy-recovery").onclick=async()=>{const field=$("newrecovery");field.focus?.();field.select?.();try{await navigator.clipboard.writeText(field.value);$("recovery-copy-status").textContent=tr("Code kopiert. Bitte sicher ablegen.","Code copied. Store it securely.")}catch{$("recovery-copy-status").textContent=tr("Code markiert. Bitte manuell kopieren.","Code selected. Copy it manually.")}};$("cloudregister").onclick=()=>cloud?.config.inviteAccounts===true?inviteStart("register"):cloudAuth(true);$("cloudrecover").onclick=()=>inviteStart("recover");$("invitecancel").onclick=inviteCancel;$("cloudauthfields").onsubmit=e=>{e.preventDefault();if(inviteMode)inviteSubmit();else cloudAuth(false)};$("cloud-show-password").onchange=()=>{$("cloudpassword").type=$("cloud-show-password").checked?"text":"password"};$("cloud-continue").onclick=cloudContinue;$("recoveryconfirmed").onchange=cloudUI;$("cloudload").onclick=()=>cloudPull();$("cloudsave").onclick=()=>cloudPush(false);$("cloudlogout").onclick=cloudLogout;$("cloudrefresh").onclick=cloudRefresh;$("cloudauto").onchange=()=>{cloudAuto=$("cloudauto").checked&&cloudBound===KEY;scheduleCloud();cloudUI()};$("profileform").onsubmit=async e=>{e.preventDefault();const name=$("username").value;if(await flushBeforeLeaving()&&createProfile(name))$("username").value=""};$("switchprofile").onclick=async()=>{const id=$("profileselect").value;if(id===profile)return;if(await flushBeforeLeaving())selectProfile(id)};
let previous=null;
function totals(w){
 const v=workshopTotals(w);
 v.projects=w.sites.reduce((n,site)=>n+(site.studio?.completed||0),0);
 return v;
}
function migrateOrders(w){
 const legacy=w.legacyState;
 if(!legacy?.jobs?.length||!w.sites.length)return;
 const site=w.sites[0];ensureShop(w);
 for(const old of legacy.jobs){
  const labelOrder=/etikett|rollen|wickeln|konfektion|pharma/i.test(old.name+' '+old.client);const base=BY_ORDER[labelOrder?'label':'cafe'];
  const id='career-'+old.id;
  const job=newOrder(w,site,id,90,{...base,id,title:old.name,client:old.client,copies:Math.max(1,old.qty),file:null});
  if(!job)throw Error('Auftragsübernahme fehlgeschlagen');
  job.price=old.value;job.due=w.t+(old.due-s.day)*24*HOUR;
  if(old.left<old.qty){
   job.phase='plan';job.printed=0;job.remaining=old.left;job.target=old.left;
   job.archive.push({t:w.t,text:'Altauftrag übernommen · '+old.qty+' Gesamtmenge, '+old.left+' offen.'});
   job.press=site.presses.find(p=>p.model===(old.machine===0?'flexo':'toner'))?.id??null;
   job.quality={pass:true};
  }
  job.archive.push({t:w.t,text:'Übernommen · '+old.qty+' bestellt, '+old.left+' Stück offen.'});
 }
 delete w.legacyState;
}
function bind(w){
 if(!s.unified){
  w.legacyEquipment=s.machines.map(m=>({...m}));
  w.legacyStaff=s.staff;w.legacyState=JSON.parse(JSON.stringify(s));
  if(w.founding)w.openingCapital=s.cash;
  else book(w,'equity',s.cash);
  w.debt+=s.debt;s.unified=true;
 }
 w.openingCapital??=({normal:10000,hard:8000,hardcore:6000})[s.mgmt.mode];
 s.dayOffset??=Math.max(0,s.day-sameDay(w.t));
 w.calendarOffset=s.dayOffset;s.workshop=w;previous=totals(w);
 w.careerRate=rate();
}
function rate(){const sites=g?.sites??[],research=sites.length?sites.reduce((n,site)=>n+(livingSite(g,site)?.research??0),0)/sites.length:0,risk=sites.length?Math.min(...sites.map(site=>livingRisk(g,site))):1;return Math.max(.01,softCap((1+.025*research)*(typeof worldPrestige==='function'&&g?worldPrestige(g):1)*risk*expansionCapacity()*managementCapacity()*(1+bonus('lean',.15)+bonus('auto',.25)+bonus('flow',.15)+bonus('setup',.1)+s.training*.06+reward('capacity')+advancedBonus('capacity')+(s.focus==='production'?.08:0))*(1+levelPerk()),1.8,2.4));}
function collect(){
 if(!g||s.workshop!==g)return;
 if(g.legacyEquipment&&g.sites.length){
  const site=g.sites[0];
  for(const [index,model] of ['flexo','toner'].entries()){
   const m=g.legacyEquipment[index];addPress(g,site,model);
   const press=site.presses.at(-1);press.wear=100-m.condition;press.careerLevel=m.level;
  }
  site.machines.cut+=g.legacyEquipment[2].level;
  for(let i=0;i<g.legacyStaff;i++){
   const recruit=candidates(g)[0];if(!recruit)break;
   site.people.push({...recruit,id:g.nextWorker++,role:ROLE_KEYS[i%ROLE_KEYS.length],shift:'early',hiredAt:g.t,xp:0,seed:recruit.id,next:g.t+HOUR,end:0,flagged:false});
   g.taken.push(recruit.id);g.candidateCursor=candidateStart(g);
  }
  delete g.legacyEquipment;delete g.legacyStaff;
 }
 migrateOrders(g);
 const cur=totals(g),old=previous||cur;
 for(const [field,day,key] of [['revenue','dayRevenue','earned'],['costs','dayCosts','spent']]){
  const n=Math.max(0,cur[key]-old[key]);s[field]+=n;s[day]+=n;
 }
 const done=Math.max(0,cur.done-old.done),ok=Math.min(done,Math.max(0,cur.onTime-old.onTime));
 s.done+=done;s.onTime+=ok;earnXP('orders',Math.round(Math.max(0,cur.orderXP-old.orderXP)*(1+bonus('mentor',.1))));earnXP('studio',45*Math.max(0,cur.projects-old.projects));
 s.rep=bound(s.rep+(3+Math.round(bonus('quality',1)))*ok-2*(done-ok));
 previous=cur;s.cash=g.cash;s.debt=g.debt;s.staff=g.sites.reduce((n,site)=>n+site.people.length,0);
 s.hour=Math.floor((g.t/HOUR+8)%24);
 const today=sameDay(g.t)+(s.dayOffset||0);
 while(s.day<today){
  s.day++;const before=s.cash;managementDay(Boolean(done));
  if(s.cash!==before)book(g,'overhead',s.cash-before,null,g.t,true);
  expansionDay();
  disasterDay();
  s.history.unshift({day:s.day-1,revenue:s.dayRevenue,costs:s.dayCosts});s.history=s.history.slice(0,14);s.dayRevenue=0;s.dayCosts=0;
 }
 previous=totals(g);g.careerRate=rate();g.careerEnded=s.mgmt.fired;
 if(g.careerEnded)speed=0;
 achievements();
}
function checkpoint(){collect();save();return storageOk;}
function restore(){
 speed=0;$('account-language').value=lang;g=null;previous=null;autoSlot=null;showScreen('menu');
 document.querySelector('[data-act=new]').textContent=s.workshop||!s.unified?'Firma fortsetzen':'Neues Spiel starten';
 renderProfiles();cloudUI();slotInfo();save();if(globalThis.GameI18n)globalThis.GameI18n.set(lang);
}
function resume(){
 if(storageBlocked){accounts();status(storageStatus(),storageStatus());return true;}
 if(s.workshop){start(s.workshop);return true;}
 if(!s.unified){
  const company=newFounding(profileName(),makeWorldSeed());company.openingCapital=s.cash;
  start(company);rentFirstSite(g,'hafen');ensureShop(g);checkpoint();return true;
 }
 return false;
}
function decide(group,key){
 if(!g||g.founding||g.careerEnded)return;
 collect();const before=g.cash;
 if(group==='disaster'){if(disasterAction(key))checkpoint();return;}
 if(group==='goals'){if(careerGoalAction(key))checkpoint();return;}
 if(group==='character'){if(characterAction(key))checkpoint();return;}
 if(group==='keystone'){if(activateKeystone(key))checkpoint();return;}
 if(group==='industry'){if(expansionAction(key))checkpoint();return;}
 const ok=group==='focus'?setFocus(key):group==='skill'?unlock(key):group==='ceo'?ceoAction(key):businessAction(key);
 if(!ok)return;
 if(s.cash!==before)book(g,key==='loan'||key==='repay'?key:key==='investor'?'equity':'overhead',s.cash-before,null,g.t,true);
 g.debt=s.debt;previous=totals(g);checkpoint();
}
function accounts(){
 const slots=saves(),legacy=oldSave();$('zip-slots').hidden=!slots.length&&!legacy;
 $('zip-select').replaceChildren(...slots.map(slot=>new Option(slot.label,slot.id)),...(legacy?[new Option("Druckschicht v1","__legacy_v1__")]:[]));
 speed=0;$('account-language').value=lang;checkpoint();renderProfiles();cloudUI();slotInfo();if(!storageOk)status(storageStatus(),storageStatus());$('accounts').showModal();}
$('zip-load').onclick=()=>{
 if(cloudBusy)return;
 const id=$('zip-select').value,slot=saves().find(x=>x.id===id),raw=id==="__legacy_v1__"?oldSave():slot?.game;
 if(!raw||!confirm(tr("Gesicherten ZIP-Spielstand übernehmen? Der aktuelle Stand wird gesichert.","Import original ZIP save? The current save will be backed up.")))return;
 try{replaceState(decodeImport(raw));status("ZIP-Spielstand übernommen.","ZIP save imported.");$('accounts').close();resume()}catch(e){status("Übernahme fehlgeschlagen. Bestehender Spielstand geschützt.","Import failed. Existing save protected.")}
};
function changeLanguage(){lang=$('account-language').value==='en'?'en':'de';document.documentElement.lang=lang;globalThis.GameI18n?.set(lang);save();cloudUI();renderProfiles();slotInfo();if(typeof render==='function')render(true);globalThis.GameI18n?.refresh();}
$('account-language').onchange=changeLanguage;
$('account-language').oninput=changeLanguage;
$('new-career').onclick=()=>{
 if(cloudBusy)return;
 if(!confirm(tr('Aktuelle Firma in diesem Profil ersetzen?','Replace the current company in this profile?')))return;
 try{const next=initial();next.lang=lang;replaceState(next);$('accounts').close()}catch(e){status("Neustart abgebrochen. Spielstand geschützt.","Restart cancelled. Save protected.")}
};
$('navsaves').onclick=accounts;$('account-close').onclick=()=>$('accounts').close();
function openOnline(mode){if(!cloud||cloudBusy)return;accountView="online";accounts();if(mode==="register"&&cloud.config.inviteAccounts===true&&!cloud.session)inviteStart("register");else{$('accounts').scrollTop=0;if(!cloud.session)$('cloudemail').focus?.()}}
$('cloud-start-login').onclick=()=>openOnline("login");$('cloud-start-register').onclick=()=>openOnline("register");
$('accounts').addEventListener?.("cancel",e=>{if(cloudBusy)e.preventDefault()});
$('accounts').addEventListener?.("close",()=>{if(!cloudBusy){accountView="";$("cloudpassword").value="";resetPasswordVisibility();if(inviteMode)inviteCancel();else cloudUI()}});
$('logout').onclick=async()=>{if(cloudBusy||!await flushBeforeLeaving())return;if(!checkpoint()){status(storageStatus(),storageStatus());return}location.replace(location.pathname+'?logout='+Date.now()+'#staticrypt_logout')};
for(const [id,label] of Object.entries({savetitle:'Spielstand und Profil',profiletitle:'Spielerprofile',profileintro:'Jedes Profil führt seine eigene Firma.',usernamelabel:'Profilname',existinglabel:'Vorhandenes Profil',switchprofile:'Wechseln',createprofile:'Profil anlegen',saveintro:'Lokaler Sicherungsstand',manualsave:'Sicherung anlegen',loadslot:'Sicherung laden',exportsave:'Datei exportieren',importsave:'Datei importieren'}))$(id).textContent=label;
document.querySelector('[data-act=new]').textContent=s.workshop||!s.unified?'Firma fortsetzen':'Neues Spiel starten';
 renderProfiles();cloudUI();if(globalThis.GameI18n)globalThis.GameI18n.set(lang);
return {bind,checkpoint,resume,accounts,decide,decodeImport,storageStatus,renderSessionStatus,dayPassed:collect,
 brief(){collect();const d=operationsBrief();d.rate=rate();return d;},
 calendar(w){return sameDay(w.t)+(s.dayOffset||0);},
 setMode(mode){if(!s.workshop&&['normal','hard','hardcore'].includes(mode))s.mgmt=managementDefaults(mode);},
 disasterBrief,disasterFactor,disasterBlocked,disasterCustomerBlocked,careerGoalsBrief,characterBrief,cardFunding,cardAvailable,networkTravel,rivalFactor:()=>Math.max(.85,1-.015*rank('rival-watch')-(exp().campaignUntil>=s.day?.04:0)),quoteHeadroom:()=>bonus('tender-pro',.02)+advancedBonus('quote'),advancedBonus,advancedFactor,
 costFactor(type,site){return (type==='supplies'?disasterFactor('supplies',site):1)*(['fixed','supplies'].includes(type)?1-goalBonus(type):1)*(['supplies','fixed','interest','payroll'].includes(type)?characterFactors()[type]:1)*advancedFactor(type)*expansionCost(type)*(type==='interest'?1-bonus('risk',.5):1)*(type==='hiring'?1-bonus('people',.15):1)*(type==='supplies'?1-bonus('buy',.1)-bonus('ink-pooling',.05)-linkedBonus('ink-recovery'):1)*(['electricity','energy'].includes(type)?(1-s.efficiency*.04)*(1-bonus('energy',0.09999999999999998)-bonus('peak-shaving',.06))*environmentFactor():1)*(type==='water'?environmentFactor():1)*(type==='fixed'?1-bonus('cost',.15):1)*(type==='payroll'?managementOverhead():1);},
 salesFactor(){return marketFactor()*(1+advancedBonus('sales')+(bonus('margin',.1))+reward('sales')+(s.focus==='finance'?.06:0));},
 orderExperience,marketFactor,productionFactor(){return rate();},inspectionFactor,brandFactor,studioBonus,language:()=>lang,wearFactor:()=>Math.max(.4,(1-bonus('maint',.2)-bonus('tool-care',.08)-advancedBonus('wear')-(exp().digital>=5?.08:0))*characterFactors().wear*(1-goalBonus('wear'))),progress
};
})();
