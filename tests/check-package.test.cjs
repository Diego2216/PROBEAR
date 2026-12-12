'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {checkPackage}=require('../tools/check-package.cjs');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'probear-package-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const ext=path.join(root,'extension');fs.mkdirSync(ext);
 const files={'manifest.json':'{"version":"0.5.2"}','demo.js':'// fixture'};
 const meta={version:'0.5.2',scope:'local-observational-release',files:Object.entries(files).map(([name,value])=>{fs.writeFileSync(path.join(ext,name),value);return {path:'extension/'+name,bytes:Buffer.byteLength(value),sha256:crypto.createHash('sha256').update(value).digest('hex')};})};
 const save=()=>fs.writeFileSync(path.join(root,'checksums.json'),JSON.stringify(meta));save();return {root,ext,meta,save};
}
test('matching package verifies integrity only',t=>{const f=fixture(t),r=checkPackage(f.root);assert.equal(r.files,2);assert.equal(r.integrity,'passed');assert.equal(r.authenticity,'not-verified');assert.equal(r.browserHomologation,'not-verified');});
test('changed content rejected',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.ext,'demo.js'),'// changed');assert.throws(()=>checkPackage(f.root),/Checksum mismatch/);});
test('missing file rejected',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.ext,'demo.js'));assert.throws(()=>checkPackage(f.root));});
test('extra file rejected',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.ext,'extra.js'),'');assert.throws(()=>checkPackage(f.root),/Unexpected extension inventory/);});
test('duplicate inventory rejected',t=>{const f=fixture(t);f.meta.files.push(f.meta.files[0]);f.save();assert.throws(()=>checkPackage(f.root),/Duplicate inventory/);});
test('unsafe path rejected',t=>{const f=fixture(t);f.meta.files[0].path='extension/../manifest.json';f.save();assert.throws(()=>checkPackage(f.root),/Invalid inventory/);});
test('declared version mismatch rejected',t=>{const f=fixture(t);f.meta.version='0.0.1';f.save();assert.throws(()=>checkPackage(f.root),/Version mismatch/);});
test('symlink rejected',t=>{const f=fixture(t);fs.renameSync(path.join(f.ext,'demo.js'),path.join(f.root,'target.js'));fs.symlinkSync(path.join(f.root,'target.js'),path.join(f.ext,'demo.js'));assert.throws(()=>checkPackage(f.root),/Nonregular file/);});
