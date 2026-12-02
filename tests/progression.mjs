import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
const a=simulation();
const old=JSON.parse(a(`
 start(newFounding('Talents',13));rentFirstSite(g,'hafen');ensureShop(g);Career.checkpoint();
 const v=readSave();v.xp=100000;v.skills=['lean'];delete v.skillRanks;JSON.stringify(v);
`));
const b=simulation(old);
const updated=JSON.parse(b(`
 assert(Career.resume());assert.equal(Career.brief().skills.find(s=>s.key==='lean').rank,1);
 const before=Career.productionFactor(),points=Career.progress().points;
 Career.decide('skill','lean');assert(Career.productionFactor()>before);
 assert.equal(Career.progress().points,points-2);
 for(let j=0;j<10;j++)Career.decide('skill','lean');
 assert.equal(Career.brief().skills.find(s=>s.key==='lean').rank,5);
 const capped=Career.progress().points;Career.decide('skill','lean');assert.equal(Career.progress().points,capped);
 Career.decide('skill','auto');assert.equal(Career.brief().skills.find(s=>s.key==='auto').rank,0);
 Career.decide('skill','maint');Career.decide('skill','auto');Career.decide('skill','auto');Career.decide('skill','auto');
 assert.equal(Career.brief().skills.find(s=>s.key==='auto').rank,2);
 const site=g.sites[0],base=studioFactor(site,'preflight',g.t);
 Career.decide('skill','preflight-specialist');const r1=studioFactor(site,'preflight',g.t);
 Career.decide('skill','preflight-specialist');assert(studioFactor(site,'preflight',g.t)<r1&&r1<base);
 const ss=studioState(site);ss.completed=25;Career.checkpoint();
 assert(Career.brief().trophies.find(t=>t.key==='mastery-studio-1').earned);
 const factor=Career.studioBonus('preflight');Career.checkpoint();assert.equal(Career.studioBonus('preflight'),factor);
 JSON.stringify(readSave());
`));
const resumed=simulation(updated);
resumed(`assert(Career.resume());assert.equal(Career.brief().skills.find(s=>s.key==='lean').rank,5);assert(Career.brief().trophies.find(t=>t.key==='mastery-studio-1').earned);assert.equal(Career.progress().maxRanks,525);`);
const invalid=structuredClone(updated);invalid.skillRanks.lean=6;
simulation(invalid)(`assert.equal(Career.progress().ranks,0);`);
const overspent=structuredClone(updated);overspent.xp=0;
simulation(overspent)(`assert.equal(Career.progress().ranks,0);`);
console.log('PASS legacy ranks, rank costs, cap, prerequisites, real multipliers, trophy idempotence, save roundtrip and invalid rank rejection');

const focusedSave=JSON.parse(resumed(`
 const choose=id=>Career.decide('focus',id);
 const stat=()=>Career.progress();
 choose('production');assert.equal(readSave().focus,null);
 for(const id of ['setup','inline-register','tool-care','preflight-specialist','proof-expert','workflow-architect','proof-routing','plate-batch'])
  Career.decide('skill',id);
 assert(Career.brief().trophies.find(t=>t.key==='mastery-specialist-production-1').earned);
 const baseCapacity=Career.productionFactor(),approval=Career.studioBonus('approval'),unspent=stat().points;
 choose('production');assert(Career.productionFactor()>baseCapacity);
 choose('prepress');assert.equal(Career.productionFactor(),baseCapacity);assert(Career.studioBonus('approval')<approval);
 choose('finance');assert.equal(readSave().focus,'prepress');assert.equal(stat().points,unspent);
 for(const id of ['setup','maint','tool-care','inline-register'])
  for(let n=0;n<5;n++)Career.decide('skill',id);
 for(const tier of [1,2,3])assert(Career.brief().trophies.find(t=>t.key==='mastery-specialist-production-'+tier).earned);
 JSON.stringify(readSave());
`));
simulation(focusedSave)(`assert(Career.resume());assert(Career.brief().focuses.find(f=>f.id==='prepress').active);`);
console.log('PASS focus prerequisites, exclusive effects, free switching, three trophy tiers and persistence');

const hybrid=simulation(focusedSave);
const linkedSave=JSON.parse(hybrid(`
 assert(Career.resume());
 const spend=(id)=>Career.decide('skill',id);
 const node=id=>Career.brief().skills.find(skill=>skill.key===id);
 const challenge=id=>Career.brief().trophies.find(trophy=>trophy.key===id);
 spend('ink-recovery');assert.equal(node('ink-recovery').rank,0);
 const pressTime=Career.studioBonus('makeready');
 spend('plate-logistics');assert.equal(node('plate-logistics').rank,1);
 assert(Math.abs(pressTime-Career.studioBonus('makeready')-.06)<1e-8);
 spend('plate-logistics');assert.equal(node('plate-logistics').rank,1);
 Career.decide('focus','production');assert.equal(node('plate-logistics').link.percent,7.5);
 assert(Math.abs(pressTime-Career.studioBonus('makeready')-.085)<1e-8);
 const first=challenge('challenge-plate-logistics-1');
 assert(first.earned);assert.equal(first.challenge.target,5);
 assert.equal(challenge('challenge-plate-logistics-3').earned,false);
 spend('buy');spend('ink-pooling');
 const supplies=Career.costFactor('supplies');spend('ink-recovery');assert(Career.costFactor('supplies')<supplies);
 assert.equal(challenge('challenge-ink-recovery-1').earned,false);
 JSON.stringify(readSave());
`));
simulation(linkedSave)(`assert(Career.resume());assert(Career.brief().skills.find(a=>a.key==='plate-logistics').link.boosted);`);
const invalidHybrid=structuredClone(linkedSave);invalidHybrid.skillRanks['plate-logistics']=2;
simulation(invalidHybrid)(`assert.equal(Career.progress().ranks,0);`);
console.log('PASS cross-discipline prerequisites, matching focus, applied modifiers, dual trophy targets and save validation');

import './character.mjs';

import './career-goals.mjs';

import './disasters.mjs';
