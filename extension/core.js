(function(root){
'use strict';
const clean = s => String(s || '').replace(/\s+/g,' ').trim();
const number = s => {const v=Number(String(s).replace(',','.'));return Number.isFinite(v)?v:null;};
function extract(text,buttons=[]){
 const t=clean(text).replace(/[\u200b-\u200f\u2060\ufeff]/g,'');
 const read=(label,suffix='')=>{const re=new RegExp(label+'\\s*(?:[?:]\\s*)?(?:[:?]\\s*)?([0-9]+(?:[.,][0-9]+)?)'+suffix,'i');const m=t.match(re);const n=m?number(m[1]):null;return n!==null&&n>=0&&n<=100?n:null;};
 let account='unknown';
 if(/conta\s*desconectad[ao]|nenhuma conta Deriv conectada|conta Deriv não está conectada/i.test(t)) account='disconnected';
 else if(/conta\s*simulação|conta\s*demo|conta\s*virtual/i.test(t)) account='demo_or_simulation';
 else if(/conta\s*real/i.test(t)) account='real_label';
 const market=t.match(/(?:volatilidade selecionada|mercado ativo)\s*:\s*(R_\d+|RDBEAR|RDBULL)/i);
 const versions=Array.from(t.matchAll(/Bear Bot (?:Ultra|Differ)(?:\s+[\d.]+)?/gi),m=>m[0]);
 const v=versions.find(s=>/\d/.test(s))||versions[0]||null;
 const entryGate=/IA bloqueia entrada/i.test(t)?'blocked_label':/Momento\s+P\/?\s*Entrar\s+coletando dados/i.test(t)?'collecting_label':null;
 return {account,version:v,entryGate,market:market?market[1].toUpperCase():null,score:read('Score de oportunidade'),pressure:read('Pressão de Perdedores','\\s*%'),pattern:read('Força do Padrão A\\s*(?:→|➜|->)\\s*B','\\s*%'),virtualLoss:read('Progresso Loss Virtual','\\s*%'),cross:read('Sincroni[az] Cross.Market','\\s*%'),hit:read('Assertividade(?: da estratégia agora)?','\\s*%'),buttons:buttons.filter(b=>/^(Entrar Agora|Zerar Gale|Analisar mercados|Entrar no alvo recomendado|Comprar Acima|Comprar Abaixo)$/i.test(b.label)).map(b=>({label:b.label,disabled:!!b.disabled}))};
}
function digit(quote,precision){
 if(quote===null||quote===''||typeof quote==='boolean'||precision===null||precision===''||typeof precision==='boolean')return null;
 const n=Number(quote),p=Number(precision);
 if(!Number.isFinite(n)||!Number.isInteger(p)||p<0||p>12)return null;
 const s=n.toFixed(p);return /^[+-]?\d+(?:\.\d+)?$/.test(s)?Number(s.slice(-1)):null;
}
function outcome(type,barrier,d){
 if(!Number.isInteger(barrier)||barrier<0||barrier>9||!Number.isInteger(d)||d<0||d>9)return null;
 if(type==='over')return d>barrier?'WIN':'LOSS';
 if(type==='under')return d<barrier?'WIN':'LOSS';
 if(type==='differ')return d!==barrier?'WIN':'LOSS';
 return null;
}

function visibleAnalysis(text){
 const t=clean(text).replace(/[\u200b-\u200f\u2060\ufeff\ue000-\uf8ff]/g,'');
 const parts=t.split(/Análise do mercado ativo/i);
 const p=parts.length>1?parts[parts.length-1].split(/Top oportunidades|Histórico de logs/i)[0]:'';
 const out={quotes:{},classification:null,theoretical:null,deviationPP:null};
 const metric=(label,suffix='%')=>{
  const re=new RegExp(label+'\\s*[?:ⓘℹ️\\s]*\\s*([0-9]{1,3}(?:[.,][0-9]+)?)\\s*'+suffix,'gi');
  const ns=Array.from(p.matchAll(re),m=>number(m[1])).filter(v=>v!==null&&v>=0&&v<=100);
  return ns.length&&ns.every(v=>v===ns[0])?ns[0]:null;
 };
 const labels={pressure:'Pressão de Perdedores',pattern:'Força do Padrão A\\s*(?:→|➜|->|⇒|⟶|➝|➔|>)\\s*B',virtualLoss:'Progresso Loss Virtual',cross:'Sincroni[az] Cross.Market'};
 for(const [k,l] of Object.entries(labels)){const v=metric(l);if(v!==null)out[k]=v;}
 const score=metric('Score de oportunidade','(?![\\d.,])');if(score!==null)out.score=score;
 const cls=p.match(/Score de oportunidade\s*\d{1,3}\s*[%✓★☆✔•\s]*(COMPRA FORTE|COMPRA|NEUTRO|EVITAR|VENDA FORTE|VENDA)\b/i);
 if(cls)out.classification=cls[1].toUpperCase();
 out.theoretical=metric('Teórico');const d=p.match(/Desvio\s*:\s*([+-]?\d+(?:[.,]\d+)?)\s*pp/i);if(d)out.deviationPP=number(d[1]);
 const g=p.split(/Momento\s+P\/?\s*Entrar|Momento\s+para\s+entrar/i).slice(1).join(' ');
 if(/bloqueia entrada|aguarde|espere/i.test(g))out.entryGate='blocked_label';
 else if(/coletando dados|aguardando histórico/i.test(g))out.entryGate='collecting_label';
 else if(/^[✓✔★\s]*(?:ENTRADA LIBERADA|PODE ENTRAR|ENTRAR AGORA)(?:\s|$)/i.test(g.trim()))out.entryGate='open_label';
 const cards=t.split(/Distribuição dos últimos ticks|Últimas operações|Análise do mercado ativo/i)[0];
 const ms=Array.from(cards.matchAll(/(?:Índice de\s+)?Volatilidade\s+(100|75|50|25|10)(?!\d)|Bear Market(?: Index)?|Bull Market(?: Index)?/gi));
 for(let i=0;i<ms.length;i++){
  const m=ms[i],id=m[1]?'R_'+m[1]:/bear/i.test(m[0])?'RDBEAR':'RDBULL';
  const b=cards.slice(m.index+m[0].length,ms[i+1]?.index??Math.min(cards.length,m.index+1500));
  const q=b.match(/Último\s*:\s*(\d+(?:[.,]\d+)?)(?![\d.,])/i);
  if(q){const v=q[1].replace(',','.');if(!Object.prototype.hasOwnProperty.call(out.quotes,id))out.quotes[id]=v;else if(out.quotes[id]!==v)out.quotes[id]=null;}
 }
 return out;
}
function enrichDOM(s,doc){
 const t=doc.body?.innerText||'',a=visibleAnalysis(t),r={...s,...a};
 const full=clean(t).match(/Bear Bot (?:Ultra|Differ)\s+[\d.]+(?=\s+IA CROSS.MARKET|\s+Inteligência Probabilística|\s+Estatísticas)/i);
 if(full)r.version=full[0];
 const selected=Array.from(doc.querySelectorAll('[aria-pressed="true"],[aria-selected="true"],[data-state="active"],[data-selected="true"]')).filter(e=>e.getClientRects().length>0).map(e=>clean(e.innerText));
 const names=[['R_100','Volatilidade 100'],['R_75','Volatilidade 75'],['R_50','Volatilidade 50'],['R_25','Volatilidade 25'],['R_10','Volatilidade 10'],['RDBEAR','Bear Market'],['RDBULL','Bull Market']];
 const markets=names.filter(([id,n])=>selected.some(x=>x===id||x===n||x.startsWith(n+' ')));
 if(markets.length===1)r.market=markets[0][0];
 const st=selected.filter(x=>/^(OVER|UNDER|DIFFER)$/i.test(x)),bs=selected.filter(x=>/^[0-9]$/.test(x));
 r.strategy=st.length===1?st[0].toLowerCase():null;r.barrier=bs.length===1?Number(bs[0]):null;
 return r;
}

const api={extract,digit,outcome,visibleAnalysis,enrichDOM};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBear=api;
})(globalThis);
