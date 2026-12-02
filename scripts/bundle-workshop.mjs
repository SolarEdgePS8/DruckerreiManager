import fs from 'node:fs';
import path from 'node:path';
import {checkShell} from './load-order.mjs';

// Inline the ZIP game's own document for the password-protected static release.
export function bundleWorkshop(main,directory){
 checkShell(main);
 const read=file=>fs.readFileSync(path.join(directory,file),'utf8');
 const css=read('werkstatt.css').replace(/url\("(assets\/[\w-]+\.jpg)"\)/g,(_,file)=>
  'url("data:image/jpeg;base64,'+fs.readFileSync(path.join(directory,file)).toString('base64')+'")');
 return main.replace(/<link rel="stylesheet" href="(?:werkstatt\/)?werkstatt.css">/,()=>'<style>'+css+'</style>')
  .replace(/<script src="(?:werkstatt\/)?((?:src|vendor)\/(?:[\w-]+\/)*[\w-]+\.js)"><\/script>/g,(_,file)=>'<script>'+read(file)+'</script>');
}
