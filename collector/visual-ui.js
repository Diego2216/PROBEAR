(function(){
'use strict';
const $=id=>document.getElementById(id),R=globalThis.ProBearVisualReview;
let url=null,loaded=false;
const fields=R.symbols.map(symbol=>{const label=document.createElement('label'),input=document.createElement('input');label.textContent=symbol;input.inputMode='numeric';input.maxLength=3;label.append(input);$('scores').append(label);return input;});
function reset(){if(url)URL.revokeObjectURL(url);url=null;loaded=false;$('preview').removeAttribute('src');$('preview').hidden=true;$('confirmed').checked=false;$('captured').value='';fields.forEach(f=>f.value='');}
$('file').onchange=()=>{reset();const file=$('file').files[0];if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){$('status').textContent='Imagem não aceita.';return;}url=URL.createObjectURL(file);$('preview').src=url;$('status').textContent='Carregando imagem local.';};
$('preview').onload=()=>{if(!url||$('preview').src!==url)return;loaded=true;$('preview').hidden=false;$('status').textContent='Imagem local pronta para revisão.';};
$('preview').onerror=()=>{reset();$('status').textContent='Não foi possível ler a imagem.';};
$('clear').onclick=()=>{reset();$('file').value='';$('status').textContent='Captura removida.';};
$('export').onclick=()=>{try{if(!loaded)throw Error('Selecione uma captura válida.');const value=R.build(fields.map(f=>f.value),Date.parse($('captured').value),$('confirmed').checked);const link=document.createElement('a'),download=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));link.href=download;link.download='probear-observation.json';link.click();setTimeout(()=>URL.revokeObjectURL(download),1000);$('status').textContent='JSON revisado gerado; imagem não incluída.';}catch(e){$('status').textContent=e.message;}};
})();
