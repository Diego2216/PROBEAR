(function(root){
'use strict';
const APP_ID='35aRJAryVAXqX2nZbIJ1J';
const ENDPOINT='https://api.derivws.com/trading/v1/options/accounts';
function demoAccounts(payload){
 if(!payload||!Array.isArray(payload.data))throw Error('Formato de resposta não reconhecido.');
 return payload.data.filter(a=>a&&a.account_type==='demo'&&a.status==='active'&&typeof a.account_id==='string'&&a.account_id.length>0).map(a=>({maskedId:'••••'+a.account_id.slice(-4),balance:(typeof a.balance==='number'||(typeof a.balance==='string'&&a.balance.trim()!==''))&&Number.isFinite(Number(a.balance))?Number(a.balance):null,currency:typeof a.currency==='string'&&/^[A-Z]{3}$/.test(a.currency)?a.currency:null}));
}
async function lookup(token,fetcher=fetch,signal){
 if(typeof token!=='string'||!/^pat_[A-Za-z0-9_-]+$/.test(token))throw Error('Informe um PAT válido, gerado na Deriv.');
 const response=await fetcher(ENDPOINT,{method:'GET',headers:{Authorization:'Bearer '+token,'Deriv-App-ID':APP_ID,Accept:'application/json'},credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});
 if(!response.ok)throw Error(response.status===401?'401 — autenticação recusada. Confira o PAT e App ID.':response.status===403?'403 — permissão insuficiente. A consulta exige o escopo trade da Deriv.':'API indisponível (HTTP '+response.status+').');
 return demoAccounts(await response.json());
}
if(typeof module!=='undefined'&&module.exports){module.exports={demoAccounts,lookup};return;}
const el=id=>document.getElementById(id);
let controller=null;
function clear(){if(controller)controller.abort();controller=null;el('demoPat').value='';el('demoAccounts').replaceChildren();el('demoStatus').textContent='Não consultada';el('demoCheck').disabled=false;}
el('demoClear').onclick=clear;
el('demoCheck').onclick=async()=>{
 if(controller)return;
 let token=el('demoPat').value.trim();el('demoPat').value='';
 const active=new AbortController();controller=active;
 el('demoCheck').disabled=true;el('demoAccounts').replaceChildren();el('demoStatus').textContent='Consultando Deriv...';
 const timer=setTimeout(()=>active.abort(),15000);
 try{
 const accounts=await lookup(token,fetch,active.signal);
 if(controller!==active)return;
 el('demoStatus').textContent=accounts.length?'Conta(s) DEMO confirmada(s) na consulta: '+accounts.length:'Nenhuma conta DEMO ativa identificada; acesso bloqueado.';
 for(const a of accounts){const li=document.createElement('li');li.textContent='DEMO '+a.maskedId+' · '+(a.balance===null||a.currency===null?'Saldo não informado':a.balance.toLocaleString('pt-BR',{minimumFractionDigits:2})+' '+a.currency);el('demoAccounts').append(li);}
 }catch(e){if(controller===active)el('demoStatus').textContent=e.name==='AbortError'?'Consulta interrompida ou expirou.':e instanceof TypeError?'Falha de rede ou resposta inválida.':String(e.message).slice(0,180);}
 finally{token='';clearTimeout(timer);if(controller===active){controller=null;el('demoCheck').disabled=false;}}
};
})(globalThis);
