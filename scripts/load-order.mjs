// Shared classic-script contract. The native VM omits UI/vendor scripts and
// installs its deterministic runtime shim at the same boundary as play.js.
export const LOAD_ORDER=Object.freeze([
 'vendor/purify.js','src/i18n.js','src/model.js','src/studio.js','src/orders.js',
 'src/floorplan.js','src/factory.js','src/desk.js','src/plan-ui.js','src/play.js','src/career.js'
]);
export const VM_CORE=Object.freeze(LOAD_ORDER.filter(x=>['src/model.js','src/studio.js','src/orders.js','src/floorplan.js'].includes(x)));
export const VM_AFTER_SHIM=Object.freeze(LOAD_ORDER.slice(LOAD_ORDER.indexOf('src/play.js')+1));
export function normalizeShell(html){return html.replace(/(href|src)="werkstatt\//g,'$1="')}
export function releaseShell(html){return html.replace(/(href|src)="((?:src|vendor)\/[^"]+|werkstatt\.css)"/g,'$1="werkstatt/$2"')}
export function checkShell(html){
 const normalized=normalizeShell(html);
 const scriptTags=[...normalized.matchAll(/<script\b[^>]*>/gi)].map(m=>m[0]);
 const expected=LOAD_ORDER.map(x=>'<script src="'+x+'">');
 if(JSON.stringify(scriptTags)!==JSON.stringify(expected))throw Error('Unexpected classic-script order or unsupported script tag');
 if((normalized.match(/<link rel="stylesheet" href="werkstatt\.css">/g)||[]).length!==1)throw Error('Expected exactly one workshop stylesheet');
 return normalized;
}
export function checkShellPair(release,native){
 if(checkShell(release)!==checkShell(native)||releaseShell(native)!==release)throw Error('HTML shells drifted; regenerate from game/werkstatt/index.html');
 return true;
}
