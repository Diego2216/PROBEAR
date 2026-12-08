(function(root){
'use strict';
// Fixed retrospective descriptive cohorts; no live signal, ranking, orders or optimization.
const anomalies=['decisionMismatch','outcomeMismatch','featureMismatch','contextMismatch','unpaired','duplicate','unresolved'];
const digit=v=>Number.isInteger(v)&&v>=0&&v<=9;
function summarize(rows,intelligence){
 const outcome=intelligence.cohort(rows);
 return {...outcome,losses:outcome.n-outcome.wins,blocked:rows.filter(r=>r.features?.gate==='blocked_label').length,selected:rows.filter(r=>r.selected===true).length};
}
function review(events,core,shadow,intelligence){
 const replay=intelligence.offlineReplay(events,core,shadow);
 return {scope:'retrospective-descriptive-only',externalExecution:false,independentValidation:false,sessions:replay.sessions.map(s=>{
  if(!s.recordedResolved||s.consistent!==s.recordedResolved||anomalies.some(k=>s[k]!==0))return {session:s.session,status:'integrity-not-established'};
  const rows=events.filter(e=>e.session===s.session&&e.type==='resolved').sort((a,b)=>a.entry.epoch-b.entry.epoch||a.entry.seq-b.entry.seq);
  const configs=new Map();
  for(const row of rows){const c=row.config;const k=JSON.stringify([c.symbol,c.kind,c.barrier]);if(!configs.has(k))configs.set(k,[]);configs.get(k).push(row);}
  return {session:s.session,status:'descriptive-only',groups:[...configs].map(([key,rs])=>{
   const [symbol,kind,barrier]=JSON.parse(key);
   const known=rs.filter(r=>digit(r.entry.digit));
   const split=Math.floor(rs.length/2);
   const describe=sub=>({reference:summarize(sub,intelligence),previousDigit01:summarize(sub.filter(r=>digit(r.entry.digit)&&r.entry.digit<=1),intelligence),previousDigit29:summarize(sub.filter(r=>digit(r.entry.digit)&&r.entry.digit>=2),intelligence),unknownPreviousDigit:sub.filter(r=>!digit(r.entry.digit)).length});
   return {symbol,kind,barrier,whole:describe(rs),earlier:describe(rs.slice(0,split)),later:describe(rs.slice(split)),digitCoverage:known.length,gate:s.gate,exhaustion:'undefined-not-tested'};
  })};
 }),note:'Coortes fixas retrospectivas pelo dígito de entrada, nunca pelo dígito futuro. Incluem observações não selecionadas. Não são sinais, não demonstram vantagem, não habilitam ordens.'};
}
// Generic arithmetic scenario, independent of data and selections; currency units, not account values.
function hypothetical({n,wins,stake,netReturn}={}){
 if(!Number.isInteger(n)||n<1||n>1000000||!Number.isInteger(wins)||wins<0||wins>n||!Number.isFinite(stake)||stake<=0||stake>1000000||!Number.isFinite(netReturn)||netReturn<0||netReturn>10)throw Error('Cenário hipotético inválido');
 const losses=n-wins,volume=n*stake,grossGain=wins*stake*netReturn,grossLoss=losses*stake;
 return {scope:'arithmetic-only',n,wins,losses,volume,grossGain,grossLoss,net:grossGain-grossLoss,breakEvenRate:1/(1+netReturn),assumption:'Perda integral na falha, retorno líquido fixo no acerto; não é cotação nem previsão.',externalExecution:false};
}
const api={review,hypothetical};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearResearch=api;
})(globalThis);
