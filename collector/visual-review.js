(function(root){
'use strict';
const symbols=Object.freeze(['R_100','R_75','R_50','R_25','R_10','RDBEAR','RDBULL']);
function build(scores,capturedAt,confirmed,now=Date.now()){
 if(confirmed!==true)throw Error('Confirme a revisão visual.');
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(capturedAt)||capturedAt<=0||capturedAt>now||now-capturedAt>60000)throw Error('Captura inválida ou expirada; não altere a hora original.');
 if(!Array.isArray(scores)||scores.length!==7)throw Error('Revise os sete campos.');
 const rows=symbols.map((symbol,i)=>{
  const v=scores[i];if(typeof v!=='string'||(v!==''&&!/^(?:0|[1-9][0-9]?|100)$/.test(v)))throw Error('Score inválido em '+symbol);
  return {symbol,displayedScore:v===''?null:Number(v)};
 });
 return {schema:1,source:'manual',capturedAt,rows};
}
const api={symbols,build};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearVisualReview=api;
})(globalThis);
