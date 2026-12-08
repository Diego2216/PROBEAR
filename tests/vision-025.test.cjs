const test=require('node:test'),assert=require('node:assert/strict'),v=require('../extension/core.js');
test('structural metric with concatenated label and value',()=>assert.equal(v.metricStructure('Pressão de Perdedores93%','pressao de perdedores'),93));
test('structural metric with tooltip marker',()=>assert.equal(v.metricStructure('Força do Padrão A→B info 0%','forca do padrao a b'),0));
test('reject multiple percentages',()=>assert.equal(v.metricStructure('Pressão de Perdedores 90% 80%','pressao de perdedores'),null));
test('reject other text',()=>assert.equal(v.metricStructure('Pressão de Perdedores unrelated 90%','pressao de perdedores'),null));
test('reject out of range',()=>assert.equal(v.metricStructure('Progresso Loss Virtual 101%','progresso loss virtual'),null));
test('comma and zero',()=>{assert.equal(v.metricStructure('Sincronia Cross-Market 12,5%','sincronia cross market'),12.5);assert.equal(v.metricStructure('Sincronia Cross-Market 0%','sincronia cross market'),0);});
test('freshness boundaries',()=>{assert.equal(v.freshness(5000,2000,3000),'fresh');assert.equal(v.freshness(5001,2000,3000),'stale');assert.equal(v.freshness(5000,0,3000),'unknown');assert.equal(v.freshness(5000,6000,3000),'unknown');});
test('structural conflict stays ambiguous',()=>{const make=x=>({tagName:'DIV',innerText:x,getClientRects:()=>[1],getAttribute:()=>null});const panel={querySelectorAll:()=>[make('Pressão de Perdedores 93%'),make('Pressão de Perdedores 92%')]};const a=v.structuralMetric(panel,{},'pressao de perdedores');assert.equal(a.ambiguous,true);assert.equal(a.value,null);});
