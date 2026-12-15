(function(root){
'use strict';
const day=86400000;
function historical(review,scores,capturedAt,confirmed,now=Date.now()){
 if(!Number.isSafeInteger(now)||!Number.isSafeInteger(capturedAt)||capturedAt<=0||capturedAt>now||now-capturedAt>30*day)throw Error('Horário histórico inválido (até 30 dias).');
 const observation=review.build(scores,capturedAt,confirmed,capturedAt);
 return {archiveSchema:1,scope:'historical-only',reviewedAt:now,source:'manual',capturedAt:observation.capturedAt,rows:observation.rows};
}
function rectangle(x,y,width,height,imageWidth,imageHeight){
 if(![x,y,width,height,imageWidth,imageHeight].every(Number.isSafeInteger)||x<0||y<0||width<1||height<1||width>1200||height>400||imageWidth<1||imageHeight<1||imageWidth*imageHeight>16000000||x+width>imageWidth||y+height>imageHeight)throw Error('Recorte inválido ou fora dos limites.');
 return {x,y,width,height};
}
function pgm(rgba,width,height){
 rectangle(0,0,width,height,width,height);
 if(!(rgba instanceof Uint8ClampedArray)||rgba.length!==width*height*4)throw Error('Pixels inválidos.');
 const header=new TextEncoder().encode('P5\n'+width+' '+height+'\n255\n'),out=new Uint8Array(header.length+width*height);out.set(header);
 for(let i=0;i<width*height;i++){
  const j=i*4,a=rgba[j+3]/255,gray=(299*rgba[j]+587*rgba[j+1]+114*rgba[j+2])/1000;
  out[header.length+i]=Math.round(gray*a+255*(1-a));
 }
 return out;
}
const api={historical,rectangle,pgm};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ProBearVisualTools=api;
})(globalThis);
