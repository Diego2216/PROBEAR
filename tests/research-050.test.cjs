const test=require('node:test'),assert=require('node:assert/strict'),r=require('../extension/research.js'),i=require('../extension/intelligence.js'),s=require('../extension/shadow.js'),c=require('../extension/core.js'),release=require('../extension/release.js');
function fixture(id,seq,digit,next,barrier=2){
 const now=1000000+seq*2000,config={symbol:'R_100',kind:'over',barrier,scoreMin:60,limit:50,confirmed:true};
 const entry={symbol:'R_100',quote:Number('1.2'+digit),precision:2,digit,epoch:seq*2,seq,receivedAt:now-100};
 const exit={...entry,quote:Number('1.2'+next),digit:next,seq:seq+1,epoch:seq*2+2,receivedAt:now+100};
 const snapshot={account:'demo_or_simulation',entryGate:'blocked_label',score:80,observedAt:new Date(now-50).toISOString(),quotes:{R_100:entry.quote.toFixed(2)}};
 const a={type:'sample',session:id,at:new Date(now).toISOString(),entry,matched:entry,config,snapshot,timing:{decisionAt:now},selected:false,reason:'Bear Bot bloqueia entrada',features:i.features(snapshot)};
 const b={type:'resolved',session:id,at:new Date(now+100).toISOString(),entry,exit,config,selected:false,reason:a.reason,features:a.features,result:c.outcome('over',barrier,next)};
 return [a,b];
}
const examine=e=>r.review(e,c,s,i);
test('cohorts use observed digit not future result',()=>{const x=examine([...fixture('a',1,0,9),...fixture('a',2,9,0)]).sessions[0].groups[0];assert.equal(x.whole.previousDigit01.wins,1);assert.equal(x.whole.previousDigit29.losses,1);assert.equal(x.whole.reference.n,2);assert.equal(x.whole.reference.selected,0);assert.equal(x.whole.reference.blocked,2);});
test('tampered results never included',()=>{const [a,b]=fixture('a',1,0,9);assert.equal(examine([a,{...b,result:'LOSS'}]).sessions[0].status,'integrity-not-established');});
test('duplicates never included',()=>{const [a,b]=fixture('a',1,0,9);assert.equal(examine([a,b,b]).sessions[0].status,'integrity-not-established');});
test('sessions and contracts separated',()=>{const x=examine([...fixture('a',1,0,9),...fixture('a',2,9,0,3),...fixture('b',1,2,9)]);assert.equal(x.sessions.length,2);assert.equal(x.sessions[0].groups.length,2);assert.equal(x.independentValidation,false);assert.equal(x.externalExecution,false);});
test('chronological halves descriptive, no exhaustion assumption',()=>{const x=examine([...fixture('a',2,9,0),...fixture('a',1,0,9)]).sessions[0].groups[0];assert.equal(x.earlier.previousDigit01.n,1);assert.equal(x.later.previousDigit29.n,1);assert.equal(x.exhaustion,'undefined-not-tested');});
test('arithmetic explicit hypothetical inputs',()=>{const x=r.hypothetical({n:50,wins:39,stake:1,netReturn:.4});assert.ok(Math.abs(x.net-4.6)<1e-9);assert.equal(x.losses,11);assert.equal(x.externalExecution,false);});
test('arithmetic rejects malformed inputs',()=>{for(const a of [{n:0,wins:0,stake:1,netReturn:.4},{n:10,wins:11,stake:1,netReturn:.4},{n:10,wins:1,stake:NaN,netReturn:.4},{n:10,wins:1,stake:1,netReturn:-1}]){let rejected=false;try{r.hypothetical(a);}catch{rejected=true;}assert.ok(rejected);}});
test('unmatched positive pong excluded from latency mean',()=>{const a=release.auditReview([{type:'feed_ping',id:1},{type:'feed_pong',id:1,roundTripMs:20,clock:'monotonic'},{type:'feed_pong',id:2,roundTripMs:200,clock:'monotonic'}]);assert.equal(a.feed.meanRTT,20);assert.equal(a.feed.unmatchedPongs,1);assert.equal(a.feed.monotonic,1);});
test('retry clears outstanding ping',()=>{const a=release.auditReview([{type:'feed_ping',id:1},{type:'feed_retry'},{type:'feed_pong',id:1,roundTripMs:20}]);assert.equal(a.feed.matched,0);assert.equal(a.feed.meanRTT,null);});
test('quality counts incomplete and malformed snapshots',()=>{const a=release.auditReview([{type:'bear_snapshot',data:{visionQuality:{total:9,identified:2,visualCandidates:3,metricCandidates:4}}},{type:'bear_snapshot',data:{visionQuality:{total:9,identified:2,visualCandidates:3,metricCandidates:3}}},{type:'bear_snapshot',data:{visionQuality:{total:9,identified:-1,visualCandidates:4,metricCandidates:6}}}]);assert.equal(a.coverage.complete,1);assert.equal(a.coverage.incomplete,2);assert.equal(a.coverage.qualityBreakdown['2/3/3'],1);assert.equal(a.coverage.qualityBreakdown.unknown,1);});
