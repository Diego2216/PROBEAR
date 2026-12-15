'use strict';
// Local-only ingestion of explicitly supplied observational JSON. No external requests.
const http=require('node:http');
const {timingSafeEqual}=require('node:crypto');
const {createStore}=require('./telemetry.cjs');
const MAX=8192;
function parseImport(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>MAX)throw Error('invalid import size');
 return JSON.parse(text);
}
function createLocalApi({token,store=createStore(),clock=Date.now}={}){
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw Error('local token required');
 const expected=Buffer.from('Bearer '+token);
 const server=http.createServer({requestTimeout:5000,headersTimeout:5000,maxHeaderSize:8192},async(req,res)=>{
  function reply(status,data){res.writeHead(status,{'content-type':'application/json','cache-control':'no-store','x-content-type-options':'nosniff','connection':'close'});res.end(JSON.stringify(data));}
  const auth=Buffer.from(req.headers.authorization||'');
  if(auth.length!==expected.length||!timingSafeEqual(auth,expected)){reply(401,{error:'unauthorized'});return;}
  if(req.headers.origin||req.headers.host!=='127.0.0.1:'+server.address().port){reply(403,{error:'local clients only'});return;}
  if(req.method==='GET'&&req.url==='/status'){reply(200,store.status());return;}
  if(req.method==='GET'&&req.url==='/history'){reply(200,store.history());return;}
  if(req.method!=='POST'||req.url!=='/observations'){reply(404,{error:'not found'});return;}
  if(req.headers['content-type']!=='application/json'){reply(415,{error:'json required'});return;}
  if(Number(req.headers['content-length'])>MAX){reply(413,{error:'too large'});return;}
  let chunks=[],size=0;
  try{
   for await(const chunk of req){size+=chunk.length;if(size>MAX){reply(413,{error:'too large'});return;}chunks.push(chunk);}
   const value=parseImport(Buffer.concat(chunks).toString('utf8'));
   reply(201,store.ingest(value,clock()));
  }catch{if(!res.headersSent&&!res.destroyed)reply(400,{error:'invalid observation'});}
 });
 server.maxConnections=8;
 return {start(port=0){return new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve(server.address());});});},stop(){return new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}};
}
module.exports={parseImport,createLocalApi};
