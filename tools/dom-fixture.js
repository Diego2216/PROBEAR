(function(){
'use strict';
const $=id=>document.getElementById(id);
let active=false,events=0;
function render(){
 $('status').textContent=active?'Fixture ativa':'Parado';
 $('reader').textContent=active?'Amostra fictícia':'Indisponível';
 $('connection').textContent=active?'Simulada':'Offline';
 $('audit').textContent=events+' eventos';
 $('start').disabled=active;$('stop').disabled=!active;
}
function change(value){if(active!==value){active=value;events++;}render();}
$('start').addEventListener('click',()=>change(true));
$('stop').addEventListener('click',()=>change(false));
function verify(){
 const prior={active,events},checks=[];
 const check=(name,fn)=>{try{checks.push({name,ok:fn()===true});}catch{checks.push({name,ok:false});}};
 try{
  active=false;events=0;render();
  check('IDs únicos',()=>{const ids=[...document.querySelectorAll('[id]')].map(x=>x.id);return ids.length===new Set(ids).size;});
  check('Controles iniciais coerentes',()=>!$('start').disabled&&$('stop').disabled);
  $('start').click();
  check('Evento local atualiza a interface',()=>$('status').textContent==='Fixture ativa'&&$('reader').textContent==='Amostra fictícia');
  check('Controles ativos coerentes',()=>$('start').disabled&&!$('stop').disabled);
  $('start').click();
  check('Controle desabilitado não duplica evento',()=>events===1);
  $('stop').click();
  check('Parada restaura estado offline',()=>$('connection').textContent==='Offline'&&$('reader').textContent==='Indisponível'&&events===2);
  check('Mensagens de status identificadas',()=>['status','summary'].every(id=>$(id).getAttribute('role')==='status'));
  check('Sem rolagem horizontal do documento',()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth);
 }finally{active=prior.active;events=prior.events;render();}
 const passed=checks.filter(x=>x.ok).length;
 $('summary').textContent=passed+'/'+checks.length+' verificações aprovadas';
 $('summary').dataset.result=passed===checks.length?'pass':'fail';
 $('results').replaceChildren(...checks.map(x=>{const li=document.createElement('li');li.textContent=(x.ok?'PASS — ':'FAIL — ')+x.name;return li;}));
}
$('run').addEventListener('click',verify);render();
if(new URLSearchParams(location.search).get('autorun')==='1')verify();
})();
