(function(){
'use strict';
// No input values, credentials, cookies or page storage are accessed.
if(!['bearbotpro.com.br','www.bearbotpro.com.br'].includes(location.hostname)||location.protocol!=='https:')return;
if(globalThis.__probearObserverListener){try{chrome.runtime.onMessage.removeListener(globalThis.__probearObserverListener);}catch{}}
if(globalThis.__probearMutationObserver)globalThis.__probearMutationObserver.disconnect();
let revision=0;
const mutations=new MutationObserver(records=>{revision+=records.length;});
mutations.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','aria-selected','aria-pressed','data-state']});
globalThis.__probearMutationObserver=mutations;
const listener=(message,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||message?.type!=='PROBEAR_SNAPSHOT')return;
 const buttons=Array.from(document.querySelectorAll('button,[role=button]')).filter(e=>e.getClientRects().length>0).map(e=>({label:(e.innerText||'').trim().replace(/\s+/g,' '),disabled:e.disabled||e.getAttribute('aria-disabled')==='true'}));
 const captureStarted=Date.now();
 const snapshot=ProBear.enrichDOM(ProBear.extract(document.body?.innerText||'',buttons),document);
 snapshot.multiMarket=ProBear.marketOverview(document.body?.innerText||'',snapshot);
 snapshot.visionDiagnostic.captureDurationMs=Date.now()-captureStarted;
 snapshot.visionDiagnostic.domRevision=revision;
 reply({...snapshot,observedAt:new Date(captureStarted).toISOString()});
};
globalThis.__probearObserverListener=listener;
chrome.runtime.onMessage.addListener(listener);
})();
