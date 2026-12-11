'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const core=require('../extension/core.js'),markets=require('../extension/markets.js'),lab=require('../tools/test-lab.js');
test('offline lab reports all presentation integrity checks and no execution',()=>{
 const result=lab.run(core,markets);assert.equal(result.total,8);assert.equal(result.passed,result.total);assert.equal(result.externalExecution,false);assert.equal(result.tests.every(x=>x.ok),true);
});
