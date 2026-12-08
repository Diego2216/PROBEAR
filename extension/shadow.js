(function(root){
'use strict';
function valid(c){return c&&['R_10','R_25','R_50','R_75','R_100','RDBEAR','RDBULL'].includes(c.symbol)&&['over','under','differ'].includes(c.kind)&&Number.isInteger(c.barrier)&&c.barrier>=0&&c.barrier<=9&&Number.isFinite(c.scoreMin)&&c.scoreMin>=0&&c.scoreMin<=100&&Number.isInteger(c.limit)&&c.limit>=1&&c.limit<=500&&c.confirmed===true;}
function match(s,ticks,symbol,now){
 const q=s?.quotes?.[symbol],at=Date.parse(s?.observedAt);
 if(typeof q!=='string'||!/^\d+(?:\.\d+)?$/.test(q)||!Number.isFinite(at)||now-at>4000||at>now+1000)return null;
 const rows=ticks.filter(t=>t.symbol===symbol&&Number.isFinite(t.receivedAt)&&Math.abs(t.receivedAt-at)<=4000&&Number.isInteger(t.precision)&&t.precision>=0&&t.precision<=12&&Number(t.quote).toFixed(t.precision)===q);
 return rows.length===1?rows[0]:null;
}
function evaluate(s,t,c,now){
 const skip=reason=>({sample:false,selected:false,reason}),no=reason=>({sample:true,selected:false,reason});
 if(!valid(c))return skip('Configuração não confirmada');
 if(!s||s.account!=='demo_or_simulation')return skip('Rótulo DEMO/virtual ausente');
 const at=Date.parse(s.observedAt);if(!Number.isFinite(at)||now-at>4000||at>now+1000)return skip('Observer desatualizado');
 if(s.market&&s.market!==c.symbol)return skip('Mercado divergente');
 if(s.strategy&&s.strategy!==c.kind)return skip('Estratégia divergente');
 if(s.barrier!=null&&s.barrier!==c.barrier)return skip('Barreira divergente');
 if(!t||t.symbol!==c.symbol||!Number.isFinite(t.epoch)||!Number.isFinite(t.receivedAt)||!Number.isInteger(t.seq)||now-t.receivedAt>4000||t.receivedAt>now+1000)return skip('Tick inválido ou desatualizado');
 if(s.entryGate!=='open_label')return no(s.entryGate==='blocked_label'?'Bear Bot bloqueia entrada':'Liberação não identificada');
 if(!Number.isFinite(s.score))return no('Score não identificado');
 if(s.score<c.scoreMin)return no('Score abaixo da regra de pesquisa');
 return {sample:true,selected:true,reason:'Regra virtual satisfeita'};
}
function settle(p,t,outcome){if(!p||!t||t.symbol!==p.entry.symbol||t.seq!==p.entry.seq+1||t.epoch<=p.entry.epoch)return null;return outcome(p.config.kind,p.config.barrier,t.digit);}
function stats(events,id){const a=events.filter(e=>e.session===id&&e.type==='resolved'),b=a.filter(e=>e.selected);const rate=x=>x.length?Math.round(x.filter(e=>e.result==='WIN').length/x.length*10000)/100:null;return {total:a.length,baseline:rate(a),selected:b.length,selectedRate:rate(b)};}
const api={valid,match,evaluate,settle,stats};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearShadow=api;
})(globalThis);
