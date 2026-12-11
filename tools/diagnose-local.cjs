'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const expected=['storage','scripting'];
const hosts=['https://bearbotpro.com.br/*','https://www.bearbotpro.com.br/*','https://api.derivws.com/*'];
function inspect(root){
 const ext=path.join(root,'extension'),checks=[];
 const check=(name,ok,detail)=>{checks.push({name,ok:!!ok,detail});};
 function regularFile(p){try{return fs.lstatSync(p).isFile();}catch{return false;}}
 const manifestPath=path.join(ext,'manifest.json');
 if(!regularFile(manifestPath))throw Error('Manifesto ausente ou não regular.');
 const m=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&new Set(a).size===b.length&&b.every(x=>a.includes(x));
 check('manifest-v3',m.manifest_version===3,'Versão de manifesto');
 check('permissions',same(m.permissions,expected),'Lista de permissões esperada');
 check('hosts',same(m.host_permissions,hosts),'Lista de hosts esperada');
 check('optional-permissions',!(m.optional_permissions?.length||m.optional_host_permissions?.length),'Sem permissões opcionais adicionais');
 const scripts=[m.background?.service_worker,...(m.content_scripts||[]).flatMap(x=>x.js||[])];
 const htmlPath=path.join(ext,'dashboard.html');
 if(!regularFile(htmlPath))throw Error('Dashboard ausente ou não regular.');
 const html=fs.readFileSync(htmlPath,'utf8');
 scripts.push(...Array.from(html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi),x=>x[1]));
 const refs=scripts.every(x=>typeof x==='string'&&/^[a-z0-9-]+\.js$/i.test(x)&&regularFile(path.join(ext,x)));
 check('local-scripts',refs,'Referências locais existentes');
 const ids=Array.from(html.matchAll(/\bid=["']([^"']+)["']/g),x=>x[1]);
 check('unique-ids',ids.length===new Set(ids).size,'IDs HTML sem duplicatas');
 const workflowDir=path.join(root,'.github','workflows');
 const workflowEntries=fs.existsSync(workflowDir)?fs.readdirSync(workflowDir):[];
 check('no-workflows',workflowEntries.length===0,'Nenhum arquivo no diretório local de workflows');
 const entries=fs.readdirSync(ext,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));
 check('flat-package',entries.every(e=>e.isFile()&&/^[a-z0-9-]+\.(?:js|html|css|json)$/i.test(e.name)),'Inventário regular sem links ou subdiretórios');
 const files=entries.filter(e=>e.isFile()&&/^[a-z0-9-]+\.(?:js|html|css|json)$/i.test(e.name)).map(e=>{const b=fs.readFileSync(path.join(ext,e.name));return {name:e.name,bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex')};});
 return {schema:1,scope:'static-local-diagnostics-only',version:m.version,passed:checks.filter(x=>x.ok).length,total:checks.length,checks,files,limitations:['Não verifica faturamento ou outras branches.','Não certifica segurança, testes nativos ou homologação do navegador.']};
}
if(require.main===module){try{const result=inspect(path.resolve(__dirname,'..'));console.log(JSON.stringify(result,null,2));if(result.passed!==result.total)process.exitCode=1;}catch(e){console.error('DIAGNOSTIC FAILED: '+e.message);process.exitCode=1;}}
module.exports={inspect};
