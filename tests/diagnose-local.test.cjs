'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {inspect}=require('../tools/diagnose-local.cjs');
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'probear-diag-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const ext=path.join(root,'extension');fs.mkdirSync(ext);
 const manifest={manifest_version:3,version:'0.0.0',permissions:['storage','scripting'],host_permissions:['https://bearbotpro.com.br/*','https://www.bearbotpro.com.br/*','https://api.derivws.com/*'],background:{service_worker:'background.js'}};
 const save=()=>fs.writeFileSync(path.join(ext,'manifest.json'),JSON.stringify(manifest));save();
 fs.writeFileSync(path.join(ext,'background.js'),'');fs.writeFileSync(path.join(ext,'dashboard.html'),'<div id="sample"></div><script src="background.js"></script>');
 return {root,ext,manifest,save};
}
const status=(r,n)=>r.checks.find(c=>c.name===n).ok;
test('clean fixture returns static report and checksums',t=>{const f=fixture(t),r=inspect(f.root);assert.equal(r.passed,r.total);assert.equal(r.files.length,3);assert.match(r.files[0].sha256,/^[0-9a-f]{64}$/);});
test('extra permission and host are reported',t=>{const f=fixture(t);f.manifest.permissions.push('tabs');f.manifest.host_permissions.push('https://example.com/*');f.save();const r=inspect(f.root);assert.equal(status(r,'permissions'),false);assert.equal(status(r,'hosts'),false);});
test('optional permissions are flagged',t=>{const f=fixture(t);f.manifest.optional_permissions=['tabs'];f.save();assert.equal(status(inspect(f.root),'optional-permissions'),false);});
test('external and missing scripts are rejected',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.ext,'dashboard.html'),'<script src="https://example.com/test.js"></script><script src="absent.js"></script>');assert.equal(status(inspect(f.root),'local-scripts'),false);});
test('duplicate IDs are detected',t=>{const f=fixture(t);fs.writeFileSync(path.join(f.ext,'dashboard.html'),'<div id="a"></div><div id="a"></div>');assert.equal(status(inspect(f.root),'unique-ids'),false);});
test('workflow files are flagged locally',t=>{const f=fixture(t),w=path.join(f.root,'.github','workflows');fs.mkdirSync(w,{recursive:true});fs.writeFileSync(path.join(w,'ci.yml'),'# fixture');assert.equal(status(inspect(f.root),'no-workflows'),false);});
test('nonregular package entries are flagged',t=>{const f=fixture(t);fs.mkdirSync(path.join(f.ext,'nested'));assert.equal(status(inspect(f.root),'flat-package'),false);});
test('manifest absence fails closed',t=>{const f=fixture(t);fs.unlinkSync(path.join(f.ext,'manifest.json'));assert.throws(()=>inspect(f.root),/Manifesto/);});
