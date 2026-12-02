// Compatibility entry point: legacy game/index.html argument is read-only.
// All generated HTML goes to ignored dist/index.html, never the source shell.
import {writeBuild} from './build-game.mjs';
const arg=process.argv[2];
if(process.argv.length>3||(arg&&arg!=='game/index.html'))throw Error('Usage: node scripts/configure-cloud.mjs [game/index.html]');
const result=writeBuild();console.log('Built private dist/index.html ('+result.bytes+' bytes)');
