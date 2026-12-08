/* Presentation adapter: only observes existing rendered DOM; never calls trading or research modules. */
(function(){
'use strict';
const byId=id=>document.getElementById(id);
const root=document.documentElement;
const theme=byId('uiTheme'),motion=byId('uiMotion');
const themes=['crimson','obsidian','blue'];
const key='probear-visual-preferences-v1';
try{const saved=JSON.parse(localStorage.getItem(key)||'{}');if(themes.includes(saved.theme))theme.value=saved.theme;motion.checked=saved.reduced===true;}catch{}
function applyPreferences(){
 root.dataset.theme=themes.includes(theme.value)?theme.value:'crimson';
 root.dataset.reducedMotion=String(motion.checked);
 try{localStorage.setItem(key,JSON.stringify({theme:root.dataset.theme,reduced:motion.checked}));}catch{}
}
theme.addEventListener('change',applyPreferences);motion.addEventListener('change',applyPreferences);applyPreferences();
const text=id=>byId(id)?.textContent?.trim()||'';
function node(id,state,label){
 const el=byId(id),b=el?.querySelector('b');if(!b)return;
 if(el.dataset.state!==state)el.dataset.state=state;
 if(b.textContent!==label)b.textContent=label;
}
function render(){
 const freshness=text('dataFreshness'),feed=text('feedStatus'),observer=text('observerStatus'),mode=text('labMode');
 if(freshness.startsWith('Observer: atual ·')&&observer.startsWith('Leitura recebida'))node('uiObserver','active','Leitura atual');
 else if(freshness.startsWith('Observer: desatualizado'))node('uiObserver','warning','Desatualizado');
 else if(freshness.startsWith('Observer: manual/parado'))node('uiObserver','unknown','Manual / parado');
 else node('uiObserver','unknown','Sem leitura atual');
 if(feed.startsWith('Tick válido')&&freshness.endsWith('Feed: atual'))node('uiFeed','active','Tick atual');
 else if(feed.startsWith('Reconexão')||feed.startsWith('Conectando')||feed.startsWith('WebSocket aberto'))node('uiFeed','warning','Aguardando');
 else if(feed.startsWith('Erro')||feed.startsWith('Limite de'))node('uiFeed','error','Interrompido');
 else if(feed==='Desconectado')node('uiFeed','unknown','Desconectado');
 else node('uiFeed','warning','Sem tick atual');
 if(mode==='EMERGÊNCIA — TRAVADO')node('uiShadow','error','Emergência');
 else if(mode==='OBSERVANDO')node('uiShadow','active','Observando');
 else if(mode==='PAUSADO')node('uiShadow','warning','Pausado');
 else if(mode==='PARADO')node('uiShadow','unknown','Parado');
 else node('uiShadow','unknown','Indisponível');
 const digits=[...byId('digits').children].map(el=>el.textContent.trim());
 const path=digits.length>1&&digits.every(d=>/^[0-9]$/.test(d))&&feed.startsWith('Tick válido')&&freshness.endsWith('Feed: atual')?digits.map((d,i)=>(i?'L':'M')+(180*i/(digits.length-1)).toFixed(2)+' '+(22-20*Number(d)/9).toFixed(2)).join(' '):'';
 const line=byId('uiTickLine');if(line.getAttribute('d')!==path)line.setAttribute('d',path);
}
let queued=false;
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;render();});}
const observer=new MutationObserver(schedule);
for(const id of ['dataFreshness','feedStatus','observerStatus','labMode','digits']){const el=byId(id);if(el)observer.observe(el,{childList:true,characterData:true,subtree:true});}
render();
})();
