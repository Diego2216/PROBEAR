/* Public observation only. Separate from the original single-market Shadow feed. */
(function(root){
'use strict';
const $=id=>document.getElementById(id),M=root.ProBearMarkets;
let state=M.create(),observed=null,socket=null,connected=false,openedAt=0,desired=false,timer=null,retries=0,lastPing=0,sequence=0;
const timeline=[];const log=(type,details={})=>{timeline.push({at:new Date().toISOString(),type,...details});if(timeline.length>500)timeline.shift();};
function capture(snapshot){
 const age=Date.now()-Date.parse(snapshot?.observedAt);const next=Number.isFinite(age)&&age>=0&&age<=4000?M.context(snapshot):null,old=observed;
 if(!next){if(old)log('observer_unavailable');observed=null;render();return;}
 const at=performance.now(),changes=M.change(old,next);
 if(changes.length)log('context_change',{changes});
 if(!old||JSON.stringify(old.data.rows)!==JSON.stringify(next.data.rows))log('market_cards',{rows:next.data.rows});
 observed={...next,at};render();
}
function stop(reason='manual'){
 desired=false;if(timer!==null){clearTimeout(timer);timer=null;}
 const old=socket;socket=null;connected=false;if(old)try{old.close();}catch{}
 state=M.create();log('feed_stopped',{reason});render();
}
function retry(reason){
 const old=socket;socket=null;connected=false;if(old)try{old.close();}catch{}
 state=M.create();log('feed_interrupted',{reason});
 if(desired&&timer===null){const delay=ProBear.retryDelay(++retries,Math.random());if(delay===null)desired=false;else timer=setTimeout(()=>{timer=null;if(desired)open();},delay);}
 render();
}
function open(){
 if(!desired||socket)return;let ws;
 try{ws=new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');}catch{retry('constructor');return;}
 socket=ws;openedAt=performance.now();lastPing=openedAt;const requested=new Map();
 ws.onopen=()=>{if(socket!==ws)return;connected=true;log('feed_open');try{for(const symbol of M.symbols){const id=++sequence;requested.set(id,symbol);ws.send(JSON.stringify({ticks:symbol,subscribe:1,req_id:id}));}}catch{retry('subscribe');}render();};
 ws.onmessage=e=>{if(socket!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}
 if(m.error){const symbol=requested.get(m.req_id);if(symbol){state[symbol].error='subscription_error';log('subscription_error',{symbol});}render();return;}
 if(m.msg_type!=='tick'||!m.tick)return;
 const symbol=m.tick.symbol;if(!M.symbols.includes(symbol))return;
 if(m.req_id!=null&&requested.get(m.req_id)!==symbol)return;
 if(M.accept(state,m.tick,performance.now(),ProBear))render();
 };
 ws.onerror=()=>{if(socket===ws)retry('socket_error');};ws.onclose=()=>{if(socket===ws)retry('socket_closed');};
}
function start(){if(desired)return;retries=0;desired=true;state=M.create();open();render();}
function cell(tr,value){const td=document.createElement('td');td.textContent=value??'—';tr.append(td);}
function render(){
 if(!$('multiRows'))return;
 const v=M.view(state,observed,performance.now(),connected);
 $('multiState').textContent=connected?'Feed público aberto':desired?'Conectando / reconectando':'Feed independente desligado';
 $('multiFocus').textContent='Foco candidato: '+(v.focus??'—')+' · Fonte: '+v.focusSource+' · Gate observado: '+(v.gate??'—');
 $('multiStart').disabled=desired;$('multiStop').disabled=!desired;
 const rows=document.createDocumentFragment();
 for(const x of v.rows){const tr=document.createElement('tr');cell(tr,x.symbol);cell(tr,x.observerQuote);cell(tr,x.cardScore);cell(tr,x.rank);cell(tr,x.rankScore);cell(tr,x.publicQuote);cell(tr,x.digit);cell(tr,x.feedStatus);cell(tr,x.historyN);rows.append(tr);}
 $('multiRows').replaceChildren(rows);
 const selected=v.rows.find(x=>x.symbol===$('multiSymbol').value);$('multiDistribution').textContent=JSON.stringify(selected?.distributions??[],null,2);
 $('multiTimeline').textContent=JSON.stringify(timeline.slice(-12),null,2);
}
$('multiStart').onclick=start;$('multiStop').onclick=()=>stop();$('multiSymbol').onchange=render;
$('multiExport').onclick=()=>{const data={scope:'observational-only',externalExecution:false,overview:M.view(state,observed,performance.now(),connected),timeline:timeline.slice()};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='probear-multi-market.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
setInterval(()=>{const now=performance.now();if(socket){if(!connected&&now-openedAt>10000){retry('connection_timeout');return;}if(connected){const ticks=Object.values(state).map(x=>x.tick?.receivedAt??openedAt);if(now-Math.max(...ticks)>15000){retry('no_ticks');return;}if(now-lastPing>=30000){lastPing=now;try{socket.send(JSON.stringify({ping:1}));}catch{retry('ping_send');return;}}}}render();},1000);
$('labEmergency').addEventListener('click',()=>stop('emergency'));root.ProBearMultiUI={capture,stop};render();
})(globalThis);
