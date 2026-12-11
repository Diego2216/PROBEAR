(function(root){
'use strict';
// Synthetic presentation fixtures only. No live service, account, order or network calls.
function run(core,markets){
 const tests=[];
 function check(name,fn){try{if(fn()!==true)throw Error('unexpected result');tests.push({name,ok:true});}catch(e){tests.push({name,ok:false,error:String(e.message||e)});}}
 const sample='IA CROSS-MARKET — SCORE DE OPORTUNIDADE Volatilidade 100 40 NEUTRO Último: 123.45 Volatilidade 25 60 NEUTRO Último: 234.56 Distribuição dos últimos ticks Top oportunidades 1º Volatilidade 25 60 2º Volatilidade 100 40 Histórico de logs';
 const row=(v,s)=>v.rows.find(x=>x.symbol===s);
 check('Sete linhas; campos não observados permanecem vazios',()=>{const v=core.marketOverview(sample,{market:'R_100'});return v.rows.length===7&&row(v,'RDBULL').quote===null;});
 check('Foco e posição exibida não são confundidos',()=>{const v=core.marketOverview(sample,{market:'R_100'});return v.focus==='R_100'&&row(v,'R_25').rank===1;});
 check('Conflito de foco não é resolvido por suposição',()=>core.marketOverview(sample,{market:'R_100',visualSelection:{market:'R_25'}}).focus===null);
 check('Leitura fora da seção não é atribuída ao cartão',()=>row(core.marketOverview('Volatilidade 100 40 NEUTRO Último: 123.45'),'R_100').quote===null);
 check('Dados de símbolos distintos não são misturados',()=>{const s=markets.create();markets.accept(s,{symbol:'R_100',epoch:1,quote:123.45,pip_size:2},100,core);return s.R_100.digits.length===1&&s.R_25.digits.length===0;});
 check('Duplicata não incrementa a amostra',()=>{const s=markets.create(),t={symbol:'R_100',epoch:1,quote:123.45,pip_size:2};markets.accept(s,t,100,core);return markets.accept(s,t,101,core)===false&&s.R_100.digits.length===1;});
 check('Cotação vencida não aparece como atual',()=>{const s=markets.create();markets.accept(s,{symbol:'R_100',epoch:1,quote:123.45,pip_size:2},100,core);return row(markets.view(s,null,6000,true),'R_100').publicQuote===null;});
 check('Desconexão oculta cotação atual',()=>{const s=markets.create();markets.accept(s,{symbol:'R_100',epoch:1,quote:123.45,pip_size:2},100,core);const v=markets.view(s,null,200,false);return row(v,'R_100').feedStatus==='offline'&&row(v,'R_100').publicQuote===null&&v.externalExecution===false;});
 return {scope:'synthetic-presentation-only',externalExecution:false,passed:tests.filter(x=>x.ok).length,total:tests.length,tests};
}
if(typeof module!=='undefined'&&module.exports){module.exports={run};return;}
const button=document.getElementById('run'),out=document.getElementById('result'),summary=document.getElementById('summary');
button.addEventListener('click',()=>{const r=run(root.ProBear,root.ProBearMarkets);summary.textContent=r.passed+'/'+r.total+' verificações aprovadas';out.replaceChildren();for(const t of r.tests){const li=document.createElement('li');li.textContent=(t.ok?'PASS — ':'FAIL — ')+t.name+(t.error?' | '+t.error:'');out.append(li);}});
})(globalThis);
