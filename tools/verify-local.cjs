#!/usr/bin/env node
'use strict';
// Zero-cost, offline verification. Run from any directory: node tools/verify-local.cjs
// Requires an existing Node.js installation (22+); no npm install, network or cloud.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const ext=path.join(root,'extension');
const tests=fs.readdirSync(path.join(root,'tests'),{withFileTypes:true})
 .filter(e=>e.isFile()&&e.name.endsWith('.test.cjs'))
 .map(e=>path.join(root,'tests',e.name)).sort();
const files=fs.readdirSync(ext,{withFileTypes:true})
 .filter(e=>e.isFile()&&e.name.endsWith('.js'))
 .map(e=>path.join(ext,e.name)).sort();
function run(args){
 const result=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit',timeout:120000});
 if(result.error||result.status!==0){if(result.error)console.error(result.error.message);return false;}
 return true;
}
function main(){
 if(Number(process.versions.node.split('.')[0])<22)throw Error('Node.js 22+ required; no automatic installation.');
 if(!tests.length||!files.length)throw Error('Test or extension files missing.');
 const report=require('./diagnose-local.cjs').inspect(root);
 if(report.passed!==report.total)throw Error('Static diagnostic failed: '+report.checks.filter(x=>!x.ok).map(x=>x.name).join(', '));
 console.log('Static diagnostic: '+report.passed+'/'+report.total);
 const manifest=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'),'utf8'));
 const html=fs.readFileSync(path.join(ext,'dashboard.html'),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 if(new Set(ids).size!==ids.length)throw Error('Duplicate dashboard IDs.');
 const scripts=[...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]);
 for(const name of [...scripts,manifest.background?.service_worker,...(manifest.content_scripts||[]).flatMap(c=>c.js||[])]){
  if(!name||!files.includes(path.join(ext,name)))throw Error('Missing or nonlocal extension script: '+name);
 }
 console.log('PROBEAR '+manifest.version+' | '+files.length+' JS files | '+tests.length+' test suites');
 for(const file of files)if(!run(['--check',file]))throw Error('Syntax check failed: '+path.basename(file));
 if(!run(['--test',...tests]))throw Error('Native test suite failed.');
 console.log('PASS: local static and native unit tests. Browser and live-feed homologation remain separate.');
}
try{main();}catch(e){console.error('FAIL: '+e.message);process.exitCode=1;}
