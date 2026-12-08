'use strict';
// Only visible text and explicitly allowlisted button labels are returned.
// Never read input values, cookies, localStorage or authentication data.
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 if(sender.id!==chrome.runtime.id||message?.type!=='PROBEAR_SNAPSHOT')return;
 if(!['bearbotpro.com.br','www.bearbotpro.com.br'].includes(location.hostname))return;
 const buttons=Array.from(document.querySelectorAll('button,[role=button]')).filter(e=>e.getClientRects().length>0).map(e=>({label:(e.innerText||'').trim().replace(/\s+/g,' '),disabled:e.disabled||e.getAttribute('aria-disabled')==='true'}));
 const snapshot=ProBear.extract(document.body?.innerText||'',buttons);
 reply({...snapshot,observedAt:new Date().toISOString()});
});
