const test=require('node:test'),assert=require('node:assert/strict'),tabs=require('../extension/tab-resolver.js'),core=require('../extension/core.js');
const a={id:2,url:'https://www.bearbotpro.com.br/ultra'},b={id:3,url:'https://bearbotpro.com.br/differ'},fake={id:4,url:'https://bearbotpro.com.br.evil.example/ultra'};
test('single authorized tab auto-selected',()=>assert.equal(tabs.choose([a,fake],0).id,2));
test('multiple tabs require selection',()=>assert.equal(tabs.choose([a,b],0).id,null));
test('preferred tab retained',()=>assert.equal(tabs.choose([a,b],3).id,3));
test('closed tab fallback',()=>assert.equal(tabs.choose([a],3).id,2));
test('login and foreign hosts excluded',()=>assert.equal(tabs.choose([fake,{id:5,url:'https://bearbotpro.com.br/login'}],0).id,null));
test('virtual label and full version recognized',()=>{const s=core.extract('Bear Bot Ultra Bear Bot Ultra 10.0 CONTA VIRTUAL SALDO 10000 SCORE DE OPORTUNIDADE 43');assert.equal(s.account,'demo_or_simulation');assert.equal(s.version,'Bear Bot Ultra 10.0');assert.equal(s.score,43);});
test('unknown market not guessed',()=>assert.equal(core.extract('Volatilidade 100 Volatilidade 75').market,null));
