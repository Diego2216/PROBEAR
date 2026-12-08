(function(root){
'use strict';
async function read(api,tab,isBear){
 const send=()=>api.tabs.sendMessage(tab,{type:'PROBEAR_SNAPSHOT'},{frameId:0});
 try{const result=await send();if(!result)throw Error('Leitor sem resposta');return result;}
 catch(e){
  if(!/Receiving end does not exist|Could not establish connection|message port closed|Leitor sem resposta/i.test(String(e?.message||e)))throw e;
  const target=await api.tabs.get(tab);
  if(!isBear(target.url))throw Error('A aba não está em uma página autorizada do Bear Bot.');
  try{await api.scripting.executeScript({target:{tabId:tab,frameIds:[0]},world:'ISOLATED',files:['core.js','observer.js']});}
  catch{throw Error('Não foi possível carregar o leitor. Verifique o acesso da extensão ao site Bear Bot e recarregue a página.');}
  const result=await send();if(!result)throw Error('Leitor sem resposta após recuperação.');return result;
 }
}
const api={read};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearRecovery=api;
})(globalThis);
