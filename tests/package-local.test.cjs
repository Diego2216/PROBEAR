'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {packageLocal}=require('../tools/package-local.cjs'),{checkPackage}=require('../tools/check-package.cjs');
function fixture(t,verify='process.exit(0);'){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'probear-build-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const ext=path.join(root,'extension');fs.mkdirSync(ext);fs.mkdirSync(path.join(root,'tools'));
 fs.writeFileSync(path.join(ext,'manifest.json'),' {"version":"0.5.2"}');fs.writeFileSync(path.join(ext,'demo.js'),'// fixture');
 fs.writeFileSync(path.join(root,'tools','verify-local.cjs'),verify);return {root,ext,target:path.join(root,'dist','PROBEAR-0.5.2')};
}
test('package fixture copied and verified before release',t=>{const f=fixture(t),r=packageLocal(f.root);assert.equal(r.target,f.target);assert.equal(r.files,2);assert.equal(checkPackage(r.target).integrity,'passed');});
test('failed validation blocks output',t=>{const f=fixture(t,'process.exit(1);');assert.throws(()=>packageLocal(f.root),/Verification failed/);assert.equal(fs.existsSync(f.target),false);});
test('source changed during validation blocks output',t=>{const f=fixture(t,"require('node:fs').writeFileSync('extension/demo.js','changed');");assert.throws(()=>packageLocal(f.root),/Source changed/);assert.equal(fs.existsSync(f.target),false);});
test('new file during validation blocks output',t=>{const f=fixture(t,"require('node:fs').writeFileSync('extension/new.js','');");assert.throws(()=>packageLocal(f.root),/Source changed/);assert.equal(fs.existsSync(f.target),false);});
test('existing package preserved',t=>{const f=fixture(t);packageLocal(f.root);assert.throws(()=>packageLocal(f.root),/already exists/);assert.equal(checkPackage(f.target).integrity,'passed');});
test('unexpected source directory blocks output',t=>{const f=fixture(t);fs.mkdirSync(path.join(f.ext,'nested'));assert.throws(()=>packageLocal(f.root),/Unexpected extension contents/);assert.equal(fs.existsSync(f.target),false);});
