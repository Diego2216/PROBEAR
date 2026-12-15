'use strict';
// One manually cropped numeric field, offline only. Never submits a candidate.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const MAX=2*1024*1024;
function parseCandidate(tsv){
 if(typeof tsv!=='string'||tsv.length>65536)return null;
 const lines=tsv.trimEnd().split(/\r?\n/);
 if(lines.shift()!=='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext')return null;
 const words=[];
 for(const line of lines){const cols=line.split('\t');if(cols.length!==12)return null;if(cols[0]==='5'&&cols[11]!=='')words.push(cols);}
 if(words.length!==1)return null;
 const [, , , , , , , , , , confidence,value]=words[0];
 if(!/^(?:0|[1-9][0-9]?|100)$/.test(value)||!/^\d+(?:\.\d+)?$/.test(confidence)||Number(confidence)<85||Number(confidence)>100)return null;
 return {candidate:Number(value),confidence:Number(confidence),requiresReview:true};
}
function recognizeCrop(filename,{engine='tesseract'}={}){
 const fd=fs.openSync(filename,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));let bytes;
 try{const stat=fs.fstatSync(fd);if(!stat.isFile()||stat.size<1||stat.size>MAX)throw Error('invalid crop');const b=Buffer.alloc(MAX+1);let n=0,k;while(n<b.length&&(k=fs.readSync(fd,b,n,b.length-n,null))>0)n+=k;if(n>MAX)throw Error('invalid crop');bytes=b.subarray(0,n);}finally{fs.closeSync(fd);}
 // Input restricted to small binary PGM crops: dimensions and byte count checked before decoding.
 const head=bytes.subarray(0,100).toString('ascii');const m=/^P5\n([1-9]\d{0,3}) ([1-9]\d{0,3})\n255\n/.exec(head);
 if(!m||Number(m[1])>1200||Number(m[2])>400||bytes.length!==m[0].length+Number(m[1])*Number(m[2]))throw Error('expected bounded PGM crop');
 const run=spawnSync(engine,['stdin','stdout','-l','eng','--psm','7','tsv'],{input:bytes,encoding:'utf8',timeout:5000,maxBuffer:65536,windowsHide:true});
 if(run.error||run.status!==0)throw Error('offline OCR unavailable or failed');
 return parseCandidate(run.stdout);
}
if(require.main===module){try{if(process.argv.length!==3)throw Error('usage: node collector/ocr-candidate.cjs <crop.pgm>');console.log(JSON.stringify({scope:'manual-review-only',result:recognizeCrop(path.resolve(process.argv[2]))}));}catch{console.error('OCR failed: check local engine and bounded PGM crop');process.exitCode=1;}}
module.exports={parseCandidate,recognizeCrop};
