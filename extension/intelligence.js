(function(root){
'use strict';
const keys=['pressure','pattern','virtualLoss','cross'];
const validPercent=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
function features(s){
 const metrics={};
 for(const k of keys){
  const candidate=s?.metricCandidates?.[k],v=s?.[k];
  metrics[k]=candidate?.status==='conflict'?{value:null,source:'conflict'}:validPercent(v)?{value:v,source:'reader'}:candidate?.status==='anchor-candidate'&&validPercent(candidate.value)?{value:candidate.value,source:'anchor'}:{value:null,source:'unknown'};
 }
 return {metrics,score:validPercent(s?.score)?s.score:null,gate:['open_label','blocked_label','collecting_label'].includes(s?.entryGate)?s.entryGate:'unknown',schema:s?.visionDiagnostic?.schema??null};
}
function cohort(rows){
 const n=rows.length,w=rows.filter(r=>r.result==='WIN').length;
 if(!n)return {n:0,wins:0,rate:null,interval95:null};
 const p=w/n,z=1.96,d=1+z*z/n,c=(p+z*z/(2*n))/d,h=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;
 return {n,wins:w,rate:Math.round(p*10000)/100,interval95:[Math.round(Math.max(0,c-h)*10000)/100,Math.round(Math.min(1,c+h)*10000)/100]};
}
function report(events,session){
 const rows=events.filter(e=>e.session===session&&e.type==='resolved'&&['WIN','LOSS'].includes(e.result));
 const unique=new Map(),duplicate=new Set();
 for(const r of rows){const k=r.entry?.seq;if(!Number.isInteger(k))continue;if(unique.has(k))duplicate.add(k);else unique.set(k,r);}
 const usable=[...unique.entries()].filter(([k,r])=>!duplicate.has(k)&&r.exit?.seq===k+1&&r.exit.symbol===r.entry.symbol&&Number.isFinite(r.entry.epoch)&&r.exit.epoch>r.entry.epoch).map(([,r])=>r);
 const groups={};
 for(const key of keys){
  const available=usable.filter(r=>validPercent(r.features?.metrics?.[key]?.value)&&['reader','anchor'].includes(r.features.metrics[key].source));
  groups[key]={available:available.length,missing:usable.length-available.length,anchor:available.filter(r=>r.features.metrics[key].source==='anchor').length,reader:available.filter(r=>r.features.metrics[key].source==='reader').length,range:available.length?[Math.min(...available.map(r=>r.features.metrics[key].value)),Math.max(...available.map(r=>r.features.metrics[key].value))]:null};
 }
 return {session,scope:'descriptive-paper-only',reference:cohort(usable),selected:cohort(usable.filter(r=>r.selected===true)),notSelected:cohort(usable.filter(r=>r.selected===false)),featureCoverage:groups,gateAudit:gateAudit(events,session),excluded:rows.length-usable.length,cancelled:events.filter(e=>e.session===session&&e.type==='cancelled').length,warning:'Intervalos Wilson descritivos; independência não demonstrada. Sem estimativa de lucro, sem sinal operacional.'};
}

function gateAudit(events,session){
 const rows=events.filter(e=>e?.session===session&&e.type==='sample');
 const counts={open_label:0,blocked_label:0,collecting_label:0,unknown:0};
 let enabledWhileBlocked=0,scoreObserved=0,scoreMeetsDeclaredThreshold=0;
 for(const row of rows){
  const g=row.features?.gate??row.snapshot?.entryGate;
  const key=Object.hasOwn(counts,g)?g:'unknown';counts[key]++;
  if(key==='blocked_label'&&row.snapshot?.buttons?.some(b=>b.label==='Entrar Agora'&&b.disabled===false))enabledWhileBlocked++;
  const score=row.features?.score??row.snapshot?.score;
  if(validPercent(score)){scoreObserved++;if(validPercent(row.config?.scoreMin)&&score>=row.config.scoreMin)scoreMeetsDeclaredThreshold++;}
 }
 return {samples:rows.length,counts,enabledWhileBlocked,scoreObserved,scoreMeetsDeclaredThreshold,note:'Botão habilitado não equivale a liberação. Motivo interno do bloqueio não observado.'};
}
function elapsedMs(start,end){
 return Number.isFinite(start)&&Number.isFinite(end)&&start>=0&&end>=start?Math.round(end-start):null;
}
function offlineReplay(events,core,shadow){
 if(!Array.isArray(events)||events.length>1500||events.some(e=>!e||typeof e!=='object'||Array.isArray(e)))throw Error('Arquivo Shadow inválido ou acima de 1.500 eventos');
 const ids=[...new Set(events.filter(e=>e.type==='sample'||e.type==='resolved').map(e=>e.session))];
 if(ids.some(id=>typeof id!=='string'||id.length>100||!id))throw Error('Sessão inválida');
 return {scope:'offline-integrity-only',sessions:ids.map(id=>{
  const rows=events.filter(e=>e.session===id),samples=new Map(),resolved=new Map(),cancelled=new Set(),invalid={sample:0,resolved:0};
  const collect=(map,e,k)=>{if(!Number.isInteger(e.entry?.seq)){invalid[k]++;return;}const list=map.get(e.entry.seq)||[];list.push(e);map.set(e.entry.seq,list);};
  rows.forEach(e=>{if(e.type==='sample')collect(samples,e,'sample');if(e.type==='resolved')collect(resolved,e,'resolved');if(e.type==='cancelled')cancelled.add(e.entry?.seq);});
  let checked=0,consistent=0,decisionMismatch=0,outcomeMismatch=0,contextMismatch=0,unpaired=invalid.resolved,duplicate=0,featureMismatch=0,unresolved=invalid.sample;
  for(const [seq,list] of resolved){
   const ss=samples.get(seq)||[];
   if(list.length!==1||ss.length>1){duplicate+=list.length;continue;}
   if(ss.length!==1||cancelled.has(seq)){unpaired++;continue;}
   const a=ss[0],b=list[0],c=a.config,t=a.entry,x=b.exit,m=a.matched,s=a.snapshot,now=a.timing?.decisionAt;
   const sameTick=(v,w)=>v&&w&&['symbol','quote','precision','epoch','seq','receivedAt'].every(k=>v[k]===w[k]);
   const sameConfig=(v,w)=>v&&w&&['symbol','kind','barrier','scoreMin','limit','confirmed'].every(k=>v[k]===w[k]);
   const at=Date.parse(a.at),bt=Date.parse(b.at),obs=Date.parse(s?.observedAt);
   if(!shadow.valid(c)||!sameConfig(c,b.config)||!sameTick(t,b.entry)||!sameTick(t,m)||!x||!Number.isFinite(now)||!Number.isFinite(at)||!Number.isFinite(bt)||!Number.isFinite(obs)||obs>now||now>at||at>bt||t.receivedAt>now||x.receivedAt<now||x.receivedAt>bt||s?.quotes?.[c.symbol]!==Number(t.quote).toFixed(t.precision)||core.digit(x.quote,x.precision)!==x.digit||core.digit(t.quote,t.precision)!==t.digit||x.symbol!==c.symbol||x.seq!==seq+1||x.epoch<=t.epoch||!Number.isFinite(x.epoch)||!Number.isFinite(x.receivedAt)){
    contextMismatch++;continue;
   }
   checked++;
   const d=shadow.evaluate(s,t,c,now),out=shadow.settle({entry:t,config:c},x,core.outcome);
   const dm=!d.sample||d.selected!==a.selected||a.selected!==b.selected||d.reason!==a.reason||a.reason!==b.reason;
   const om=out===null||out!==b.result;
   const fm=a.features!=null||b.features!=null?JSON.stringify(features(s))!==JSON.stringify(a.features)||JSON.stringify(a.features)!==JSON.stringify(b.features):false;
   if(dm)decisionMismatch++;if(om)outcomeMismatch++;if(fm)featureMismatch++;
   if(!dm&&!om&&!fm)consistent++;
  }
  for(const [seq,list] of samples)if(!resolved.has(seq)&&!cancelled.has(seq))unresolved+=list.length;
  return {session:id,gate:gateAudit(rows,id),recordedResolved:rows.filter(e=>e.type==='resolved').length,checked,consistent,decisionMismatch,outcomeMismatch,featureMismatch,contextMismatch,unpaired,duplicate,unresolved};
 }),note:'Reproduz a regra registrada e confere a integridade local. Não reconstrói ticks ausentes, não comprova independência nem vantagem estatística, não envia ordens.'};
}

const api={features,cohort,report,gateAudit,elapsedMs,offlineReplay};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearIntelligence=api;
})(globalThis);
