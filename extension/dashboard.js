'use strict';
const $=id=>document.getElementById(id);
let preferredTab=Number(new URLSearchParams(location.search).get('tab'));
let watch=null,socket=null,history=[],lastSnapshot=null,latest=null,pending=null,seq=0,digits=[],lastCapture='',busy=false,captureGeneration=0;
const key='probear-audit-v1';
let recentTicks=[];
let wantsFeed=false,retryTimer=null,retryCount=0,lastPingAt=0,pingId=0,pingPending=null;
let feedOpenedAt=0,lastTickAt=0,lastObserverAt=0,feedState='disconnected',lastFeedEvent='',lastFeedEventAt=0;
const show=(id,text)=>$(id).textContent=text;
function feedEvent(state,code=null){feedState=state;const fingerprint=state+':'+code;const now=Date.now();if(fingerprint===lastFeedEvent&&now-lastFeedEventAt<15000)return;lastFeedEvent=fingerprint;lastFeedEventAt=now;add({type:'feed_state',state,code,symbol:$('symbol').value});}
function checkContext(snap){const fields=ProBear.contextDifference(snap,{symbol:$('symbol').value,kind:$('kind').value,barrier:$('barrier').value===''?null:Number($('barrier').value)});show('contextStatus',fields.length?'Divergência: '+fields.join(', ')+' — confira as seleções.':snap?'Sem divergência conhecida (CSS é inferência).':'Sem leitura para comparar');if(fields.length)ProBearLab.invalidate('Divergência de configuração observada');return fields.length===0;}
function notifyMulti(snap){try{globalThis.ProBearMultiUI?.capture(snap);}catch(e){console.warn('Multi-Market visual capture unavailable');}}
function clearObserver(reason){notifyMulti(null);lastSnapshot=null;lastObserverAt=0;lastCapture='';checkContext(null);$('observed').replaceChildren();$('marketQuotes').replaceChildren();show('visionQuality','Vision: sem leitura válida');show('visionDetailsText','Sem leitura válida');show('observerStatus',reason);}
function render(){show('count',history.length+' registros');show('history',JSON.stringify(history.slice(-12).reverse(),null,2));}
let writes=Promise.resolve();
function save(){const copy=history.slice();writes=writes.catch(()=>{}).then(()=>chrome.storage.local.set({[key]:copy})).catch(()=>show('count','Falha ao salvar localmente'));}
function add(event){history.push({at:new Date().toISOString(),...event});history=history.slice(-500);save();render();}
async function resolveTab(){
 const available=await chrome.tabs.query({url:['https://bearbotpro.com.br/*','https://www.bearbotpro.com.br/*']});
 const result=ProBearTabs.choose(available,preferredTab);
 const select=$('bearTab');select.replaceChildren();
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=result.tabs.length?'Selecione uma aba':'Nenhuma aba Bear Bot disponível';select.append(placeholder);
 for(const t of result.tabs){const o=document.createElement('option');o.value=String(t.id);o.textContent='Bear Bot • aba '+t.id;select.append(o);}
 select.value=result.id===null?'':String(result.id);
 if(result.id===null)throw Error(result.tabs.length?'Mais de uma aba Bear Bot aberta. Selecione a aba desejada.':'Abra o Bear Bot Pro e faça login.');
 return result.id;
}
$('bearTab').onchange=()=>{captureGeneration++;ProBearLab.invalidate('Aba observada alterada');preferredTab=Number($('bearTab').value);lastSnapshot=null;lastCapture='';notifyMulti(null);capture();};
async function capture(){
 if(busy)return;busy=true;const generation=captureGeneration;
 try{
  const tab=await resolveTab();if(generation!==captureGeneration)return;
  const snap=await ProBearRecovery.read(chrome,tab,ProBearTabs.isBear);if(generation!==captureGeneration)return;
  if(!snap)throw Error('Sem resposta do leitor. Recarregue a página Bear Bot.');
  if(snap.version===null&&snap.score===null&&snap.buttons.length===0)throw Error('Abra o módulo Ultra ou Differ na aba selecionada.');
  lastSnapshot=snap;lastObserverAt=Date.parse(snap.observedAt);notifyMulti(snap);if(checkContext(snap)&&watch)ProBearLab.observe(snap,latest,recentTicks);show('observerStatus','Leitura recebida às '+new Date(snap.observedAt).toLocaleTimeString()+' • dados heurísticos');
  const target=$('observed');target.replaceChildren();
  for(const [k,v] of Object.entries(snap)){if(['observedAt','visionDiagnostic','visionQuality','quotes','visualSelection','metricCandidates','multiMarket'].includes(k))continue;const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=({pressure:'Pressão de Perdedores',pattern:'Força do Padrão A→B',virtualLoss:'Progresso Loss Virtual',cross:'Sincronia Cross-Market'})[k]||k;dd.textContent=['pressure','pattern','virtualLoss','cross'].includes(k)?ProBear.metricDisplayText(snap.metricCandidates?.[k],v):v===null?(snap.visualSelection?.[k]!=null?String(snap.visualSelection[k])+' (candidato CSS)':'Não identificado'):Array.isArray(v)?v.map(b=>b.label+(b.disabled?' (inativo)':'')).join(', ')||'Nenhum':typeof v==='object'?JSON.stringify(v):String(v);target.append(dt,dd);}
  show('visionQuality',snap.visionQuality?'Vision: '+snap.visionQuality.identified+'/'+snap.visionQuality.total+' confirmados pelo leitor • '+(snap.visionQuality.visualCandidates||0)+' CSS • '+(snap.visionQuality.metricCandidates||0)+' percentuais candidatos':'Vision: leitor anterior; recarregue Bear Bot');
  const quoteBox=$('marketQuotes');quoteBox.replaceChildren();for(const [symbol,quote] of Object.entries(snap.quotes||{})){const x=document.createElement('span');x.textContent=symbol+' · '+(quote??'—');quoteBox.append(x);}
  show('visionDetailsText',JSON.stringify(snap.visionDiagnostic||{status:'Leitor anterior ou sem diagnóstico'},null,2));
  const fingerprint=JSON.stringify({tab,...snap,observedAt:undefined,visionDiagnostic:undefined});if(fingerprint!==lastCapture){lastCapture=fingerprint;add({type:'bear_snapshot',data:snap});}
 }catch(e){if(generation!==captureGeneration)return;ProBearLab.invalidate('Observer indisponível');clearObserver(String(e.message||e));}finally{busy=false;}
}
$('capture').onclick=capture;
$('visionExport').onclick=()=>{const data=history.filter(e=>e.type==='bear_snapshot'&&e.data?.visionDiagnostic).slice(-100).map(e=>({at:e.at,version:e.data.version,quality:e.data.visionQuality,diagnostic:e.data.visionDiagnostic}));const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='probear-vision.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('watch').onclick=()=>{if(watch){captureGeneration++;ProBearLab.invalidate('Observer pausado');notifyMulti(null);clearInterval(watch);watch=null;show('watch','Iniciar observação (1s)');show('observerStatus','Observação parada — última leitura histórica');}else{capture();watch=setInterval(capture,1000);show('watch','Parar observação');}};
function resetFeed(){ProBearLab.invalidate('Feed interrompido ou alterado');recentTicks=[];latest=null;digits=[];show('tick','Sem dados');$('digits').replaceChildren();if(pending){add({type:'paper_cancelled',reason:'feed interrupted',data:pending});pending=null;show('paperStatus','Observação cancelada por interrupção.');}}
function closeSocket(){const old=socket;socket=null;feedOpenedAt=0;lastTickAt=0;lastPingAt=0;pingPending=null;if(old)try{old.close();}catch{}resetFeed();}
function disconnect(reason='manual'){wantsFeed=false;if(retryTimer!==null){clearTimeout(retryTimer);retryTimer=null;}closeSocket();show('feedStatus','Desconectado');feedEvent(reason);}
function scheduleRetry(reason,code=null){closeSocket();feedEvent(reason,code);if(!wantsFeed||retryTimer!==null)return;const delay=ProBear.retryDelay(++retryCount,Math.random());if(delay===null){wantsFeed=false;feedEvent('retry_limit');show('feedStatus','Limite de 5 reconexões atingido — conecte manualmente.');return;}show('feedStatus','Reconexão '+retryCount+'/5 em '+Math.ceil(delay/1000)+'s • '+reason);add({type:'feed_retry',attempt:retryCount,delayMs:delay,reason,code});retryTimer=setTimeout(()=>{retryTimer=null;if(wantsFeed)openPublicFeed();},delay);}
function connect(){disconnect('reconnect_requested');wantsFeed=true;retryCount=0;openPublicFeed();}
function openPublicFeed(){
 if(!wantsFeed||socket)return;const symbol=$('symbol').value;
 let ws;try{ws=new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');}catch{scheduleRetry('socket_constructor_error');return;}socket=ws;feedOpenedAt=performance.now();lastTickAt=0;
 show('feedStatus','Conectando '+symbol+'...');feedEvent('connecting');
 ws.onopen=()=>{if(socket!==ws)return;show('feedStatus','WebSocket aberto; aguardando ticks');feedEvent('socket_open');lastPingAt=performance.now();try{ws.send(JSON.stringify({ticks:symbol,subscribe:1}));}catch{scheduleRetry('subscribe_send_error');}};
 ws.onmessage=e=>{
  if(socket!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}
  if(m.error){const code=typeof m.error.code==='string'&&/^[a-zA-Z0-9_]{1,60}$/.test(m.error.code)?m.error.code:null;disconnect('api_error');feedEvent('api_error',code);show('feedStatus','Erro da API — '+(code||'código indisponível'));return;}
  if(m.msg_type==='ping'){if(pingPending&&ProBear.isPong(m,pingPending.id)){const elapsed=ProBearIntelligence.elapsedMs(pingPending.at,performance.now());add({type:'feed_pong',id:pingPending.id,roundTripMs:elapsed,clock:'monotonic'});$('feedStatus').title='Ping: '+(elapsed===null?'indisponível':elapsed+' ms')+' · reconexões: '+retryCount+'/5';pingPending=null;}return;}
  const t=m.tick;if(!t||t.symbol!==symbol)return;
  const precision=t.pip_size;const d=ProBear.digit(t.quote,precision);
  if(d===null){resetFeed();show('feedStatus','Tick recebido; precisão decimal não informada ou inválida');return;}
  if(!Number.isFinite(t.epoch)||(latest&&t.epoch<=latest.epoch))return;
  lastTickAt=performance.now();if(feedState!=='receiving')feedEvent('receiving');seq++;latest={symbol,quote:t.quote,precision,digit:d,epoch:t.epoch,receivedAt:Date.now(),seq};recentTicks.push(latest);recentTicks=recentTicks.slice(-50);ProBearLab.tick(latest);digits.push(d);digits=digits.slice(-25);
  show('feedStatus','Tick válido • '+symbol);show('tick',Number(t.quote).toFixed(Number(precision))+' | dígito '+d);
  $('digits').replaceChildren(...digits.map(n=>{const s=document.createElement('span');s.textContent=n;return s;}));
  if(pending&&pending.symbol===symbol&&seq>pending.afterSeq){
   const result=ProBear.outcome(pending.kind,pending.barrier,d);add({type:'paper_result',data:{...pending,exit:latest,result}});pending=null;show('paperStatus','Observação concluída: '+result+' (virtual).');
  }
 };
 ws.onerror=()=>{if(socket===ws)scheduleRetry('socket_error');};
 ws.onclose=e=>{if(socket===ws)scheduleRetry('socket_closed',Number.isInteger(e.code)?e.code:null);};
}
setInterval(()=>{const now=Date.now(),mono=performance.now();const status=ProBear.freshness(now,lastObserverAt,3000);show('dataFreshness','Observer: '+(!watch?'manual/parado':status==='fresh'?'atual':status==='stale'?'desatualizado':'sem leitura')+' · Feed: '+(!socket?'offline':ProBear.freshness(mono,lastTickAt,5000)==='fresh'?'atual':'aguardando/desatualizado'));if(watch&&status==='stale'){ProBearLab.invalidate('Observer desatualizado');clearObserver('Leitura expirada — aguardando nova captura');}if(!socket)return;const age=mono-(lastTickAt||feedOpenedAt);if(age>10000){scheduleRetry('watchdog_timeout');return;}if(socket.readyState!==WebSocket.OPEN)return;if(pingPending&&mono-pingPending.at>15000){scheduleRetry('ping_timeout');return;}if(!pingPending&&mono-lastPingAt>=30000){const timing=ProBear.pingTiming(mono,lastPingAt);lastPingAt=mono;pingPending={id:++pingId,at:mono};add({type:'feed_ping',id:pingId,...timing,clock:'monotonic',visibility:document.visibilityState==='hidden'?'hidden':'visible'});try{socket.send(JSON.stringify({ping:1,req_id:pingId}));}catch{scheduleRetry('ping_send_error');}}},1000);
$('connect').onclick=connect;$('disconnect').onclick=()=>disconnect();$('symbol').onchange=()=>{if(wantsFeed)connect();else resetFeed();checkContext(lastSnapshot);};for(const id of ['kind','barrier'])$(id).addEventListener('change',()=>checkContext(lastSnapshot));
$('paper').onclick=()=>{
 const barrier=Number($('barrier').value),kind=$('kind').value;
 if(pending){show('paperStatus','Já existe uma observação pendente.');return;}
 if(!latest||!socket||socket.readyState!==WebSocket.OPEN||Date.now()-latest.receivedAt>10000){show('paperStatus','Feed sem tick válido recente.');return;}
 if($('barrier').value===''||ProBear.outcome(kind,barrier,0)===null){show('paperStatus','Barreira inválida.');return;}
 pending={symbol:latest.symbol,kind,barrier,afterSeq:seq,entry:latest,bear:lastSnapshot&&Date.now()-Date.parse(lastSnapshot.observedAt)<5000?lastSnapshot:null};
 add({type:'paper_start',data:pending});show('paperStatus','Aguardando próximo tick válido.');
};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(history,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='probear-audit.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$('clear').onclick=()=>{if(confirm('Excluir o histórico local?')){pending=null;history=[];lastCapture='';save();render();show('paperStatus','Histórico limpo.');}};
(async()=>{try{const data=await chrome.storage.local.get(key);history=Array.isArray(data[key])?data[key].slice(-500):[];render();}catch{show('count','Falha ao carregar histórico');}capture();})();

$('replayFile').addEventListener('change',async()=>{
 const file=$('replayFile').files?.[0];if(!file)return;
 $('replayFile').disabled=true;show('replayResult','Validando arquivo local...');show('reviewResult','Validando...');show('cohortResult','Validando...');
 try{
  if(file.size>64*1024*1024)throw Error('Arquivo acima de 64 MiB');
  const data=JSON.parse(await file.text());
  const result=ProBearIntelligence.offlineReplay(data,ProBear,ProBearShadow);
  show('replayResult',JSON.stringify(result,null,2));
 releaseReplay=result;renderRelease();
  show('reviewResult',JSON.stringify(ProBearReview.review(data,ProBear,ProBearShadow,ProBearIntelligence),null,2));
  show('cohortResult',JSON.stringify(ProBearResearch.review(data,ProBear,ProBearShadow,ProBearIntelligence),null,2));
 }catch{releaseReplay=null;renderRelease();show('replayResult','Arquivo inválido, acima do limite ou incompatível. Use um JSON exportado pelo Shadow.');show('reviewResult','Análise indisponível.');show('cohortResult','Coortes indisponíveis.');}
 finally{$('replayFile').value='';$('replayFile').disabled=false;}
});

$('mockCheck').onclick=()=>{releaseLocal=ProBearReview.selfCheck();show('mockResult',JSON.stringify(releaseLocal,null,2));renderRelease();};

let releaseReplay=null,releaseAudit=null,releaseLocal=null;
function renderRelease(){show('releaseResult',JSON.stringify(ProBearRelease.checklist(releaseReplay,releaseAudit,releaseLocal),null,2));}
$('auditImport').addEventListener('change',async()=>{
 const file=$('auditImport').files?.[0];if(!file)return;
 $('auditImport').disabled=true;releaseAudit=null;renderRelease();
 try{if(file.size>32*1024*1024)throw Error('large');releaseAudit=ProBearRelease.auditReview(JSON.parse(await file.text()));show('auditReviewResult',JSON.stringify(releaseAudit,null,2));}
 catch{show('auditReviewResult','Auditoria inválida ou acima de 32 MiB.');}
 finally{$('auditImport').value='';$('auditImport').disabled=false;renderRelease();}
});
renderRelease();

$('scenarioCalculate').onclick=()=>{try{const values=['scenarioN','scenarioWins','scenarioStake','scenarioReturn'].map(id=>$(id).value.trim());if(values.some(x=>!x))throw Error('Preencha todos os campos');const [n,wins,stake,percent]=values.map(Number);show('scenarioResult',JSON.stringify(ProBearResearch.hypothetical({n,wins,stake,netReturn:percent/100}),null,2));}catch(e){show('scenarioResult',String(e.message||e));}};
