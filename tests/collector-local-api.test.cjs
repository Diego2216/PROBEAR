'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {parseImport,createLocalApi}=require('../collector/local-api.cjs');
const {symbols}=require('../collector/telemetry.cjs');
const token='a'.repeat(64),t=1700000000000;
const sample=()=>({schema:1,source:'manual',capturedAt:t,rows:symbols.map(symbol=>({symbol,displayedScore:null}))});
test('import accepts JSON and rejects invalid or oversized input',()=>{assert.deepEqual(parseImport(JSON.stringify(sample())),sample());assert.throws(()=>parseImport('{'));assert.throws(()=>parseImport(' '.repeat(8193)));});
test('explicit token required',()=>assert.throws(()=>createLocalApi({token:'short'})));
test('loopback API lifecycle and bounded observational routes',async()=>{
 const api=createLocalApi({token,clock:()=>t});const addr=await api.start();
 try{
  assert.equal(addr.address,'127.0.0.1');const base='http://127.0.0.1:'+addr.port;
  const call=(path,options={})=>fetch(base+path,{...options,headers:{authorization:'Bearer '+token,...options.headers}});
  const post=(body,headers={})=>call('/observations',{method:'POST',headers:{'content-type':'application/json',...headers},body});
  assert.equal((await fetch(base+'/status')).status,401);
  assert.equal((await call('/status',{headers:{origin:'https://example.invalid'}})).status,403);
  assert.equal((await call('/status')).status,200);
  assert.equal((await post('{}',{'content-type':'text/plain'})).status,415);
  assert.equal((await post(' '.repeat(8193))).status,413);
  assert.equal((await post('{')).status,400);
  assert.equal((await post(JSON.stringify({...sample(),extra:'not allowed'}))).status,400);
  const accepted=await post(JSON.stringify(sample()));assert.equal(accepted.status,201);assert.equal((await accepted.json()).scope,'observational-only');
  assert.equal((await post(JSON.stringify(sample()))).status,400);
  const history=await (await call('/history')).json();assert.equal(history.length,1);
  const status=await (await call('/status')).json();assert.equal(status.externalExecution,false);assert.equal(status.persistence,'memory-only');
  assert.equal((await call('/unknown')).status,404);
 }finally{await api.stop();}
});
