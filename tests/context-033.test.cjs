const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),core=require('../extension/core.js'),shadow=require('../extension/shadow.js'),intel=require('../extension/intelligence.js'),review=require('../extension/review.js');
const src=fs.readFileSync(path.join(__dirname,'../extension/lab.js'),'utf8');
const now=1000000,c={symbol:'R_100',kind:'over',barrier:2};
const snap={account:'demo_or_simulation',observedAt:new Date(now-100).toISOString(),visualSelection:{market:'R_100',strategy:'over',barrier:2}};
test('matching and zero barrier context',()=>{assert.equal(review.researchContext(snap,c,now),null);assert.equal(review.researchContext({...snap,visualSelection:{...snap.visualSelection,barrier:0}},{...c,barrier:0},now),null);});
test('real, missing, conflicting or stale context rejected',()=>{for(const s of [null,{...snap,account:'real'},{...snap,visualSelection:{}},{...snap,market:'R_75'},{...snap,visionDiagnostic:{selection:{market:{conflict:true}}}},{...snap,observedAt:new Date(now+1).toISOString()},{...snap,observedAt:new Date(now-4001).toISOString()}])assert.ok(review.researchContext(s,c,now));});
const p={entry:{symbol:'R_100',seq:1,epoch:100,receivedAt:now-2000},timing:{decisionAt:now-1800}};
const t={symbol:'R_100',seq:2,epoch:102,receivedAt:now-20};
test('consecutive exit accepted and invalid exits rejected',()=>{assert.equal(review.exitContext(p,t,now),null);for(const x of [{...t,seq:3},{...t,seq:1},{...t,epoch:99},{...t,receivedAt:now-1900},{...t,receivedAt:now+1}])assert.ok(review.exitContext(p,x,now));});
async function fixture(){
 const elements=new Map(),get=id=>{if(!elements.has(id))elements.set(id,{value:'',checked:false,disabled:false,textContent:''});return elements.get(id);};
 for(const [k,v] of Object.entries({symbol:'R_100',kind:'over',barrier:'2',labScore:'60',labLimit:'2'}))get(k).value=v;get('labConfirm').checked=true;
 let time=1000000;const DateMock=class extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}};
 const root={},storage={get:async()=>({}),set:async()=>{}};
 new Function('document','chrome','crypto','Date','globalThis','ProBearShadow','ProBearIntelligence','ProBearReview','ProBear',src)({getElementById:get},{storage:{local:storage}},{randomUUID:()=> 'fixture'},DateMock,root,shadow,intel,review,core);
 await Promise.resolve();await Promise.resolve();
 const a={symbol:'R_100',quote:1.23,precision:2,digit:3,seq:1,epoch:100,receivedAt:time-100};
 const s={...snap,quotes:{R_100:'1.23'},score:85,entryGate:'blocked_label'};
 return {get,lab:root.ProBearLab,a,s,advance:()=>{time+=2000;return {...a,quote:1.25,digit:5,seq:2,epoch:102,receivedAt:time};}};
}
test('integrated lab: blocked snapshot still reference only',async()=>{const f=await fixture();f.get('labStart').onclick();f.lab.observe(f.s,f.a,[f.a]);f.lab.tick(f.advance());assert.ok(f.get('labStats').textContent.includes('Amostras: 1'));assert.ok(f.get('labStats').textContent.includes('Selecionadas: 0'));});
test('integrated lab: context change cancels pending sample',async()=>{const f=await fixture();f.get('labStart').onclick();f.lab.observe(f.s,f.a,[f.a]);f.lab.observe({...f.s,visualSelection:{...f.s.visualSelection,market:'R_75'}},f.a,[f.a]);f.lab.tick(f.advance());assert.equal(f.get('labMode').textContent,'PAUSADO');assert.ok(f.get('labStats').textContent.includes('Amostras: 0'));});
test('integrated lab: disconnect pauses without resolving',async()=>{const f=await fixture();f.get('labStart').onclick();f.lab.observe(f.s,f.a,[f.a]);f.lab.invalidate('Feed interrompido');f.lab.tick(f.advance());assert.equal(f.get('labMode').textContent,'PAUSADO');assert.ok(f.get('labStats').textContent.includes('Amostras: 0'));});
test('integrated lab: emergency locks start in this page',async()=>{const f=await fixture();f.get('labStart').onclick();f.lab.observe(f.s,f.a,[f.a]);f.get('labEmergency').onclick();f.get('labConfirm').checked=true;f.get('labStart').onclick();f.lab.tick(f.advance());assert.equal(f.get('labMode').textContent,'EMERGÊNCIA — TRAVADO');assert.equal(f.get('labStart').disabled,true);assert.ok(f.get('labStats').textContent.includes('Amostras: 0'));});
