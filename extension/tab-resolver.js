(function(root){
'use strict';
function isBear(url){return typeof url==='string'&&/^https:\/\/(?:www\.)?bearbotpro\.com\.br(?:\/|$)/i.test(url)&&!/^https:\/\/(?:www\.)?bearbotpro\.com\.br\/(?:login|register|cadastro)(?:[/?#]|$)/i.test(url);}
function choose(tabs,preferred){const valid=tabs.filter(t=>Number.isInteger(t.id)&&isBear(t.url));const exact=valid.find(t=>t.id===preferred);return {tabs:valid,id:exact?exact.id:valid.length===1?valid[0].id:null};}
const api={isBear,choose};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearTabs=api;
})(globalThis);
