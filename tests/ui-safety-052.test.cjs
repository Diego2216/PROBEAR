'use strict';
// Mock DOM/socket/timers only: no browser, account, live network or execution.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const core=require('../extension/core.js'),markets=require('../extension/markets.js'),shadow=require('../extension/shadow.js'),intelligence=require('../extension/intelligence.js');
const read=name=>fs.readFileSync(path.join(__dirname,'../extension',name),'utf8');
const ids=[...read('dashboard.html').matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
const lab=read('lab.js'),ui=read('markets-ui.js');
async function env(){
 class El{constructor(){this.children=[];this.handlers=[];this.disabled=false;this.textContent='';this.value='';this.checked=false;}append(...x){this.children.push(...x);}replaceChildren(...x){this.children=x.flatMap(e=>e.fragment?e.children:[e]);}addEventListener(t,f){if(t==='click')this.handlers.push(f);}click(){if(this.disabled)return;this.onclick?.();for(const f of this.handlers)f();}}
 const els=Object.fromEntries(ids.map(x=>[x,new El()]));els.multiSymbol.value='R_100';
 const doc={getElementById:id=>els[id],createElement:()=>new El(),createDocumentFragment:()=>Object.assign(new El(),{fragment:true})};
 let now=0,serial=0;const timers=new Map(),sockets=[],intervals=[];
 class WS{constructor(url){this.url=url;this.sent=[];this.closed=false;sockets.push(this);}send(v){this.sent.push(JSON.parse(v));}close(){this.closed=true;this.onclose?.();}}
 const root={ProBearMarkets:markets};
 const args={globalThis:root,document:doc,ProBear:core,ProBearShadow:shadow,ProBearIntelligence:intelligence,WebSocket:WS,performance:{now:()=>now},setInterval:f=>intervals.push(f),setTimeout:(f,delay)=>{timers.set(++serial,{f,delay});return serial;},clearTimeout:i=>timers.delete(i),chrome:{storage:{local:{get:async()=>({}),set:async()=>{}}}}};
 const load=src=>new Function(...Object.keys(args),src)(...Object.values(args));
 load(lab);load(ui);await Promise.resolve();await Promise.resolve();
 return {els,root,sockets,timers,intervals,clock:n=>{now=n;},runTimers:()=>{for(const [id,v] of [...timers]){timers.delete(id);v.f();}}};
}
const check=(name,fn)=>test(name,async()=>assert.equal(await fn(await env()),true));
check('initial disconnected and stopped states',e=>e.els.multiState.textContent==='Feed independente desligado'&&e.els.labMode.textContent==='PARADO');
check('manual stop closes mock socket',e=>{e.els.multiStart.click();const w=e.sockets[0];w.onopen();e.els.multiStop.click();return w.closed&&e.els.multiState.textContent==='Feed independente desligado'&&e.timers.size===0;});
check('emergency stops mock feed and latches Shadow',e=>{e.els.multiStart.click();const w=e.sockets[0];w.onopen();e.els.labEmergency.click();return w.closed&&e.els.labMode.textContent==='EMERGÊNCIA — TRAVADO'&&e.els.labStart.disabled&&e.els.multiState.textContent==='Feed independente desligado';});
check('manual stop cancels queued reconnect',e=>{e.els.multiStart.click();e.sockets[0].onerror();if(e.timers.size!==1)return false;e.els.multiStop.click();e.runTimers();return e.sockets.length===1&&e.timers.size===0;});
check('emergency cancels queued reconnect',e=>{e.els.multiStart.click();e.sockets[0].onerror();e.els.labEmergency.click();e.runTimers();return e.sockets.length===1&&e.timers.size===0&&e.els.labStart.disabled;});
check('late callbacks cannot reopen stopped connection',e=>{e.els.multiStart.click();const w=e.sockets[0];e.els.multiStop.click();w.onopen();w.onerror();return w.sent.length===0&&e.timers.size===0&&e.els.multiState.textContent==='Feed independente desligado';});
check('expired observation hidden',e=>{e.root.ProBearMultiUI.capture({observedAt:new Date(Date.now()-10000).toISOString(),multiMarket:{}});return e.els.multiFocus.textContent.startsWith('Foco candidato: —');});
check('connection timeout and stop cancel retry',e=>{e.els.multiStart.click();e.clock(11000);e.intervals.forEach(f=>f());if(e.timers.size!==1)return false;e.els.multiStop.click();e.runTimers();return e.sockets.length===1&&e.timers.size===0;});
