'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createSqliteStore}=require('../collector/sqlite-store.cjs'),{createLocalApi}=require('../collector/local-api.cjs'),{symbols}=require('../collector/telemetry.cjs');
test('authenticated local API persists validated observations across restart',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'probear-integration-')),filename=path.join(dir,'history.db');
 const t=1700000000000,token='b'.repeat(64),sample={schema:1,source:'authorized-import',capturedAt:t,rows:symbols.map(symbol=>({symbol,displayedScore:null}))};
 let store,api,base;
 const start=async()=>{store=createSqliteStore({filename});api=createLocalApi({token,store,clock:()=>t});base='http://127.0.0.1:'+(await api.start()).port;};
 const stop=async()=>{if(api){await api.stop();api=null;}if(store){store.close();store=null;}};
 const call=(route,opts={})=>fetch(base+route,{...opts,headers:{authorization:'Bearer '+token,...opts.headers}});
 const post=()=>call('/observations',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(sample)});
 try{
  await start();assert.equal((await post()).status,201);await stop();await start();
  assert.equal((await post()).status,400);const history=await (await call('/history')).json();assert.equal(history.length,1);assert.equal(history[0].capturedAt,t);
  const status=await (await call('/status')).json();assert.equal(status.persistence,'local-sqlite');assert.equal(status.externalExecution,false);
 }finally{await stop();fs.rmSync(dir,{recursive:true,force:true});}
});
