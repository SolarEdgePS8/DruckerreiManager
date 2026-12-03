import fs from 'node:fs';
import path from 'node:path';
import {checkShell,STYLE_ORDER} from './load-order.mjs';

// Inline the ZIP game's own document for the password-protected static release.
export function bundleWorkshop(main,directory){
 checkShell(main);
 const read=file=>fs.readFileSync(path.join(directory,file),'utf8');
 const css=STYLE_ORDER.map(read).join('').replace(/url\("(assets\/[\w-]+\.jpg)"\)/g,(_,file)=>
  'url("data:image/jpeg;base64,'+fs.readFileSync(path.join(directory,file)).toString('base64')+'")');
 let first=true;
 return main.replace(/<link rel="stylesheet" href="(?:werkstatt\/)?(?:werkstatt\.css|ui\/styles\/[\w-]+\.css)">/g,()=>{if(!first)return '';first=false;return '<style>'+css+'</style>'})
  .replace(/<script src="(?:werkstatt\/)?((?:src|vendor)\/(?:[\w-]+\/)*[\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
}
