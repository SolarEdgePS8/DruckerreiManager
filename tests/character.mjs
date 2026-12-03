import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
const seed=JSON.parse(simulation()(`
 start(newFounding('Character test',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();
 const v=readSave();delete v.character;v.xp=10000;JSON.stringify(v);
`));
const profiles=[
 ['operator','capacity',1.18],['controller','supplies',.84],['leader','payroll',.92],
 ['visionary','studio',.75],['deal','sales',1.15],['guardian','quality',.80]
];
for(const [id,factor,value] of profiles){
 const run=simulation(seed);
 const saved=JSON.parse(run(`
 assert(Career.resume());assert.equal(Career.characterBrief().classId,null);
 const before=Career.productionFactor(),material=Career.costFactor('supplies'),wear=Career.wearFactor(),studio=Career.studioBonus('preflight'),sales=Career.salesFactor();
 Career.decide('character','class-'+${JSON.stringify(id)});
 const ch=Career.characterBrief();assert.equal(ch.classId,${JSON.stringify(id)});assert.equal(ch.factors[${JSON.stringify(factor)}],${value});
 if(ch.classId==='operator'){assert(Career.productionFactor()>before);assert(Career.wearFactor()<wear);assert(Career.salesFactor()<sales)}
 if(ch.classId==='controller')assert(Career.costFactor('supplies')<material);
 if(ch.classId==='visionary')assert(Career.studioBonus('preflight')<studio);
 if(ch.classId==='deal')assert(Career.salesFactor()>sales);
 Career.decide('character','class-operator');assert.equal(Career.characterBrief().classId,ch.classId);
 for(let i=0;i<7;i++)Career.decide('character','rank-engineering');
 assert.equal(Career.characterBrief().stats.find(x=>x.id==='engineering').rank,5);
 assert.equal(Career.characterBrief().points,13);
 for(const id of ['finance','leadership','innovation','negotiation','discipline'])for(let i=0;i<5;i++)Career.decide('character','rank-'+id);
 assert.equal(Career.characterBrief().points,0);
 Career.checkpoint();JSON.stringify(readSave());
 `));
 simulation(saved)(`assert(Career.resume());assert.equal(Career.characterBrief().classId,${JSON.stringify(id)});assert.equal(Career.characterBrief().points,0);`);
}
const stressed=JSON.parse(simulation(seed)(`
 assert(Career.resume());Career.decide('character','class-operator');Career.checkpoint();
 const v=readSave();v.character.stress=100;JSON.stringify(v);
`));
simulation(stressed)(`
 assert(Career.resume());const before=Career.characterBrief().stress;
 assert(Career.characterBrief().factors.capacity<1.18);
 Career.decide('ceo','restday');g.t+=24*HOUR;Career.checkpoint();
 assert(Career.characterBrief().stress<before);
`);
const invalid=JSON.parse(JSON.stringify(stressed));invalid.character.ranks.engineering=6;
simulation(invalid)(`assert.equal(Career.characterBrief().classId,null);assert.equal(Career.storageStatus(),'Beschädigter Spielstand geschützt. Sicherung laden oder exportieren.');`);
console.log('PASS six characters, native effects, permanent class, attribute caps and budget, stress/rest, old saves, roundtrip and invalid save protection');

 // Class mastery is derived from XP and rank, with no additional save fields.
 const masteryCases=[['operator','engineering','wear',.95],['controller','finance','interest',.95],['leader','leadership','payroll',.97],['visionary','innovation','studio',.95],['deal','negotiation','crisis',.95],['guardian','discipline','quality',.95]];
 for(const [id,stat,factor,multiplier] of masteryCases){
  const evaluate=(xp,rank)=>{
   const raw=structuredClone(seed);raw.xp=xp;delete raw.xpSources;
   return JSON.parse(simulation(raw)(`
    assert(Career.resume());Career.decide('character','class-'+${JSON.stringify(id)});
    for(let i=0;i<${rank};i++)Career.decide('character','rank-'+${JSON.stringify(stat)});
    const ch=Career.characterBrief();assert(ch.mastery);assert.equal(ch.mastery.rank,${rank});
    assert.equal(ch.mastery.active,${rank===5&&xp>=15000});assert.equal(ch.points,18-${rank});
    Career.checkpoint();JSON.stringify({ch,save:SaveCodec.unpack(readSave())});
   `));
  };
  const low=evaluate(14999,5),partial=evaluate(15000,4),active=evaluate(15000,5);
  assert(!low.ch.mastery.active&&!partial.ch.mastery.active);
  assert(Math.abs(active.ch.factors[factor]-low.ch.factors[factor]*multiplier)<1e-10);
  assert.deepEqual(Object.keys(active.save.character).sort(),['classId','ranks','stress','v']);
  simulation(active.save)(`assert(Career.resume());assert(Career.characterBrief().mastery.active);assert.equal(Career.characterBrief().points,13);Career.checkpoint();assert(Career.characterBrief().mastery.active);`);
 }
 const early=structuredClone(seed);early.xp=499;delete early.xpSources;
 simulation(early)(`assert(Career.resume());assert.equal(Career.characterBrief().nextPointXP,500);assert.equal(Career.characterBrief().mastery,null);`);
 console.log('PASS six derived class masteries, XP and rank thresholds, factors, old save contract and reload');
