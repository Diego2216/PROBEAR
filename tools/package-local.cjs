#!/usr/bin/env node
'use strict';
// Creates a verified local release folder; never uploads, installs or invokes cloud services.
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),ext=path.join(root,'extension');
function main(){
 const manifest=JSON.parse(fs.readFileSync(path.join(ext,'manifest.json'),'utf8'));
 if(!/^\d+\.\d+\.\d+$/.test(manifest.version))throw Error('Unexpected version format');
 const entries=fs.readdirSync(ext,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));
 if(!entries.length||entries.some(e=>!e.isFile()||!(/^[a-z0-9-]+\.(?:js|html|css|json)$/i.test(e.name))))throw Error('Unexpected extension contents; review before packaging.');
 const target=path.join(root,'dist','PROBEAR-'+manifest.version);
 if(fs.existsSync(target))throw Error('Release already exists; preserve previous output or rename it manually.');
 const verified=spawnSync(process.execPath,[path.join(__dirname,'verify-local.cjs')],{cwd:root,stdio:'inherit',timeout:180000});
 if(verified.error||verified.status!==0)throw Error('Verification failed or could not run; package blocked.');
 const dist=path.dirname(target);fs.mkdirSync(dist,{recursive:true});
 if(fs.lstatSync(dist).isSymbolicLink())throw Error('Output directory must not be a symbolic link.');
 const temp=fs.mkdtempSync(path.join(dist,'.probear-'));
 try{
  const folder=path.join(temp,'extension');fs.mkdirSync(folder);
  const files=[];
  for(const e of entries){
   const data=fs.readFileSync(path.join(ext,e.name));
   fs.writeFileSync(path.join(folder,e.name),data,{flag:'wx'});
   files.push({path:'extension/'+e.name,bytes:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')});
  }
  fs.writeFileSync(path.join(temp,'checksums.json'),JSON.stringify({version:manifest.version,scope:'local-observational-release',nativeVerification:'passed',browserHomologation:'pending',files},null,2)+'\n',{flag:'wx'});
  if(fs.existsSync(target))throw Error('Release destination appeared during verification.');
  fs.renameSync(temp,target);
  console.log('Release folder: '+target+' | '+files.length+' files. Load extension/ manually in Opera GX.');
 }catch(e){fs.rmSync(temp,{recursive:true,force:true});throw e;}
}
try{main();}catch(e){console.error('PACKAGE BLOCKED: '+e.message);process.exitCode=1;}
