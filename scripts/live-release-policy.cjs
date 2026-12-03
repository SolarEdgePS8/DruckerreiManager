// Live checks are intentionally limited to delivery and real-origin behaviour.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const PUBLIC_FILES=Object.freeze(['.nojekyll','index.html','manifest.webmanifest','sw.js','icon-192.png','icon-512.png']);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
function exactBytes(actual,expected,label){
 assert.equal(hash(actual),hash(expected),'Published bytes differ: '+label);
}
function verifyMetadata(files){
 for(const file of PUBLIC_FILES)assert(Buffer.isBuffer(files[file]),'Missing '+file);
 const locked=files['index.html'].toString('utf8');
 assert(locked.toLowerCase().includes('staticrypt')&&locked.includes('rel="manifest"'),'Locked wrapper/manifest missing');
 const manifest=JSON.parse(files['manifest.webmanifest'].toString('utf8'));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
 for(const size of [192,512]){
  const data=files['icon-'+size+'.png'];
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(data.readUInt32BE(16),size);assert.equal(data.readUInt32BE(20),size);
 }
 assert(!/caches\.open|respondWith|localStorage/.test(files['sw.js'].toString('utf8')),'Unexpected service-worker cache');
}
module.exports={PUBLIC_FILES,hash,exactBytes,verifyMetadata};
