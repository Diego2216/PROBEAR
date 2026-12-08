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
 return {session,scope:'descriptive-paper-only',reference:cohort(usable),selected:cohort(usable.filter(r=>r.selected===true)),notSelected:cohort(usable.filter(r=>r.selected===false)),featureCoverage:groups,excluded:rows.length-usable.length,cancelled:events.filter(e=>e.session===session&&e.type==='cancelled').length,warning:'Intervalos Wilson descritivos; independência não demonstrada. Sem estimativa de lucro, sem sinal operacional.'};
}
const api={features,cohort,report};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearIntelligence=api;
})(globalThis);
