'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createSqliteStore}=require('../collector/sqlite-store.cjs'),{symbols}=require('../collector/telemetry.cjs');
const t=1700000000000;
const sample=(time=t,source='manual')=>({schema:1,source,capturedAt:time,rows:symbols.map(symbol=>({symbol,displayedScore:null}))});
test('explicit database path and bounded retention required',()=>{assert.throws(()=>createSqliteStore());assert.throws(()=>createSqliteStore({filename:':memory:'}));assert.throws(()=>createSqliteStore({filename:'unused.db',limit:0}));});
test('local history and source watermarks survive restart and eviction',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'probear-db-'));let s;
 try{
  const filename=path.join(dir,'history.db');s=createSqliteStore({filename,limit:2});
  s.ingest(sample(),t);s.ingest(sample(t+1,'visual-ocr'),t+1);s.ingest(sample(t+2,'visual-ocr'),t+2);
  assert.equal(s.history().length,2);assert.equal(s.history()[0].source,'visual-ocr');s.close();s=null;
  s=createSqliteStore({filename,limit:2});assert.equal(s.history().length,2);assert.equal(s.status().persistence,'local-sqlite');
  assert.throws(()=>s.ingest(sample(),t+2));assert.throws(()=>s.ingest(sample(t+1,'visual-ocr'),t+2));
  assert.throws(()=>s.ingest({...sample(t+3),extra:'invalid'},t+3));assert.equal(s.history().length,2);
  s.ingest(sample(t+3),t+3);assert.equal(s.history().at(-1).capturedAt,t+3);assert.equal(s.history().length,2);
 }finally{if(s)s.close();fs.rmSync(dir,{recursive:true,force:true});}
});
