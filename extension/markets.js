(function(root){
'use strict';
const symbols=['R_100','R_75','R_50','R_25','R_10','RDBEAR','RDBULL'];
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function create(){return Object.fromEntries(symbols.map(symbol=>[symbol,{symbol,tick:null,digits:[],error:null}]));}
function accept(state,tick,receivedAt,core){
 if(!tick||!symbols.includes(tick.symbol)||!Number.isFinite(receivedAt)||receivedAt<0||!Number.isFinite(tick.epoch)||tick.epoch<=0||typeof tick.quote!=='number'||!Number.isFinite(tick.quote)||!integer(tick.pip_size,0,12))return false;
 const row=state[tick.symbol];if(!row||row.tick&&tick.epoch<=row.tick.epoch)return false;
 const digit=core.digit(tick.quote,tick.pip_size);if(!integer(digit,0,9))return false;
 row.tick={quote:tick.quote.toFixed(tick.pip_size),digit,epoch:tick.epoch,receivedAt};row.digits.push(digit);if(row.digits.length>100)row.digits.shift();row.error=null;return true;
}
function distributions(digits){return [10,25,50,100].map(window=>{const data=digits.slice(-window),counts=Array(10).fill(0);for(const d of data)counts[d]++;return {window,n:data.length,counts};});}
function view(state,observed,now,connected){
 const age=observed?now-observed.at:Infinity;const fresh=Number.isFinite(age)&&age>=0&&age<=4000;
 return {scope:'observational-only',observerFresh:fresh,focus:fresh?observed.data.focus:null,focusSource:fresh?observed.data.focusSource:'unknown',gate:fresh?observed.gate:null,rows:symbols.map(symbol=>{
 const s=state[symbol],o=fresh?observed.data.rows.find(x=>x.symbol===symbol):null;
 const tickAge=s.tick?now-s.tick.receivedAt:Infinity,valid=connected&&tickAge>=0&&tickAge<=5000&&!s.error;
 return {symbol,observerQuote:o?.quote??null,cardScore:o?.cardScore??null,rank:o?.rank??null,rankScore:o?.rankScore??null,source:o?.source??'unknown',publicQuote:valid?s.tick.quote:null,digit:valid?s.tick.digit:null,feedStatus:!connected?'offline':s.error?'error':valid?'current':s.tick?'stale':'waiting',historyN:s.digits.length,distributions:distributions(s.digits)};
 }),externalExecution:false};
}
function context(snapshot){
 const data=snapshot?.multiMarket;
 if(!data||data.scope!=='observational-candidates-only'||!Array.isArray(data.rows)||data.rows.length!==7||new Set(data.rows.map(r=>r?.symbol)).size!==7||data.rows.some(r=>!symbols.includes(r?.symbol)))return null;
 const rows=data.rows.map(r=>({symbol:r.symbol,quote:typeof r.quote==='string'&&/^\d+(?:\.\d+)?$/.test(r.quote)?r.quote:null,cardScore:integer(r.cardScore,0,100)?r.cardScore:null,rank:integer(r.rank,1,7)?r.rank:null,rankScore:integer(r.rankScore,0,100)?r.rankScore:null,source:r.source==='card-text-candidate'?'card-text-candidate':'unknown'}));
 return {data:{focus:symbols.includes(data.focus)?data.focus:null,focusSource:['reader','css-candidate','conflict'].includes(data.focusSource)?data.focusSource:'unknown',rows},gate:['open_label','blocked_label','collecting_label'].includes(snapshot.entryGate)?snapshot.entryGate:null,strategy:['over','under','differ','combo'].includes(snapshot.strategy)?snapshot.strategy:null,barrier:integer(snapshot.barrier,0,9)?snapshot.barrier:null};
}
function change(before,after){
 const fields=['focus','focusSource','gate','strategy','barrier'];
 const a=before?{...before,...before.data}:null,b=after?{...after,...after.data}:null;
 return fields.filter(k=>(a?.[k]??null)!==(b?.[k]??null)).map(k=>({field:k,from:a?.[k]??null,to:b?.[k]??null}));
}
const api={symbols,create,accept,distributions,view,context,change};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearMarkets=api;
})(globalThis);
