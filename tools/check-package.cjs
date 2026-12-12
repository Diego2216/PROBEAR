'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
function checkPackage(root){
 if(!fs.lstatSync(root).isDirectory())throw Error('Release directory required');
 const readRegular=p=>{if(!fs.lstatSync(p).isFile())throw Error('Nonregular file: '+path.basename(p));return fs.readFileSync(p);};
 const meta=JSON.parse(readRegular(path.join(root,'checksums.json')));
 if(meta.scope!=='local-observational-release'||!/^\d+\.\d+\.\d+$/.test(meta.version)||!Array.isArray(meta.files)||!meta.files.length)throw Error('Invalid checksum manifest');
 const ext=path.join(root,'extension');if(!fs.lstatSync(ext).isDirectory())throw Error('Invalid extension directory');
 const expected=new Set();
 for(const item of meta.files){
  if(!item||typeof item.path!=='string'||!/^extension\/[a-z0-9-]+\.(js|html|css|json)$/i.test(item.path)||!Number.isSafeInteger(item.bytes)||item.bytes<0||typeof item.sha256!=='string'||!/^[a-f0-9]{64}$/.test(item.sha256))throw Error('Invalid inventory record');
  const name=item.path.slice(10);if(expected.has(name))throw Error('Duplicate inventory record');expected.add(name);
  const bytes=readRegular(path.join(ext,name));
  if(bytes.length!==item.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('Checksum mismatch: '+name);
 }
 const actual=fs.readdirSync(ext);if(actual.length!==expected.size||actual.some(n=>!expected.has(n)))throw Error('Unexpected extension inventory');
 if(!expected.has('manifest.json'))throw Error('Manifest missing from inventory');
 const manifest=JSON.parse(readRegular(path.join(ext,'manifest.json')));if(manifest.version!==meta.version)throw Error('Version mismatch');
 return {scope:'local-package-integrity',version:meta.version,files:expected.size,integrity:'passed',browserHomologation:'not-verified',authenticity:'not-verified'};
}
if(require.main===module){try{if(process.argv.length!==3)throw Error('Usage: node tools/check-package.cjs <release-directory>');console.log(JSON.stringify(checkPackage(path.resolve(process.argv[2])),null,2));}catch(e){console.error('INTEGRITY FAILED: '+e.message);process.exitCode=1;}}
module.exports={checkPackage};
