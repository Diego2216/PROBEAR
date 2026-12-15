'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const {createLocalApi}=require('../collector/local-api.cjs'),R=require('../collector/visual-review.js');
const token='c'.repeat(64),t=1700000000000;
test('reviewed visual JSON crosses authenticated local boundary without image',async()=>{
 const api=createLocalApi({token,clock:()=>t});const {port}=await api.start();
 try{
  const base='http://127.0.0.1:'+port,headers={authorization:'Bearer '+token,'content-type':'application/json'};
  const value=R.build(['','','','','','',''],t,true,t);
  const response=await fetch(base+'/observations',{method:'POST',headers,body:JSON.stringify(value)});assert.equal(response.status,201);
  const data=await response.json();assert.equal(data.source,'manual');assert.ok(data.rows.every(r=>r.displayedScore===null));assert.equal(Object.hasOwn(data,'image'),false);
  const history=await (await fetch(base+'/history',{headers})).json();assert.equal(history.length,1);
 }finally{await api.stop();}
});
test('wrong host, bad token and oversized chunked import leave history empty',async()=>{
 const api=createLocalApi({token,clock:()=>t});const {port}=await api.start();
 const request=(headers,chunks=[])=>new Promise((resolve,reject)=>{const req=http.request({hostname:'127.0.0.1',port,path:'/observations',method:'POST',headers},res=>{res.resume();res.on('end',()=>resolve(res.statusCode));});req.on('error',reject);for(const chunk of chunks)req.write(chunk);req.end();});
 const auth={authorization:'Bearer '+token,'content-type':'application/json'};
 try{
  assert.equal(await request({...auth,host:'example.invalid'},['{}']),403);
  assert.equal(await request({...auth,authorization:'Bearer '+'d'.repeat(64)},['{}']),401);
  assert.equal(await request({...auth,'transfer-encoding':'chunked'},[' '.repeat(4096),' '.repeat(4097)]),413);
  const history=await (await fetch('http://127.0.0.1:'+port+'/history',{headers:auth})).json();assert.equal(history.length,0);
 }finally{await api.stop();}
});
