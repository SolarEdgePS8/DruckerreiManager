import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const [file, commit] = process.argv.slice(2);
if (!file || !/^[a-f0-9]{40}$/.test(commit || '')) throw new Error('Usage: verify-pages.mjs ENCRYPTED_HTML PUBLIC_COMMIT');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bytes = await fs.readFile(file);
if (!bytes.toString('utf8').toLowerCase().includes('staticrypt')) throw new Error('Expected encrypted HTML');
const expected = hash(bytes);
const url = 'https://solaredgeps8.github.io/DruckereiManager-Play/';
for (let attempt=0; attempt<36; attempt++) {
  try {
    const response = await fetch(url+'?release='+commit+'&attempt='+attempt, {
      headers: {'Cache-Control':'no-cache'}, signal: AbortSignal.timeout(10000)
    });
    if (response.ok && hash(Buffer.from(await response.arrayBuffer()))===expected) {
      console.log('PASS exact Pages bytes: '+commit+' SHA-256 '+expected);
      process.exit(0);
    }
    console.log('Pages not at expected release yet: HTTP '+response.status);
  } catch (error) {
    console.log('Pages probe failed: '+error.message);
  }
  if (attempt<35) await delay(10000);
}
throw new Error('Pages did not serve the verified encrypted release within the polling window');
