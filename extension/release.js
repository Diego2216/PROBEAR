(function(root){
'use strict';
const gates=['open_label','blocked_label','collecting_label'];
function auditReview(events){
 if(!Array.isArray(events)||events.length>500||events.some(e=>!e||typeof e!=='object'))throw Error('Auditoria inválida');
 const counts={open_label:0,blocked_label:0,collecting_label:0,unknown:0};
 const transitions={},feed={pings:0,pongs:0,matched:0,invalidRTT:0,monotonic:0,retries:0,receivedAfterRetry:0,unexpectedCloses:0};
 let prior=null,waiting=false;const outstanding=new Map(),rtts=[];
 const coverage={snapshots:0,complete:0,conflicts:0};
 for(const e of events){
  if(e.type==='bear_snapshot'&&e.data){
   const s=e.data,g=gates.includes(s.entryGate)?s.entryGate:'unknown';counts[g]++;coverage.snapshots++;
   if(prior!==null&&prior!==g){const k=prior+' -> '+g;transitions[k]=(transitions[k]||0)+1;}prior=g;
   const q=s.visionQuality;if(q?.total===9&&q.identified+q.visualCandidates+q.metricCandidates===9)coverage.complete++;
   if(Object.values(s.visionDiagnostic?.selection||{}).some(x=>x?.conflict)||Object.values(s.metricCandidates||{}).some(x=>x?.status==='conflict'))coverage.conflicts++;
  }
  if(e.type==='feed_ping'){feed.pings++;if(Number.isInteger(e.id))outstanding.set(e.id,e);}
  if(e.type==='feed_pong'){feed.pongs++;if(outstanding.has(e.id)){feed.matched++;outstanding.delete(e.id);}if(Number.isFinite(e.roundTripMs)&&e.roundTripMs>=0){rtts.push(e.roundTripMs);if(e.clock==='monotonic')feed.monotonic++;}else feed.invalidRTT++;}
  if(e.type==='feed_retry'){feed.retries++;waiting=true;}
  if(e.type==='feed_state'){
   if(e.state==='socket_closed'&&e.code!==1000)feed.unexpectedCloses++;
   if(e.state==='receiving'&&waiting){feed.receivedAfterRetry++;waiting=false;}
   if(['manual','reconnect_requested','retry_limit','api_error'].includes(e.state)){waiting=false;outstanding.clear();}
  }
 }
 return {scope:'audit-evidence-only',counts,transitions,coverage,feed:{...feed,meanRTT:rtts.length?Math.round(rtts.reduce((a,b)=>a+b,0)/rtts.length*10)/10:null},note:'Transições observadas não revelam o algoritmo interno. Reconexão observada não prova segurança de execução.'};
}
function checklist(replay,audit,local){
 const sessions=Array.isArray(replay?.sessions)?replay.sessions:[];
 const integrity=sessions.length>0&&sessions.every(s=>s.recordedResolved>0&&s.consistent===s.recordedResolved&&['decisionMismatch','outcomeMismatch','featureMismatch','contextMismatch','unpaired','duplicate','unresolved'].every(k=>s[k]===0));
 return {scope:'read-only-release-candidate',checks:[
 {name:'Integridade offline',status:integrity?'evidência registrada':'pendente'},
 {name:'Proteções sintéticas',status:local?.scope==='synthetic-local-fixtures-only'&&local.total===10&&local.passed===10?'evidência registrada':'pendente'},
 {name:'Leitura dos nove campos',status:audit?.coverage?.complete>0?'candidatos observados':'pendente'},
 {name:'Estado aberto observado',status:audit?.counts?.open_label>0?'observado, não autorizado':'pendente'},
 {name:'Reconexão pública',status:audit?.feed?.receivedAfterRetry>0?'evidência registrada':'pendente'},
 {name:'Relógio monotônico',status:audit?.feed?.monotonic>0&&audit.feed.invalidRTT===0?'evidência registrada':'pendente'},
 {name:'Validação preditiva independente',status:'pendente'},
 {name:'Autorização Bear Bot',status:'não verificada'},
 {name:'Execução externa',status:'não implementada'}
 ],externalExecution:false,note:'Nenhuma importação, teste sintético ou combinação de evidências habilita ordens.'};
}
const api={auditReview,checklist};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearRelease=api;
})(globalThis);
