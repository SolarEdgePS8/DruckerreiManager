import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';

// The public site serves one encrypted file. Local sources remain independently editable.
export function bundleWorkshop(main, directory) {
  const read = file => fs.readFileSync(path.join(directory,file),'utf8');
  const css = read('werkstatt.css').replace(/url\("(assets\/[\w-]+\.webp)"\)/g, (_,file) =>
    'url("data:image/webp;base64,'+fs.readFileSync(path.join(directory,file)).toString('base64')+'")');
  const html = read('index.html').replace('<link rel="stylesheet" href="werkstatt.css">',()=>'<style>'+css+'</style>')
    .replace(/<script src="(src\/[\w-]+\.js)"><\/script>/g, (_,file)=>'<script>'+read(file)+'</script>');
  const marker = '<template id="workshop-package"></template>';
  if (!main.includes(marker)) throw Error('Workshop packaging marker missing');
  return main.replace(marker, '<template id="workshop-package">'+gzipSync(html).toString('base64')+'</template>');
}
