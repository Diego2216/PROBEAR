'use strict';
// Explicit one-file import into a private local database. No external networking.
const fs=require('node:fs'),path=require('node:path');
const {parseImport}=require('./local-api.cjs'),{normalize}=require('./telemetry.cjs'),{createSqliteStore}=require('./sqlite-store.cjs');
function readBounded(filename){
 const fd=fs.openSync(filename,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));
 try{const s=fs.fstatSync(fd);if(!s.isFile()||s.size>8192)throw Error('invalid input file');const b=Buffer.alloc(8193);let n=0,k;while(n<b.length&&(k=fs.readSync(fd,b,n,b.length-n,null))>0)n+=k;if(n>8192)throw Error('invalid input size');return parseImport(b.subarray(0,n).toString('utf8'));}finally{fs.closeSync(fd);}
}
function importLocal(input,filename,now=Date.now()){
 const value=readBounded(input);normalize(value,now);
 const dir=path.dirname(path.resolve(filename));const parent=fs.lstatSync(dir);
 if(!parent.isDirectory()||parent.isSymbolicLink()||(process.platform!=='win32'&&(parent.mode&0o077)!==0))throw Error('private database directory required');
 try{const fd=fs.openSync(filename,'wx',0o600);fs.closeSync(fd);}catch(e){if(e.code!=='EEXIST')throw e;}
 const stat=fs.lstatSync(filename);if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||(process.platform!=='win32'&&(stat.mode&0o077)!==0))throw Error('private database file required');
 const store=createSqliteStore({filename});try{store.ingest(value,now);return {imported:1,...store.status(),windowsAclVerified:false};}finally{store.close();}
}
if(require.main===module){try{if(process.argv.length!==4)throw Error('usage');console.log(JSON.stringify(importLocal(process.argv[2],process.argv[3])));}catch{console.error('Import rejected: verify JSON, original timestamp, duplicate status and private database directory');process.exitCode=1;}}
module.exports={readBounded,importLocal};
