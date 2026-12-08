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
 return scopedVision(r,doc);
}

const visionFields={pressure:/^pressão de perdedores$/i,pattern:/^força do padrão A\s*(?:→|➜|->|⇒|⟶|➝|➔|>)\s*B$/i,virtualLoss:/^progresso loss virtual$/i,cross:/^sincroni[az] cross.market$/i};
const vn=s=>clean(s).normalize('NFC').replace(/[\u200b-\u200f\u2060\ufeff\ue000-\uf8ff\uFE0F]/g,'').trim();
const visible=e=>!!e&&e.getClientRects().length>0;
const vtext=e=>vn(e?.innerText||'');
const attr=(e,k)=>e.getAttribute(k);
const semantic=e=>attr(e,'aria-pressed')==='true'||attr(e,'aria-selected')==='true'||attr(e,'aria-checked')==='true'||attr(e,'data-state')==='active'||attr(e,'data-state')==='checked'||attr(e,'data-selected')==='true';
const classSelected=e=>String(attr(e,'class')||'').split(/\s+/).some(x=>/^(?:active|selected|is-active|is-selected|current)$/i.test(x));
function uniqueValue(xs){const a=[...new Set(xs)];return a.length===1?a[0]:null;}
function percentAfterLabel(text,label){
 const t=vn(text);
 const m=t.match(/^(.*?)\s*(?:[:?ⓘℹ]\s*)?(\d{1,3}(?:[.,]\d+)?)\s*%$/u);
 if(!m||!label.test(m[1].replace(/[\s:?ⓘℹ]+$/u,'')))return null;
 const n=number(m[2]);return n!==null&&n>=0&&n<=100?n:null;
}
function panelGate(text){
 const t=vn(text).replace(/^[\s:–—\-✓✔★☆●○🟢🔴⏳⌛]+/u,'').trim();
 if(/^(?:espere|aguarde|ia bloqueia entrada|entrada bloqueada)(?:\s|[!:.–—-]|$)/i.test(t))return 'blocked_label';
 if(/^(?:coletando dados|aguardando histórico)(?:\s|[!:.–—-]|$)/i.test(t))return 'collecting_label';
 if(/^(?:entrada liberada|pode entrar|entrar agora)(?:\s*[!:.])?$/i.test(t))return 'open_label';
 return null;
}
function scopedVision(r,doc){
 const nodes=Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,[role=heading],span,div,p,label,small,strong,b,button,[role=button],a')).filter(visible);
 const headings=nodes.filter(e=>/^análise do mercado ativo$/i.test(vtext(e)));
 const panels=[];
 for(const h of headings){
  let e=h;
  for(let i=0;i<8&&e;i++,e=e.parentElement){
   const t=vtext(e);
   if(t.length>2500)break;
   if(/score de oportunidade/i.test(t)&&/pressão de perdedores/i.test(t)&&/momento\s+(?:p\/?\s*|para\s+)entrar/i.test(t)){panels.push(e);break;}
  }
 }
 const panel=panels.length&&panels.every(e=>e===panels[0])?panels[0]:null;
 const diag={schema:1,panelFound:!!panel,fields:{},gate:{labelCount:0,state:null},selection:{}};
 if(panel){
  const scoped=nodes.filter(e=>panel.contains(e));
  for(const [key,label] of Object.entries(visionFields)){
   const vals=[];let labelCount=0;
   for(const e of scoped){
    const txt=vtext(e);
    if(!label.test(txt.replace(/[\s:?ⓘℹ]+$/u,'')))continue;
    labelCount++;
    let row=e;
    for(let i=0;i<5&&row&&panel.contains(row);i++,row=row.parentElement){
     const raw=vtext(row);
     if(raw.length>140)break;
     const n=percentAfterLabel(raw,label);
     if(n!==null){vals.push(n);break;}
     // Some UI tooltips contribute an icon-only text node: use distinct numeric leaves.
     if(raw.startsWith(txt)&&row!==e){
      const children=Array.from(row.querySelectorAll('span,div,small,strong,b')).filter(x=>visible(x)&&x.childElementCount===0).map(vtext);
      const ns=children.filter(x=>/^\d{1,3}(?:[.,]\d+)?\s*%$/.test(x)).map(x=>number(x.replace('%','')));
      if(ns.length===1&&ns[0]>=0&&ns[0]<=100){vals.push(ns[0]);break;}
     }
    }
   }
   const value=uniqueValue(vals);
   if(value!==null)r[key]=value;
   else if(vals.length>0)r[key]=null;
   diag.fields[key]={labelCount,candidateCount:vals.length,value:r[key]??null};
  }
  const gates=[];
  for(const e of scoped){
   if(!/^momento\s+(?:p\/?\s*|para\s+)entrar(?:\s*\(manual\))?$/i.test(vtext(e)))continue;
   diag.gate.labelCount++;
   let row=e.parentElement;
   for(let i=0;i<5&&row&&panel.contains(row);i++,row=row.parentElement){
    const raw=vtext(row);if(raw.length>220)break;
    const tail=raw.replace(/^momento\s+(?:p\/?\s*|para\s+)entrar(?:\s*\(manual\))?/i,'');
    if(tail===raw)continue;
    const g=panelGate(tail);if(g){gates.push(g);break;}
   }
  }
  const g=uniqueValue(gates);
  if(g!==null)r.entryGate=g;
  else if(gates.length>0)r.entryGate=null;
  diag.gate.state=r.entryGate??null;
  const classifications=[];
  for(const e of scoped){
   const t=vtext(e).replace(/^[\s✓✔★☆●○◆◇♦✦✧]+/u,'').trim();
   if(/^(?:COMPRA FORTE|COMPRA|NEUTRO|EVITAR|VENDA FORTE|VENDA)$/i.test(t))classifications.push(t.toUpperCase());
  }
  const cls=uniqueValue(classifications);if(cls!==null)r.classification=cls;
 }
 for(const k of Object.keys(visionFields))if(!diag.fields[k])diag.fields[k]={labelCount:0,candidateCount:0,value:r[k]??null};
 function selectedGroup(label,accept,minOptions,allowClass){
  const groups=[];
  const hs=nodes.filter(e=>label.test(vtext(e)));
  for(const h of hs){
   let p=h.parentElement;
   for(let depth=0;depth<7&&p;depth++,p=p.parentElement){
    const candidates=nodes.filter(e=>p.contains(e)&&e!==h&&/^(BUTTON|A|DIV|SPAN)$/.test(e.tagName)&&accept(vtext(e))!==null);
    const options=[...new Set(candidates.map(e=>accept(vtext(e))))];
    if(options.length>=minOptions){groups.push(candidates);break;}
   }
  }
  const candidates=groups.flat();
  const strong=[...new Set(candidates.filter(semantic).map(e=>accept(vtext(e))))];
  const weak=[...new Set(candidates.filter(classSelected).map(e=>accept(vtext(e))))];
  // CSS classes are reported for diagnosis, not treated as confirmed state.
  return {value:strong.length===1?strong[0]:null,labelCount:hs.length,groups:groups.length,semanticCount:strong.length,classCount:weak.length,classCandidate:allowClass&&weak.length===1?weak[0]:null};
 }
 const strategy=selectedGroup(/^estratégia$/i,t=>/^(OVER|UNDER|DIFFER|COMBO)$/i.test(t)?t.toLowerCase():null,3,true);
 const barrier=selectedGroup(/^dígito alvo$/i,t=>/^[0-9]$/.test(t)?Number(t):null,10,true);
 const marketCode=t=>{const m=t.match(/^(?:Índice de\s+)?Volatilidade\s+(100|75|50|25|10)(?!\d)/i);return m?'R_'+m[1]:/^Bear Market(?:\s|$)/i.test(t)?'RDBEAR':/^Bull Market(?:\s|$)/i.test(t)?'RDBULL':null;};
 const market=selectedGroup(/^(?:IA CROSS.MARKET\s*[—–-]\s*SCORE DE OPORTUNIDADE|ANÁLISE DE MERCADO EM TEMPO REAL|MERCADOS)$/i,marketCode,3,true);
 for(const [k,x] of Object.entries({strategy,barrier,market})){
  if(x.value!==null)r[k]=x.value;
  else if(x.semanticCount>1)r[k]=null;
  diag.selection[k]={...x,value:r[k]??null};
 }
 const keys=['market','strategy','barrier','pressure','pattern','virtualLoss','cross','classification','entryGate'];
 r.visionQuality={identified:keys.filter(k=>r[k]!==null&&r[k]!==undefined).length,total:keys.length};
 r.visionDiagnostic=diag;
 return r;
}

const api={extract,digit,outcome,visibleAnalysis,enrichDOM,percentAfterLabel,panelGate,uniqueValue};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBear=api;
})(globalThis);
