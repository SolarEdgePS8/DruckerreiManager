// CORE test inventory. All top-level tests/*.mjs must be classified exactly once.
export const REGISTRY=Object.freeze({
 standard:Object.freeze([
  "architecture.mjs",
  "build-output.mjs",
  "career-economy.mjs",
  "career-goals.mjs",
  "ceo.mjs",
  "character.mjs",
  "cloud-client.mjs",
  "disasters.mjs",
  "dispatch-control.mjs",
  "industry-balance.mjs",
  "industry.mjs",
  "large-saves.mjs",
  "legendary-career.mjs",
  "living-industry.mjs",
  "load-order.mjs",
  "modes.mjs",
  "operations-depth.mjs",
  "progression.mjs",
  "reference-state.mjs",
  "registry.mjs",
  "release-policy.mjs",
  "save-safety.mjs",
  "smoke.mjs",
  "tycoon.mjs",
  "world-industry.mjs",
  "world-regression.mjs"
]),
 matrix:Object.freeze(["native-strategy-balance.mjs"]),
 helpers:Object.freeze(["native-harness.mjs","strategy-scenario.mjs"])
});
export function validateRegistry(files,registry=REGISTRY){
 const names=Object.values(registry).flat();
 if(Object.keys(registry).sort().join(',')!=='helpers,matrix,standard')throw Error('Unknown registry groups');
 if(names.some(n=>typeof n!=='string'||!/^[-a-z0-9]+\.mjs$/.test(n)))throw Error('Invalid test filename');
 if(new Set(names).size!==names.length)throw Error('Duplicate test registration');
 const found=new Set(files.filter(n=>n.endsWith('.mjs')));
 const missing=[...found].filter(n=>!names.includes(n)).sort();
 const stale=names.filter(n=>!found.has(n)).sort();
 if(missing.length||stale.length)throw Error('Test inventory mismatch: unregistered='+missing.join(',')+' missing='+stale.join(','));
 return {standard:registry.standard.length,matrix:registry.matrix.length,helpers:registry.helpers.length,total:names.length};
}
