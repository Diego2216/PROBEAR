#!/usr/bin/env node
'use strict';
// Offline packaging: test first, compare source inventories, verify staged output.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {checkPackage}=require('./check-package.cjs');
function inventory(ext){
 if(!fs.lstatSync(ext).isDirectory())throw Error('Invalid extension directory');
 const entries=fs.readdirSync(ext,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));
 if(!entries.length||entries.some(e=>!e.isFile()||!(/^[a-z0-9-]+\.(?:js|html|css|json)$/i.test(e.name))))throw Error('Unexpected extension contents');
 return entries.map(e=>{const data=fs.readFileSync(path.join(ext,e.name));return {path:'extension/'+e.name,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')};});
}
function packageLocal(root){
 const ext=path.join(root,'extension'),before=inventory(ext);
 const manifest=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'),'utf8'));
 if(!/^\d+\.\d+\.\d+$/.test(manifest.version))throw Error('Unexpected version format');
 const dist=path.join(root,'dist'),target=path.join(dist,'PROBEAR-'+manifest.version);
 if(fs.existsSync(dist)&&!fs.lstatSync(dist).isDirectory())throw Error('Invalid output directory');
 if(fs.existsSync(target))throw Error('Release already exists');
 const verified=spawnSync(process.execPath,[path.join(root,'tools','verify-local.cjs')],{cwd:root,stdio:'inherit',timeout:180000});
 if(verified.error||verified.status!==0)throw Error('Verification failed or could not run; package blocked');
 if(JSON.stringify(before)!==JSON.stringify(inventory(ext)))throw Error('Source changed during verification');
 fs.mkdirSync(dist,{recursive:true});if(!fs.lstatSync(dist).isDirectory())throw Error('Invalid output directory');
 const temp=fs.mkdtempSync(path.join(dist,'.probear-'));
 try{
  const folder=path.join(temp,'extension');fs.mkdirSync(folder);
  for(const item of before){const name=item.path.slice(10);fs.copyFileSync(path.join(ext,name),path.join(folder,name),fs.constants.COPYFILE_EXCL);}
  fs.writeFileSync(path.join(temp,'checksums.json'),JSON.stringify({version:manifest.version,scope:'local-observational-release',nativeVerification:'passed',browserHomologation:'pending',files:before},null,2)+'\n',{flag:'wx'});
  checkPackage(temp);
  if(JSON.stringify(before)!==JSON.stringify(inventory(ext)))throw Error('Source changed during packaging');
  if(fs.existsSync(target))throw Error('Release destination appeared during verification');
  fs.renameSync(temp,target);
  return {target,files:before.length};
 }catch(e){fs.rmSync(temp,{recursive:true,force:true});throw e;}
}
if(require.main===module){try{const r=packageLocal(path.resolve(__dirname,'..'));console.log('Release folder: '+r.target+' | '+r.files+' files. Load extension/ manually in Opera GX.');}catch(e){console.error('PACKAGE BLOCKED: '+e.message);process.exitCode=1;}}
module.exports={packageLocal,inventory};
