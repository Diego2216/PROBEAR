'use strict';
const $=id=>document.getElementById(id);
let preferredTab=Number(new URLSearchParams(location.search).get('tab'));
let watch=null,socket=null,history=[],lastSnapshot=null,latest=null,pending=null,seq=0,digits=[],lastCapture='',busy=false;
const key='probear-audit-v1';
let recentTicks=[];
let feedOpenedAt=0,lastTickAt=0;
const show=(id,text)=>$(id).textContent=text;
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
$('bearTab').onchange=()=>{ProBearLab.invalidate('Aba observada alterada');preferredTab=Number($('bearTab').value);lastSnapshot=null;lastCapture='';capture();};
async function capture(){
 if(busy)return;busy=true;
 try{
  const tab=await resolveTab();
  const snap=await ProBearRecovery.read(chrome,tab,ProBearTabs.isBear);
  if(!snap)throw Error('Sem resposta do leitor. Recarregue a página Bear Bot.');
  if(snap.version===null&&snap.score===null&&snap.buttons.length===0)throw Error('Abra o módulo Ultra ou Differ na aba selecionada.');
  lastSnapshot=snap;ProBearLab.observe(snap,latest,recentTicks);show('observerStatus','Leitura recebida às '+new Date(snap.observedAt).toLocaleTimeString()+' • dados heurísticos');
  const target=$('observed');target.replaceChildren();
  for(const [k,v] of Object.entries(snap)){if(['observedAt','visionDiagnostic','visionQuality','quotes','visualSelection'].includes(k))continue;const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v===null?(snap.visualSelection?.[k]!=null?String(snap.visualSelection[k])+' (candidato CSS)':'Não identificado'):Array.isArray(v)?v.map(b=>b.label+(b.disabled?' (inativo)':'')).join(', ')||'Nenhum':typeof v==='object'?JSON.stringify(v):String(v);target.append(dt,dd);}
  show('visionQuality',snap.visionQuality?'Vision: '+snap.visionQuality.identified+'/'+snap.visionQuality.total+' confirmados pelo leitor • '+(snap.visionQuality.visualCandidates||0)+' candidatos CSS':'Vision: leitor anterior; recarregue Bear Bot');
  const quoteBox=$('marketQuotes');quoteBox.replaceChildren();for(const [symbol,quote] of Object.entries(snap.quotes||{})){const x=document.createElement('span');x.textContent=symbol+' · '+(quote??'—');quoteBox.append(x);}
  show('visionDetailsText',JSON.stringify(snap.visionDiagnostic||{status:'Leitor anterior ou sem diagnóstico'},null,2));
  const fingerprint=JSON.stringify({tab,...snap,observedAt:undefined,visionDiagnostic:undefined});if(fingerprint!==lastCapture){lastCapture=fingerprint;add({type:'bear_snapshot',data:snap});}
 }catch(e){ProBearLab.invalidate('Observer indisponível');lastSnapshot=null;$('observed').replaceChildren();$('marketQuotes').replaceChildren();show('visionQuality','Vision: sem leitura válida');show('visionDetailsText','Sem leitura válida');show('observerStatus',String(e.message||e));}finally{busy=false;}
}
$('capture').onclick=capture;
$('visionExport').onclick=()=>{const data=history.filter(e=>e.type==='bear_snapshot'&&e.data?.visionDiagnostic).slice(-100).map(e=>({at:e.at,version:e.data.version,quality:e.data.visionQuality,diagnostic:e.data.visionDiagnostic}));const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='probear-vision.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('watch').onclick=()=>{if(watch){ProBearLab.invalidate('Observer pausado');clearInterval(watch);watch=null;show('watch','Iniciar observação (1s)');}else{capture();watch=setInterval(capture,1000);show('watch','Parar observação');}};
function resetFeed(){ProBearLab.invalidate('Feed interrompido ou alterado');recentTicks=[];latest=null;digits=[];show('tick','Sem dados');$('digits').replaceChildren();if(pending){add({type:'paper_cancelled',reason:'feed interrupted',data:pending});pending=null;show('paperStatus','Observação cancelada por interrupção.');}}
function disconnect(){const old=socket;socket=null;feedOpenedAt=0;lastTickAt=0;if(old)old.close();resetFeed();show('feedStatus','Desconectado');}
function connect(){
 disconnect();const symbol=$('symbol').value;
 const ws=new WebSocket('wss://api.derivws.com/trading/v1/options/ws/public');socket=ws;feedOpenedAt=Date.now();lastTickAt=0;
 show('feedStatus','Conectando '+symbol+'...');
 ws.onopen=()=>{if(socket!==ws)return;show('feedStatus','WebSocket aberto; aguardando ticks');ws.send(JSON.stringify({ticks:symbol,subscribe:1}));};
 ws.onmessage=e=>{
  if(socket!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}
  if(m.error){show('feedStatus','Erro: '+String(m.error.message||m.error.code));resetFeed();return;}
  const t=m.tick;if(!t||t.symbol!==symbol)return;
  const precision=t.pip_size;const d=ProBear.digit(t.quote,precision);
  if(d===null){resetFeed();show('feedStatus','Tick recebido; precisão decimal não informada ou inválida');return;}
  if(!Number.isFinite(t.epoch)||(latest&&t.epoch<=latest.epoch))return;
  lastTickAt=Date.now();seq++;latest={symbol,quote:t.quote,precision,digit:d,epoch:t.epoch,receivedAt:Date.now(),seq};recentTicks.push(latest);recentTicks=recentTicks.slice(-50);ProBearLab.tick(latest);digits.push(d);digits=digits.slice(-25);
  show('feedStatus','Tick válido • '+symbol);show('tick',Number(t.quote).toFixed(Number(precision))+' | dígito '+d);
  $('digits').replaceChildren(...digits.map(n=>{const s=document.createElement('span');s.textContent=n;return s;}));
  if(pending&&pending.symbol===symbol&&seq>pending.afterSeq){
   const result=ProBear.outcome(pending.kind,pending.barrier,d);add({type:'paper_result',data:{...pending,exit:latest,result}});pending=null;show('paperStatus','Observação concluída: '+result+' (virtual).');
  }
 };
 ws.onerror=()=>{if(socket===ws){resetFeed();show('feedStatus','Erro de conexão');}};
 ws.onclose=()=>{if(socket===ws){socket=null;resetFeed();show('feedStatus','Conexão encerrada');}};
}
setInterval(()=>{if(!socket)return;const age=Date.now()-(lastTickAt||feedOpenedAt);if(age>10000){disconnect();show('feedStatus','Feed sem atualização por 10s — reconecte manualmente. Shadow pausado se estava ativo.');}},1000);
$('connect').onclick=connect;$('disconnect').onclick=disconnect;$('symbol').onchange=()=>{if(socket)connect();else resetFeed();};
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
