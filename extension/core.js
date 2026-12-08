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

function fold(text){return vn(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}%]+/gu,' ').trim();}
const fieldNames={pressure:'pressao de perdedores',pattern:'forca do padrao a b',virtualLoss:'progresso loss virtual',cross:'sincronia cross market'};
const fieldAliases={...fieldNames,cross:'sincronia cross market'};
function labelIs(text,name){const f=fold(text);return f===name||f===name+' i';}
function safeStyle(e,doc){
 const style=doc.defaultView?.getComputedStyle?.(e);if(!style)return null;
 const color=x=>/^(?:rgba?\([\d.,\s%]+\)|#[0-9a-f]{3,8}|transparent)$/i.test(x||'')?x:null;
 return {bg:color(style.backgroundColor),fg:color(style.color),border:color(style.borderTopColor),width:/^\d+(?:\.\d+)?px$/.test(style.borderTopWidth||'')?style.borderTopWidth:null,weight:/^\d{3}$/.test(style.fontWeight||'')?style.fontWeight:null,shadow:style.boxShadow&&style.boxShadow!=='none'?true:false};
}
function visualEvidence(e,doc){
 return {tag:/^[A-Z][A-Z0-9]{0,12}$/.test(e.tagName||'')?e.tagName:null,semantic:semantic(e),selectedClass:classSelected(e),style:safeStyle(e,doc)};
}

function visualCandidate(groups,key){
 const expected=key==='strategy'?['over','under','differ','combo']:key==='barrier'?Array.from({length:10},(_,i)=>i):key==='market'?['R_100','R_75','R_50','R_25','R_10','RDBEAR','RDBULL']:null;
 if(!expected||!Array.isArray(groups)||!groups.length)return null;
 const isMatch=e=>{
  const s=e.style;if(!s)return false;
  if(key==='market')return e.tag==='DIV'&&s.bg==='rgb(24, 32, 47)'&&s.border==='rgb(99, 102, 241)'&&s.width==='1.5px'&&s.shadow===true;
  return e.tag==='BUTTON'&&s.bg==='rgb(79, 70, 229)'&&s.fg==='rgb(255, 255, 255)'&&(key==='strategy'||(s.border==='rgb(99, 102, 241)'&&s.shadow===true));
 };
 const per=[];
 for(const group of groups){
  if(!Array.isArray(group)||group.length!==expected.length||new Set(group.map(e=>e.option)).size!==expected.length||!expected.every(v=>group.some(e=>e.option===v)))return null;
  const hits=group.filter(e=>Array.isArray(e.elements)&&e.elements.some(isMatch)).map(e=>e.option);
  if(hits.length!==1)return null;per.push(hits[0]);
 }
 return uniqueValue(per);
}
function metricRow(text,name){
 const raw=vn(text),p=[...raw.matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d+)?)\s*%/g)];
 if(p.length!==1||p[0].index===undefined)return null;
 const prefix=fold(raw.slice(0,p[0].index)),tail=fold(raw.slice(p[0].index+p[0][0].length));
 if(!(prefix===name||prefix===name+' i')||tail!=='')return null;
 const v=number(p[0][1]);return v!==null&&v>=0&&v<=100?v:null;
}
function displayedRate(theoretical,deviationPP){
 if(!Number.isFinite(theoretical)||!Number.isFinite(deviationPP))return null;
 const v=Math.round((theoretical+deviationPP)*100)/100;
 return v>=0&&v<=100?v:null;
}


function metricTokens(text){
 const s=vn(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return s.replace(/[^\p{L}\p{N}%.,]+/gu,' ').trim();
}
function metricStructure(text,name){
 const s=metricTokens(text);
 const compact=x=>x.replace(/[^\p{L}]/gu,'');
 const p=[...s.matchAll(/(?<![\d.,])(\d{1,3}(?:[.,]\d+)?)\s*%/g)];
 if(p.length!==1)return null;
 const prefix=compact(s.slice(0,p[0].index)),suffix=compact(s.slice(p[0].index+p[0][0].length));
 const expected=compact(name);
 if(![expected,expected+'i',expected+'info',expected+'help'].includes(prefix)||suffix||/\d/.test(s.slice(0,p[0].index)))return null;
 const value=number(p[0][1]);return value!==null&&value>=0&&value<=100?value:null;
}
function structuralMetric(panel,doc,name){
 const elements=Array.from(panel.querySelectorAll?.('*')||[]).filter(visible).slice(0,3500);
 const candidates=[], hints=[];
 const compact=x=>fold(x).replace(/[^\p{L}]/gu,'');
 const wanted=compact(name);
 for(const e of elements){
  if(/^(INPUT|TEXTAREA|SELECT|SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName))continue;
  const raw=vtext(e);
  if(raw.length>180||!compact(raw).includes(wanted))continue;
  const value=metricStructure(raw,name);
  if(value!==null){candidates.push(value);if(hints.length<6)hints.push({tag:e.tagName,value,source:'visible-text',...visualEvidence(e,doc)});}
 }
 return {nodeCount:elements.length,candidateCount:candidates.length,value:uniqueValue(candidates),ambiguous:new Set(candidates).size>1,evidence:hints};
}
function freshness(now,received,maxAge){
 if(!Number.isFinite(now)||!Number.isFinite(received)||received<=0||received>now)return 'unknown';
 return now-received>maxAge?'stale':'fresh';
}


function metricNeighborhood(panel,name){
 const compact=s=>fold(s).replace(/[^\p{L}]/gu,'');
 const wanted=compact(name),others=Object.values(fieldNames).map(compact).filter(x=>x!==wanted);
 const nodes=Array.from(panel.querySelectorAll?.('*')||[]).slice(0,3500), evidence=[],seen=new Set();
 let labelNodes=0,rawLabelNodes=0;
 const permitted=e=>!/^(INPUT|TEXTAREA|SELECT|SCRIPT|STYLE|NOSCRIPT|OPTION|IFRAME|OBJECT|EMBED)$/i.test(e.tagName||'');
 for(const node of nodes){
  if(!permitted(node))continue;
  const t=vtext(node),raw=vn(node.textContent||'');
  if(raw.length<=180&&compact(raw).includes(wanted))rawLabelNodes++;
  if(!visible(node)||t.length>180||!compact(t).includes(wanted))continue;
  labelNodes++;
  for(let p=node,depth=0;p&&depth<5&&(p===panel||panel.contains(p));p=p.parentElement,depth++){
   if(!permitted(p)||!visible(p))continue;
   const s=vtext(p),f=compact(s);
   if(s.length>220||others.some(x=>f.includes(x)))break;
   const vals=[...s.matchAll(/(?<![\d.,-])(\d{1,3}(?:[.,]\d+)?)\s*%/g)].map(m=>number(m[1])).filter(v=>v!==null&&v>=0&&v<=100);
   if(vals.length){const item={depth,percentages:vals.slice(0,6),exactLabel:metricStructure(s,name)!==null};const key=JSON.stringify(item);if(!seen.has(key)&&evidence.length<8){seen.add(key);evidence.push(item);}break;}
  }
 }
 return {labelNodes,rawLabelNodes,evidence};
}
function retryDelay(attempt,jitter=0){
 if(!Number.isInteger(attempt)||attempt<1||attempt>5||!Number.isFinite(jitter))return null;
 return 1000*2**(attempt-1)+Math.round(Math.max(0,Math.min(1,jitter))*250);
}
function contextDifference(snapshot,config){
 if(!snapshot||!config)return [];
 return [['market','symbol'],['strategy','kind'],['barrier','barrier']].flatMap(([k,c])=>{
  const value=snapshot[k]??snapshot.visualSelection?.[k]??null;
  return value!==null&&config[c]!=null&&value!==config[c]?[k]:[];
 });
}
function isPong(message,id){return message?.msg_type==='ping'&&message.ping==='pong'&&message.req_id===id;}


function metricLabelKey(text){
 const s=fold(text);
 const aliases={pressure:['pressao de perdedores','pressao dos perdedores'],pattern:['forca do padrao a b','forca do padrao'],virtualLoss:['progresso loss virtual','progresso do loss virtual','loss virtual'],cross:['sincronia cross market','sincroniza cross market','sincronia de cross market']};
 for(const [k,ns] of Object.entries(aliases))if(ns.some(n=>s===n||s===n+' i'||s===n+' info'))return k;
 return null;
}
function directLabel(e){
 const direct=Array.from(e.childNodes||[]).filter(n=>n.nodeType===3).map(n=>n.nodeValue||'').join(' ');
 return metricLabelKey(direct)||metricLabelKey(vtext(e));
}
function metricVisible(e,doc){
 if(!visible(e)||/^(INPUT|TEXTAREA|SELECT|SCRIPT|STYLE|NOSCRIPT|OPTION|IFRAME|OBJECT|EMBED)$/i.test(e.tagName||''))return false;
 for(let p=e;p&&p!==doc.body;p=p.parentElement){
  if(p.getAttribute?.('aria-hidden')==='true'||p.getAttribute?.('role')==='tooltip'||p.hidden)return false;
  const s=doc.defaultView?.getComputedStyle?.(p);
  if(s&&(s.visibility==='hidden'||s.display==='none'||s.opacity==='0'))return false;
 }
 return true;
}
function metricLeafPercent(e){
 const t=vn(e?.innerText||'');
 const m=t.match(/^(\d{1,3}(?:[.,]\d+)?)\s*%$/);
 if(!m)return null;
 const n=number(m[1]);return n!==null&&n>=0&&n<=100?n:null;
}
function metricAnchorScan(doc,panel){
 const all=Array.from(doc.querySelectorAll('*')).slice(0,7000);
 const labels=all.map(e=>({e,k:directLabel(e)})).filter(x=>x.k&&metricVisible(x.e,doc));
 const headings=all.filter(e=>labelIs(vtext(e),'analise do mercado ativo')&&metricVisible(e,doc));
 const out={};
 for(const key of Object.keys(fieldNames)){
  const matching=labels.filter(x=>x.k===key);
  const local=panel?matching.filter(x=>panel.contains(x.e)): [];
  const candidates=[],evidence=[];
  for(const {e} of local){
   for(let row=e,depth=0;row&&depth<6&&panel.contains(row);row=row.parentElement,depth++){
    const rowLabels=labels.filter(x=>row.contains(x.e));
    if(rowLabels.some(x=>x.k!==key))break;
    const vals=[row,...Array.from(row.querySelectorAll?.('*')||[])].filter(x=>metricVisible(x,doc)).map(metricLeafPercent).filter(v=>v!==null);
    if(!vals.length)continue;
    const unique=[...new Set(vals)];
    if(evidence.length<8)evidence.push({depth,percentages:unique.slice(0,6),ambiguous:unique.length!==1});
    if(unique.length===1)candidates.push(unique[0]);
    else candidates.push(...unique);
    break;
   }
  }
  // Outside the uniquely identified panel, count only; do not assign values.
  out[key]={globalLabels:matching.length,localLabels:local.length,globalHeadingCount:headings.length,candidateCount:candidates.length,value:uniqueValue(candidates),ambiguous:new Set(candidates).size>1,evidence};
 }
 return out;
}
function pingTiming(now,last,period=30000){
 if(!Number.isFinite(now)||!Number.isFinite(last)||last<=0||now<last)return null;
 const intervalMs=now-last;
 return {intervalMs,overdueMs:Math.max(0,intervalMs-period)};
}


function patternSectionCandidate(text){
 const t=vn(text).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const start=[...t.matchAll(/analise\s+do\s+mercado\s+ativo/g)];
 if(start.length!==1)return {value:null,reason:'heading-not-unique'};
 const section=t.slice(start[0].index+start[0][0].length).split(/top\s+oportunidades|historico\s+de\s+logs/i)[0];
 if(section.length>3000)return {value:null,reason:'section-too-large'};
 const anchors=[...section.matchAll(/pressao\s+d[eo]s?\s+perdedores|forca\s+do\s+padrao\s+a\s*(?:[→➜⇒⟶➝➔+\u2192>-]\s*)+\s*b|progresso\s+(?:do\s+)?loss\s+virtual|sincronia\s+(?:de\s+)?cross[\s-]+market/g)];
 const types=anchors.map(a=>a[0].startsWith('pressao')?'pressure':a[0].startsWith('forca')?'pattern':a[0].startsWith('progresso')?'virtualLoss':'cross');
 if(types.join(',')!=='pressure,pattern,virtualLoss,cross')return {value:null,reason:'four-anchors-not-unique'};
 const row=section.slice(anchors[1].index+anchors[1][0].length,anchors[2].index);
 if(row.length>180)return {value:null,reason:'row-too-large'};
 const matches=[...row.matchAll(/(?<![\d.,-])(\d{1,3}(?:[.,]\d+)?)\s*%/g)];
 if(matches.length!==1)return {value:null,reason:'percent-not-unique'};
 const v=number(matches[0][1]);
 if(v===null||v<0||v>100)return {value:null,reason:'percent-out-of-range'};
 return {value:v,reason:'ordered-four-labels'};
}
function patternGeometryCandidate(doc,panel){
 if(!panel||typeof panel.querySelectorAll!=='function')return {value:null,reason:'no-unique-panel',labels:0};
 const nodes=Array.from(panel.querySelectorAll('*')).slice(0,3500);
 const rect=e=>e.getBoundingClientRect?.();
 const visibleNodes=nodes.filter(e=>metricVisible(e,doc));
 const labels=visibleNodes.filter(e=>directLabel(e)==='pattern'||metricLabelKey(e.tagName?.toLowerCase()==='text'?e.textContent||'':'')==='pattern');
 const labelLeaves=labels.filter(e=>!labels.some(other=>other!==e&&e.contains(other)));
 if(labelLeaves.length!==1)return {value:null,reason:'pattern-label-not-unique',labels:labelLeaves.length};
 const l=rect(labelLeaves[0]),p=rect(panel);
 if(!l||!p||l.width<=0||l.height<=0||p.width<=0)return {value:null,reason:'geometry-unavailable',labels:1};
 const candidates=visibleNodes.map(e=>({e,v:metricLeafPercent(e),r:rect(e)})).filter(({v,r})=>v!==null&&r&&r.width>0&&r.height>0&&r.left>=l.right-2&&Math.abs((r.top+r.bottom-l.top-l.bottom)/2)<=Math.max(3,Math.min(8,l.height/2))&&r.right<=p.right+2&&r.right>=p.left+p.width*.65);
 const values=[...new Set(candidates.map(x=>x.v))];
 return {value:values.length===1?values[0]:null,reason:values.length===1?'same-line-right-percent':values.length?'ambiguous-right-percent':'right-percent-not-found',labels:1,count:values.length};
}
function focusedPattern(doc,panel,anchor){
 const section=patternSectionCandidate(doc.body?.innerText||'');
 const geometry=patternGeometryCandidate(doc,panel);
 const values=[section.value,geometry.value,anchor?.value].filter(v=>v!==null&&v!==undefined);
 const conflict=anchor?.ambiguous===true||geometry.reason==='ambiguous-right-percent'||new Set(values).size>1;
 return {value:!conflict?uniqueValue(values):null,conflict,sources:{section,geometry,anchor:anchor?.value??null}};
}


function metricDisplayCandidate(field,panelFound){
 const a=field?.anchor,f=field?.focused,valid=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100;
 if(!panelFound)return {value:null,status:'no-panel'};
 if(a?.ambiguous||field?.structural?.ambiguous||f?.conflict)return {value:null,status:'conflict'};
 if(!a||a.localLabels!==1||a.globalHeadingCount!==1||a.candidateCount!==1||!valid(a.value))return {value:null,status:'unknown'};
 if(!Array.isArray(a.evidence)||a.evidence.length!==1||a.evidence[0].ambiguous!==false||!Array.isArray(a.evidence[0].percentages)||a.evidence[0].percentages.length!==1||a.evidence[0].percentages[0]!==a.value)return {value:null,status:'unknown'};
 if([field.value,field.structural?.value,f?.value].filter(valid).some(v=>v!==a.value))return {value:null,status:'conflict'};
 return {value:a.value,status:'anchor-candidate'};
}
function metricDisplayText(field,value){
 if(field?.status==='conflict')return 'Divergência de leitura';
 if(typeof value==='number'&&Number.isFinite(value))return String(value)+'%';
 if(field?.status==='anchor-candidate'&&typeof field.value==='number')return String(field.value)+'% (candidato)';
 return 'Não identificado';
}

function scopedVision(r,doc){
 const nodes=Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6,section,article,header,main,[role=heading],span,div,p,label,small,strong,b,button,[role=button],a,li,td,dt,dd')).filter(visible).slice(0,3500);
 const names=Object.values(fieldNames);
 const headings=nodes.filter(e=>labelIs(vtext(e),'analise do mercado ativo'));
 const panels=[];
 for(const h of headings){
  let e=h;
  for(let i=0;i<12&&e&&e!==doc.body;i++,e=e.parentElement){
   const t=fold(vtext(e));if(t.length>4200)break;
   if(t.includes('score de oportunidade')&&names.some(n=>t.includes(n))&&/momento (?:p|para) entrar/.test(t)){panels.push(e);break;}
  }
 }
 // Nested duplicate heading elements are harmless if they identify the same panel.
 const panel=panels.length&&panels.every(e=>e===panels[0])?panels[0]:null;
 const diag={schema:8,panelFound:!!panel,headingCount:headings.length,panelCandidates:new Set(panels).size,fields:{},gate:{labelCount:0,state:null},selection:{}};
 const scoped=panel?nodes.filter(e=>panel.contains(e)):nodes;
 const anchors=metricAnchorScan(doc,panel);
 for(const [key,name] of Object.entries(fieldNames)){
  const labels=scoped.filter(e=>labelIs(vtext(e),name)||metricRow(vtext(e),name)!==null);
  const vals=[],evidence=[];
  for(const e of labels){
   let row=e;
   for(let i=0;i<7&&row&&row!==doc.body&&(!panel||panel.contains(row));i++,row=row.parentElement){
    const raw=vtext(row),f=fold(raw);
    if(raw.length>220||names.filter(n=>f.includes(n)).length>1)break;
    const val=metricRow(raw,name);
    if(val!==null){vals.push(val);if(evidence.length<5)evidence.push({depth:i,value:val,...visualEvidence(row,doc)});break;}
   }
  }
  // Never use global label matches as confirmation without a unique active panel.
  const value=uniqueValue(vals);
  if(panel&&value!==null)r[key]=value;
  else if(vals.length>0&&value===null)r[key]=null;
  const structural=panel?structuralMetric(panel,doc,name):null;
  if(structural?.ambiguous||(structural?.value!=null&&r[key]!=null&&r[key]!==structural.value))r[key]=null;
  else if(panel&&r[key]==null&&structural?.value!=null&&vals.length===0)r[key]=structural.value;
  const anchor=anchors[key];
  // Anchor-derived values remain diagnostic candidates until browser calibration.
  const focused=key==='pattern'?focusedPattern(doc,panel,anchor):null;
  diag.fields[key]={anchor,focused,labelCount:labels.length,candidateCount:vals.length,value:r[key]??null,unconfirmedCandidate:panel?null:value,evidence,structural,neighborhood:panel?metricNeighborhood(panel,name):null};
 }
 if(panel){
  const gates=[];
  for(const e of scoped){
   if(!/^momento (?:p|para) entrar(?: manual)?$/.test(fold(vtext(e))))continue;
   diag.gate.labelCount++;
   let row=e.parentElement;
   for(let i=0;i<7&&row&&panel.contains(row);i++,row=row.parentElement){
    const raw=vtext(row);if(raw.length>240)break;
    const match=raw.match(/momento\s+(?:p\s*\/?\s*|para\s+)entrar(?:\s*\(manual\))?\s*([\s\S]*)/i);
    if(!match)continue;const g=panelGate(match[1]);if(g){gates.push(g);break;}
   }
  }
  const g=uniqueValue(gates);
  if(g!==null)r.entryGate=g;
  else if(gates.length>0)r.entryGate=null;
  const cls=scoped.map(e=>fold(vtext(e))).filter(t=>/^(?:compra forte|compra|neutro|evitar|venda forte|venda)$/.test(t));
  const c=uniqueValue(cls);if(c!==null)r.classification=c.toUpperCase();
 }
 diag.gate.state=r.entryGate??null;
 function group(label,accept,minOptions){
  const hs=nodes.filter(e=>label(fold(vtext(e))));
  const groups=[];
  for(const h of hs){
   let p=h.parentElement;
   for(let depth=0;depth<9&&p&&p!==doc.body;depth++,p=p.parentElement){
    const candidates=nodes.filter(e=>p.contains(e)&&e!==h&&accept(vtext(e))!==null);
    const options=[...new Set(candidates.map(e=>accept(vtext(e))))];
    if(options.length>=minOptions){
     groups.push({root:p,candidates,options});break;
    }
   }
  }
  const roots=[...new Set(groups.map(g=>g.root))];
  const all=groups.flatMap(g=>g.candidates);
  const strong=[...new Set(all.filter(semantic).map(e=>accept(vtext(e))))];
  const weak=[...new Set(all.filter(classSelected).map(e=>accept(vtext(e))))];
  const evidence=[];
  for(const g of groups.slice(0,3)){
   const entries=[];
   for(const value of g.options.slice(0,12)){
    const candidates=g.candidates.filter(e=>accept(vtext(e))===value);
    const ordered=candidates.sort((a,b)=>Number(semantic(b))-Number(semantic(a))+Number(b.tagName==='BUTTON')-Number(a.tagName==='BUTTON'));
    const unique=[];
    for(const e of ordered){
     const ev=visualEvidence(e,doc);if(!unique.some(x=>JSON.stringify(x)===JSON.stringify(ev)))unique.push(ev);
     if(unique.length===3)break;
    }
    entries.push({option:value,elements:unique});
   }
   evidence.push(entries);
  }
  return {value:roots.length===1&&strong.length===1?strong[0]:null,labelCount:hs.length,groups:roots.length,semanticCount:strong.length,classCount:weak.length,classCandidate:weak.length===1?weak[0]:null,evidence};
 }
 const strategy=group(t=>t==='estrategia',t=>/^(OVER|UNDER|DIFFER|COMBO)$/i.test(t)?t.toLowerCase():null,3);
 const barrier=group(t=>t==='digito alvo',t=>/^[0-9]$/.test(t)?Number(t):null,10);
 const marketCode=t=>{const f=fold(t),m=f.match(/^(?:indice de )?volatilidade (100|75|50|25|10)(?:\s|$)/);return m?'R_'+m[1]:/^bear market(?:\s|$)/.test(f)?'RDBEAR':/^bull market(?:\s|$)/.test(f)?'RDBULL':null;};
 const market=group(t=>t==='mercados'||t==='analise de mercado em tempo real'||t==='ia cross market score de oportunidade',marketCode,3);
 for(const [k,x] of Object.entries({strategy,barrier,market})){
  if(x.value!==null)r[k]=x.value;
  else if(x.semanticCount>1||x.groups>1)r[k]=null;
  const css=r.version==='Bear Bot Ultra 10.0'?visualCandidate(x.evidence,k):null;
  const conflict=r[k]!=null&&css!=null&&r[k]!==css;
  if(conflict)r[k]=null;
  diag.selection[k]={...x,value:r[k]??null,visualCandidate:conflict?null:css,conflict};
 }
 const keys=['market','strategy','barrier','pressure','pattern','virtualLoss','cross','classification','entryGate'];
 r.visionQuality={identified:keys.filter(k=>r[k]!==null&&r[k]!==undefined).length,total:keys.length};
 r.visualSelection=Object.fromEntries(Object.entries(diag.selection).map(([k,x])=>[k,x.visualCandidate??null]));
 r.displayedMarketRate=displayedRate(r.theoretical,r.deviationPP);
 r.visionQuality.visualCandidates=Object.entries(r.visualSelection).filter(([k,v])=>v!==null&&r[k]==null).length;
 r.metricCandidates=Object.fromEntries(Object.entries(diag.fields).map(([k,f])=>[k,metricDisplayCandidate(f,diag.panelFound)]));
 r.visionQuality.metricCandidates=Object.entries(r.metricCandidates).filter(([k,x])=>x.status==='anchor-candidate'&&r[k]==null).length;
 r.visionDiagnostic=diag;return r;
}


// Observational only: independently scoped market cards and displayed ranking, never a selection rule.
const marketIds=['R_100','R_75','R_50','R_25','R_10','RDBEAR','RDBULL'];
function marketLabel(v){const f=fold(v);const m=f.match(/^(?:indice de )?volatilidade (100|75|50|25|10)$/);return m?'R_'+m[1]:/^bear market(?: index)?$/.test(f)?'RDBEAR':/^bull market(?: index)?$/.test(f)?'RDBULL':null;}
function marketOverview(text,snapshot={}){
 const t=vn(text),m=t.match(/IA CROSS.MARKET\s*[—–-]\s*SCORE DE OPORTUNIDADE/i);
 const rows=Object.fromEntries(marketIds.map(id=>[id,{symbol:id,quote:null,cardScore:null,rank:null,rankScore:null,source:'unknown'}]));
 const seen=new Map();
 const label='(?:Índice de )?Volatilidade (?:100|75|50|25|10)(?!\\d)|Bear Market(?: Index)?|Bull Market(?: Index)?';
 if(m){
  const cards=t.slice(m.index+m[0].length).split(/Distribuição dos últimos ticks|Análise do mercado ativo|Últimas operações|Top oportunidades/i)[0];
  const hits=[...cards.matchAll(new RegExp(label,'gi'))];
  for(let i=0;i<hits.length;i++){
   const x=hits[i],id=marketLabel(x[0]);if(!id)continue;
   const body=cards.slice(x.index+x[0].length,hits[i+1]?.index??cards.length);
   const q=body.match(/Último\s*:\s*(\d+(?:[.,]\d+)?)(?![\d.,])/i);
   const s=body.match(/^\s*(\d{1,3})\s*(?:[%✓✔★☆●○🔴🟢\s–—-]*)(?:COMPRA FORTE|COMPRA|NEUTRO|EVITAR|VENDA FORTE|VENDA)\b/i);
   if(!q)continue;
   const val={quote:q[1].replace(',','.'),cardScore:s&&Number(s[1])<=100?Number(s[1]):null};
   if(seen.has(id)&&JSON.stringify(seen.get(id))!==JSON.stringify(val))seen.set(id,null);else if(!seen.has(id))seen.set(id,val);
  }
 }
 for(const [id,v] of seen)if(v)Object.assign(rows[id],v,{source:'card-text-candidate'});
 const rank=t.match(/Top oportunidades/i),ranked=new Map();
 if(rank){
  const section=t.slice(rank.index+rank[0].length).split(/Histórico de logs|Últimas operações/i)[0];
  const re=new RegExp('(?:^|\\s)([1-7])\\s*[º°]\\s*('+label+')\\s+(\\d{1,3})(?![\\d.,])','gi');
  for(const a of section.matchAll(re)){const id=marketLabel(a[2]),n=Number(a[3]);if(!id||n>100)continue;const v={rank:Number(a[1]),rankScore:n};if(ranked.has(id)&&JSON.stringify(ranked.get(id))!==JSON.stringify(v))ranked.set(id,null);else if(!ranked.has(id))ranked.set(id,v);}
  for(const [id,v] of ranked)if(v&&[...ranked.values()].filter(x=>x?.rank===v.rank).length===1)Object.assign(rows[id],v);
 }
 const strong=marketIds.includes(snapshot.market)?snapshot.market:null,candidate=marketIds.includes(snapshot.visualSelection?.market)?snapshot.visualSelection.market:null;
 const conflict=snapshot.visionDiagnostic?.selection?.market?.conflict===true||(strong&&candidate&&strong!==candidate);
 return {scope:'observational-candidates-only',focus:conflict?null:strong||candidate,focusSource:conflict?'conflict':strong?'reader':candidate?'css-candidate':'unknown',rows:Object.values(rows),note:'Ranking, foco e gate são independentes. Sem sinal operacional.'};
}

const api={marketOverview,marketIds,extract,digit,outcome,visibleAnalysis,enrichDOM,percentAfterLabel,panelGate,uniqueValue,fold,safeStyle,visualCandidate,metricRow,displayedRate,metricStructure,structuralMetric,freshness,metricNeighborhood,retryDelay,contextDifference,isPong,metricLabelKey,metricLeafPercent,metricAnchorScan,pingTiming,patternSectionCandidate,patternGeometryCandidate,focusedPattern,metricDisplayCandidate,metricDisplayText};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBear=api;
})(globalThis);
