(function(root){
'use strict';
const clean = s => String(s || '').replace(/\s+/g,' ').trim();
const number = s => {const v=Number(String(s).replace(',','.'));return Number.isFinite(v)?v:null;};
function extract(text,buttons=[]){
 const t=clean(text);
 const read=(label,suffix='')=>{const re=new RegExp(label+'\\s*(?:[?:]\\s*)?(?:[:?]\\s*)?([0-9]+(?:[.,][0-9]+)?)'+suffix,'i');const m=t.match(re);return m?number(m[1]):null;};
 let account='unknown';
 if(/conta\s*desconectad[ao]|nenhuma conta Deriv conectada|conta Deriv não está conectada/i.test(t)) account='disconnected';
 else if(/conta\s*simulação|conta\s*demo/i.test(t)) account='demo_or_simulation';
 else if(/conta\s*real/i.test(t)) account='real_label';
 const market=t.match(/(?:volatilidade selecionada|mercado ativo)\s*:\s*(R_\d+|RDBEAR|RDBULL)/i);
 const v=t.match(/Bear Bot (?:Ultra|Differ)(?:\s+[\d.]+)?/i);
 return {account,version:v?v[0]:null,market:market?market[1].toUpperCase():null,score:read('Score de oportunidade'),pressure:read('Pressão de Perdedores','\\s*%'),pattern:read('Força do Padrão A\\s*(?:→|➜|->)\\s*B','\\s*%'),virtualLoss:read('Progresso Loss Virtual','\\s*%'),cross:read('Sincronia Cross.Market','\\s*%'),hit:read('Assertividade(?: da estratégia agora)?','\\s*%'),buttons:buttons.filter(b=>/^(Entrar Agora|Zerar Gale|Analisar mercados|Entrar no alvo recomendado|Comprar Acima|Comprar Abaixo)$/i.test(b.label)).map(b=>({label:b.label,disabled:!!b.disabled}))};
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
const api={extract,digit,outcome};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBear=api;
})(globalThis);
