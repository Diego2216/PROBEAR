'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const suites=['collector-telemetry.test.cjs','collector-local-api.test.cjs','collector-sqlite.test.cjs','collector-integration.test.cjs','collector-visual-review.test.cjs','collector-boundary.test.cjs','collector-offline-tools.test.cjs','collector-visual-tools.test.cjs'];
function diagnose(root=path.resolve(__dirname,'..')){
 const checks=[];const check=(name,fn)=>{try{checks.push({name,ok:fn()===true});}catch{checks.push({name,ok:false});}};
 check('node22+',()=>Number(process.versions.node.split('.')[0])>=22);
 check('sqlite available',()=>typeof require('node:sqlite').DatabaseSync==='function');
 check('visual resources present',()=>['visual-review.html','visual-review.css','visual-review.js','visual-ui.js','visual-tools.js'].every(f=>fs.lstatSync(path.join(root,'collector',f)).isFile()));
 check('visual network disabled by declared CSP',()=>fs.readFileSync(path.join(root,'collector','visual-review.html'),'utf8').includes("connect-src 'none'"));
 check('collector suites present',()=>suites.every(f=>fs.lstatSync(path.join(root,'tests',f)).isFile()));
 const ready=checks.every(c=>c.ok);let tests={status:'skipped',exitCode:null};
 if(ready){const result=spawnSync(process.execPath,['--test',...suites.map(f=>path.join(root,'tests',f))],{encoding:'utf8',timeout:30000,maxBuffer:1024*1024});tests={status:result.error?'error':result.status===0?'passed':'failed',exitCode:result.status};}
 const ocr=spawnSync('tesseract',['--version'],{encoding:'utf8',timeout:5000,maxBuffer:65536,windowsHide:true});
 return {scope:'collector-only',checks,tests,ocrEngineAvailable:!ocr.error&&ocr.status===0,ocrRealScreenVerified:false,browserVerified:false,liveBearVerified:false,externalExecution:false,ok:ready&&tests.status==='passed'};
}
if(require.main===module){const result=diagnose();console.log(JSON.stringify(result,null,2));process.exitCode=result.ok?0:1;}
module.exports={diagnose};
