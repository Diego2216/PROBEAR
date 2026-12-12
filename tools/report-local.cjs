'use strict';
// Offline QA report: no network, no raw test logs, no account or market data.
const path=require('node:path');
const {spawnSync}=require('node:child_process');
function summarize(diagnostic,execution){
 const staticPass=diagnostic&&Number.isInteger(diagnostic.total)&&diagnostic.total>0&&diagnostic.passed===diagnostic.total;
 const nativeStatus=!staticPass?'not-run':!execution?'not-run':execution.error?'error':execution.status===0?'passed':'failed';
 return {schema:1,scope:'offline-software-qa',version:diagnostic?.version??null,static:{status:staticPass?'passed':'failed',passed:diagnostic?.passed??null,total:diagnostic?.total??null},native:{status:nativeStatus,exitCode:Number.isInteger(execution?.status)?execution.status:null},browser:{status:'not-verified'},externalExecution:false,approvedForBrowserHomologation:staticPass&&nativeStatus==='passed'};
}
function run(root,inspect,execute){
 const diagnostic=inspect(root);
 const execution=diagnostic.total>0&&diagnostic.passed===diagnostic.total?execute():null;
 return summarize(diagnostic,execution);
}
if(require.main===module){
 try{
  const root=path.resolve(__dirname,'..');
  const result=run(root,require('./diagnose-local.cjs').inspect,()=>spawnSync(process.execPath,[path.join(__dirname,'verify-local.cjs')],{cwd:root,encoding:'utf8',timeout:180000,maxBuffer:4*1024*1024}));
  console.log(JSON.stringify(result,null,2));if(!result.approvedForBrowserHomologation)process.exitCode=1;
 }catch(e){console.error('QA report unavailable: '+e.message);process.exitCode=1;}
}
module.exports={summarize,run};
