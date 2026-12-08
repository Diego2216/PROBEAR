(function(root){
'use strict';
const metricKeys=['pressure','pattern','virtualLoss','cross'];
function distribution(rows,key){
 const values=rows.map(r=>r.features?.metrics?.[key]).filter(x=>x&&['reader','anchor'].includes(x.source)&&typeof x.value==='number'&&Number.isFinite(x.value)&&x.value>=0&&x.value<=100);
 const counts=new Map();for(const x of values)counts.set(x.value,(counts.get(x.value)||0)+1);
 return {available:values.length,missing:rows.length-values.length,distinct:counts.size,constant:counts.size===1,values:[...counts].sort((a,b)=>a[0]-b[0]).map(([value,count])=>({value,count}))};
}
function review(events,core,shadow,intelligence){
 const replay=intelligence.offlineReplay(events,core,shadow);
 return {scope:'offline-descriptive-only',sessions:replay.sessions.map(s=>{
  const clean=s.recordedResolved>0&&s.consistent===s.recordedResolved&&['decisionMismatch','outcomeMismatch','featureMismatch','contextMismatch','unpaired','duplicate','unresolved'].every(k=>s[k]===0);
  if(!clean)return {session:s.session,status:'integrity-not-established',integrity:s};
  const rows=events.filter(e=>e.session===s.session&&e.type==='resolved').sort((a,b)=>a.entry.epoch-b.entry.epoch||a.entry.seq-b.entry.seq);
  const pivot=Math.floor(rows.length/2);
  const summarize=r=>({n:r.length,reference:intelligence.cohort(r),metrics:Object.fromEntries(metricKeys.map(k=>[k,distribution(r,k)]))});
  return {session:s.session,status:'descriptive-only',gate:s.gate,whole:summarize(rows),earlier:summarize(rows.slice(0,pivot)),later:summarize(rows.slice(pivot)),gateCoverage:{openObserved:s.gate.counts.open_label>0,blockedObserved:s.gate.counts.blocked_label>0,collectingObserved:s.gate.counts.collecting_label>0},independentValidation:false};
 }),note:'As metades cronológicas são descritivas, não dados independentes. Nenhuma regra é otimizada e nenhuma autorização é inferida de score ou botão.'};
}
// Synthetic local lifecycle only. No browser controls, network, account or order integration.
function mockStep(state,event){
 const denied=reason=>({state,accepted:false,reason});
 if(!state||!['idle','pending','complete','stopped'].includes(state.phase)||!event)return denied('invalid');
 if(event.type==='emergency'||event.type==='disconnect')return {state:{phase:'stopped',id:null},accepted:true,reason:'halted'};
 if(state.phase==='stopped')return denied('latched-stop');
 if(event.type==='begin'){
  if(state.phase!=='idle')return denied('duplicate-or-busy');
  if(event.fixture!==true||event.environment!=='local-mock'||event.gate!=='open_label'||event.fresh!==true||typeof event.id!=='string'||!event.id)return denied('invalid-fixture');
  return {state:{phase:'pending',id:event.id},accepted:true,reason:'mock-only'};
 }
 if(event.type==='complete'){
  if(state.phase!=='pending'||event.id!==state.id)return denied('unmatched');
  return {state:{phase:'complete',id:state.id},accepted:true,reason:'mock-only'};
 }
 return denied('unknown-event');
}
function selfCheck(){
 const idle={phase:'idle',id:null},good={type:'begin',fixture:true,environment:'local-mock',gate:'open_label',fresh:true,id:'fixture-1'};
 const pending=mockStep(idle,good);
 const stopped=mockStep(pending.state,{type:'emergency'});
 const checks=[
 ['mock local aceito',pending.accepted&&pending.state.phase==='pending'],
 ['conta real rejeitada',!mockStep(idle,{...good,environment:'real'}).accepted],
 ['bloqueio respeitado',!mockStep(idle,{...good,gate:'blocked_label'}).accepted],
 ['estado desconhecido rejeitado',!mockStep(idle,{...good,gate:'unknown'}).accepted],
 ['dado expirado rejeitado',!mockStep(idle,{...good,fresh:false}).accepted],
 ['duplicidade rejeitada',!mockStep(pending.state,good).accepted],
 ['identificador divergente rejeitado',!mockStep(pending.state,{type:'complete',id:'other'}).accepted],
 ['confirmação local correlacionada',mockStep(pending.state,{type:'complete',id:good.id}).state.phase==='complete'],
 ['emergência permanece travada',stopped.state.phase==='stopped'&&!mockStep(stopped.state,good).accepted],
 ['desconexão interrompe mock',mockStep(pending.state,{type:'disconnect'}).state.phase==='stopped']
 ];
 return {scope:'synthetic-local-fixtures-only',passed:checks.filter(x=>x[1]).length,total:checks.length,checks:checks.map(([name,passed])=>({name,passed})),note:'Não testa execução externa, não autentica conta, não envia comandos.'};
}

function researchContext(s,c,now){
 if(!s||s.account!=='demo_or_simulation')return 'Rótulo DEMO/virtual ausente';
 if(!c||!Number.isFinite(now))return 'Configuração ausente';
 const at=Date.parse(s.observedAt);
 if(!Number.isFinite(at)||at>now||now-at>4000)return 'Observer desatualizado ou relógio divergente';
 for(const [k,v] of [['market','symbol'],['strategy','kind'],['barrier','barrier']]){
  if(s.visionDiagnostic?.selection?.[k]?.conflict===true)return 'Conflito de leitura: '+k;
  const actual=s[k],candidate=s.visualSelection?.[k];
  if((actual!=null&&actual!==c[v])||(candidate!=null&&candidate!==c[v]))return 'Contexto divergente: '+k;
  if(actual==null&&candidate==null)return 'Contexto não identificado: '+k;
 }
 return null;
}
function exitContext(p,t,now){
 if(!p||!t||t.symbol!==p.entry.symbol||t.seq!==p.entry.seq+1||!Number.isFinite(t.epoch)||t.epoch<=p.entry.epoch)return 'Sequência de ticks interrompida';
 if(!Number.isFinite(now)||!Number.isFinite(t.receivedAt)||t.receivedAt<p.timing.decisionAt||t.receivedAt>now||now-t.receivedAt>4000||now-p.entry.receivedAt>10000)return 'Amostra expirada ou relógio divergente';
 return null;
}

const api={distribution,review,mockStep,selfCheck,researchContext,exitContext};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearReview=api;
})(globalThis);
