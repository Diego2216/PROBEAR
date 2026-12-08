(function(){
'use strict';
const $=id=>document.getElementById(id),show=(id,v)=>$(id).textContent=v,key='probear-shadow-v2';
let events=[],session=null,config=null,mode='stopped',pending=null,lastSeq=-1,ready=false,writes=Promise.resolve(),lastReason='',lastReasonAt=0;
function render(){
 const s=ProBearShadow.stats(events,session);
 show('labMode',mode==='running'?'OBSERVANDO':mode==='paused'?'PAUSADO':'PARADO');
 show('labStats','Amostras: '+s.total+' | Referência: '+(s.baseline===null?'—':s.baseline+'%')+' | Selecionadas: '+s.selected+' | Acerto selecionado: '+(s.selectedRate===null?'—':s.selectedRate+'%'));
 show('researchReport',JSON.stringify(ProBearIntelligence.report(events,session),null,2));
 show('labLog',JSON.stringify(events.filter(e=>e.session===session).slice(-6).reverse(),null,2));
 for(const id of ['labScore','labLimit','labConfirm','symbol','kind','barrier','paper'])$(id).disabled=mode!=='stopped';
 $('labStart').disabled=!ready||mode==='running';$('labPause').disabled=mode!=='running';
}
function record(e){if(!session)return;events.push({at:new Date().toISOString(),session,...e});events=events.slice(-1500);const copy=events.slice();writes=writes.catch(()=>{}).then(()=>chrome.storage.local.set({[key]:copy})).catch(()=>show('labStore','Falha ao salvar; exporte JSON'));render();}
function cancel(reason){if(pending){record({type:'cancelled',reason,entry:pending.entry});pending=null;}}
function stop(reason){cancel(reason);if(session&&mode!=='stopped')record({type:'stopped',reason});mode='stopped';$('labConfirm').checked=false;show('labDecision',reason);render();}
function pause(reason){cancel(reason);if(mode==='running'){mode='paused';record({type:'paused',reason});}show('labDecision',reason);render();}
function start(){
 if(!ready)return;
 if(mode==='paused'){if(!config||!ProBearShadow.valid(config)){stop('Configuração inválida');return;}mode='running';record({type:'resumed'});show('labDecision','Aguardando nova leitura');render();return;}
 const c={symbol:$('symbol').value,kind:$('kind').value,barrier:$('barrier').value===''?null:Number($('barrier').value),scoreMin:$('labScore').value===''?null:Number($('labScore').value),limit:Number($('labLimit').value),confirmed:$('labConfirm').checked};
 if(!ProBearShadow.valid(c)){show('labDecision','Defina o score de pesquisa, limite e confirme o escopo.');return;}
 config=Object.freeze(c);session=crypto.randomUUID();mode='running';lastSeq=-1;lastReason='';pending=null;record({type:'started',config});show('labDecision','Aguardando leitura e cotação correspondente');render();
}
function observe(s,t,recent){
 if(mode!=='running')return;
 const now=Date.now();
 if(pending){if(!s||s.account!=='demo_or_simulation'||(s.market&&s.market!==config.symbol)||(s.strategy&&s.strategy!==config.kind)||(s.barrier!=null&&s.barrier!==config.barrier))cancel('Contexto mudou');return;}
 const m=ProBearShadow.match(s,recent,config.symbol,now),d=ProBearShadow.evaluate(s,t,config,now);
 if(!m||!d.sample||m.seq!==t?.seq||m.epoch!==t?.epoch){const reason=!d.sample?d.reason:!m?'Cotação Bear Bot não localizada no buffer':'Cotação corresponde a tick anterior; amostra descartada';show('labSync',m?'Cotação localizada; tick atual ou contexto não confirmado':'Sem correspondência confirmada');show('labDecision',reason);if(reason!==lastReason||now-lastReasonAt>15000){lastReason=reason;lastReasonAt=now;record({type:'skipped',reason});}return;}
 show('labSync','Cotação '+Number(m.quote).toFixed(m.precision)+' localizada; diferença de recepção '+Math.abs(m.receivedAt-Date.parse(s.observedAt))+' ms (não é latência)');
 if(t.seq<=lastSeq)return;
 if(ProBearShadow.stats(events,session).total>=config.limit){stop('Limite atingido');return;}
 lastSeq=t.seq;pending={entry:{...t},config,snapshot:s,matched:{symbol:m.symbol,quote:m.quote,epoch:m.epoch,receivedAt:m.receivedAt,seq:m.seq,precision:m.precision},timing:{decisionAt:now,observerAt:Date.parse(s.observedAt),tickAgeMs:now-t.receivedAt,observerAgeMs:now-Date.parse(s.observedAt)},selected:d.selected,reason:d.reason,features:ProBearIntelligence.features(s)};
 record({type:'sample',...pending});show('labDecision',(d.selected?'SELECIONADA VIRTUALMENTE':'NÃO SELECIONADA')+' — '+d.reason);
}
function tick(t){if(mode!=='running'||!pending)return;if(t.symbol!==pending.entry.symbol||t.seq!==pending.entry.seq+1){cancel('Sequência de ticks interrompida');pause('Sequência de ticks interrompida');return;}if(Date.now()-pending.entry.receivedAt>10000){cancel('Amostra expirada');return;}const result=ProBearShadow.settle(pending,t,ProBear.outcome);if(result===null)return;const p=pending;pending=null;record({type:'resolved',selected:p.selected,reason:p.reason,config:p.config,entry:p.entry,exit:t,result,features:p.features});show('labDecision','Amostra resolvida: '+result+' • '+(p.selected?'selecionada':'referência'));if(ProBearShadow.stats(events,session).total>=config.limit)stop('Limite atingido');}
function invalidate(reason){if(mode==='running')pause(reason);show('labSync','Sem sincronismo confirmado');}
$('labStart').onclick=start;$('labPause').onclick=()=>pause('Pausa solicitada');$('labStop').onclick=()=>stop('Parada solicitada');$('labEmergency').onclick=()=>stop('EMERGÊNCIA — coleta interrompida');
$('labExport').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='probear-shadow.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
(async()=>{try{const r=await chrome.storage.local.get(key);events=Array.isArray(r[key])?r[key].slice(-1500):[];session=events.length?events[events.length-1].session:null;ready=true;show('labStore','Histórico local: até 1.500 eventos');}catch{show('labStore','Armazenamento indisponível');}render();})();
globalThis.ProBearLab={observe,tick,invalidate};
})();
