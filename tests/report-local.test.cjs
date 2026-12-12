'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{summarize,run}=require('../tools/report-local.cjs');
const good={version:'0.5.2',passed:8,total:8};
test('successful native result still leaves browser unverified',()=>{const r=summarize(good,{status:0});assert.equal(r.approvedForBrowserHomologation,true);assert.equal(r.browser.status,'not-verified');assert.equal(r.externalExecution,false);});
test('static failure prevents native execution',()=>{let calls=0;const r=run('.',()=>({...good,passed:7}),()=>{calls++;return {status:0};});assert.equal(calls,0);assert.equal(r.native.status,'not-run');assert.equal(r.approvedForBrowserHomologation,false);});
test('native failure blocks acceptance',()=>{const r=summarize(good,{status:1});assert.equal(r.native.status,'failed');assert.equal(r.approvedForBrowserHomologation,false);});
test('process error is distinguished from assertion failure',()=>{const r=summarize(good,{status:null,error:new Error('timeout')});assert.equal(r.native.status,'error');assert.equal(r.approvedForBrowserHomologation,false);});
test('missing process does not pass and output contains no raw logs',()=>{assert.equal(summarize(good,null).native.status,'not-run');assert.equal(JSON.stringify(summarize(good,{status:0,stdout:'private raw output'})).includes('private raw output'),false);});
test('empty diagnostic cannot pass',()=>{assert.equal(summarize({passed:0,total:0},{status:0}).approvedForBrowserHomologation,false);});
