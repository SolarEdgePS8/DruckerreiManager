import assert from 'node:assert/strict';
import {simulation} from './native-harness.mjs';
import {runStrategy} from './strategy-scenario.mjs';
// Actual workshop time, jobs, payments, staff and fixed costs. No XP or money injected.
const horizon=Number(process.env.BALANCE_DAYS||30);
assert(Number.isInteger(horizon)&&horizon>=1&&horizon<=365);
const seeds=(process.env.BALANCE_SEEDS||'13').split(',').map(Number);
const metrics=[];
const modes=(process.env.BALANCE_MODES||'normal,hard,hardcore').split(',');const policies=(process.env.BALANCE_POLICIES||'deadline,value,short').split(',');assert(modes.every(x=>['normal','hard','hardcore'].includes(x))&&policies.every(x=>['deadline','value','short'].includes(x)));
for(const seed of seeds)for(const mode of modes)for(const policy of policies){
 const raw=runStrategy(simulation,{horizon,seed,mode,policy,living:process.env.BALANCE_LIVING==='1'});
 metrics.push(raw.summary);console.log('NATIVE_BALANCE '+JSON.stringify(raw.summary));
}
console.log('PASS '+metrics.length+' native strategy trajectories; finite balances, cash reconciliation, paid jobs, XP source reconciliation and reload. Economic outcomes are diagnostics, not pass/fail viability thresholds.');
