const test=require('node:test'),assert=require('node:assert/strict'),{read}=require('../extension/observer-recovery.js'),{extract}=require('../extension/core.js');
const allowed=u=>u==='https://www.bearbotpro.com.br/bear-bot-ultra-2';
const url='https://www.bearbotpro.com.br/bear-bot-ultra-2';
const snapshot={score:85};
function mock(failures=0,address=url){let sends=0,injections=0;return {api:{tabs:{get:async()=>({url:address}),sendMessage:async()=>{sends++;if(sends<=failures)throw Error('Could not establish connection. Receiving end does not exist.');return snapshot;}},scripting:{executeScript:async opts=>{assert.deepEqual(opts.target,{tabId:7,frameIds:[0]});assert.equal(opts.world,'ISOLATED');assert.deepEqual(opts.files,['core.js','observer.js']);injections++;}}},counts:()=>[sends,injections]};}
test('normal reader no reinjection',async()=>{const m=mock();assert.deepEqual(await read(m.api,7,allowed),snapshot);assert.deepEqual(m.counts(),[1,0]);});
test('missing receiver reloads reader once',async()=>{const m=mock(1);assert.deepEqual(await read(m.api,7,allowed),snapshot);assert.deepEqual(m.counts(),[2,1]);});
test('foreign tab never injected',async()=>{const m=mock(1,'https://example.com');await assert.rejects(()=>read(m.api,7,allowed),/autorizada/);assert.deepEqual(m.counts(),[1,0]);});
test('second failure stops recovery',async()=>{const m=mock(2);await assert.rejects(()=>read(m.api,7,allowed),/Receiving end/);assert.deepEqual(m.counts(),[2,1]);});
test('high score does not override observed blocked label',()=>{const s=extract('SCORE DE OPORTUNIDADE 85 COMPRA FORTE MOMENTO P/ ENTRAR ESPERE — IA bloqueia entrada');assert.equal(s.score,85);assert.equal(s.entryGate,'blocked_label');});
test('unknown gate stays null',()=>assert.equal(extract('SCORE DE OPORTUNIDADE 85').entryGate,null));
