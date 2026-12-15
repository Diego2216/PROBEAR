'use strict';
// Offline observational telemetry. No external calls, credentials or trading controls.
const symbols=Object.freeze(['R_100','R_75','R_50','R_25','R_10','RDBEAR','RDBULL']);
const sources=['manual','visual-ocr','authorized-import'];
const own=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k));
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const copy=v=>JSON.parse(JSON.stringify(v));
function normalize(value,now=Date.now()){
 if(!Number.isSafeInteger(now)||!own(value,['schema','source','capturedAt','rows'])||value.schema!==1||!sources.includes(value.source))throw Error('invalid envelope');
 if(!Number.isSafeInteger(value.capturedAt)||value.capturedAt<=0||value.capturedAt>now||now-value.capturedAt>60000)throw Error('invalid capture time');
 if(!Array.isArray(value.rows)||value.rows.length!==symbols.length)throw Error('invalid rows');
 const seen=new Set();
 const rows=value.rows.map(row=>{
  if(!own(row,['symbol','displayedScore'])||!symbols.includes(row.symbol)||seen.has(row.symbol))throw Error('invalid market');
  seen.add(row.symbol);
  if(row.displayedScore!==null&&!integer(row.displayedScore,0,100))throw Error('invalid score');
  return {symbol:row.symbol,displayedScore:row.displayedScore};
 }).sort((a,b)=>symbols.indexOf(a.symbol)-symbols.indexOf(b.symbol));
 if(seen.size!==symbols.length)throw Error('missing market');
 return {schema:1,scope:'observational-only',source:value.source,capturedAt:value.capturedAt,receivedAt:now,rows};
}
function createStore({limit=100}={}){
 if(!integer(limit,1,1000))throw Error('invalid limit');
 const history=[];const newest=new Map();
 return Object.freeze({
  ingest(value,now=Date.now()){
   const event=normalize(value,now);
   if(event.capturedAt<=(newest.get(event.source)??0))throw Error('duplicate or out of order');
   newest.set(event.source,event.capturedAt);history.push(event);if(history.length>limit)history.shift();
   return copy(event);
  },
  history(){return copy(history);},
  status(){return {scope:'observational-only',stored:history.length,limit,persistence:'memory-only',externalExecution:false};}
 });
}
module.exports={symbols,normalize,createStore};
