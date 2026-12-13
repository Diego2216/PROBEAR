# PROBEAR 0.5.2 RC1 — Homologação dos pontos críticos

## Evidência desta rodada
Snapshot de referência: df792795430105ce6953f7acc22bcfbe50176a51.
Comparação com release d0ecd795e1534120b991333978798acb33e70921: 25 commits adicionais, 17 caminhos alterados, nenhum em extension/. A extensão permanece com os mesmos arquivos da release.
Reexecução em harness JS isolado, com adaptadores de assert/node:test e fixtures de integração: 105/105 (core, Vision, Shadow, Multi-Market), 45/45 (Intelligence, Replay, Review, Context, Release, Research), 18/18 (recuperação de leitor, resolução de abas, consulta DEMO com fetch fictício). Total: 168/168 casos em 20 suítes. Não é execução nativa integral; as cinco suítes da infraestrutura QA não foram reexecutadas nesta rodada. Nenhum teste conectou a uma conta ou executou ordens.

## Critérios de homologação manual — somente observação
Registrar cada caso como PASS, FAIL ou NÃO TESTADO, com versão, horário, evidência e motivo. Não habilitar execução financeira, não informar tokens ou identificadores completos, não remover proteções. Usar página autorizada; se houver bloqueio do ambiente, registrar e interromper o caso.

| ID | Verificação | Evidência esperada |
|---|---|---|
| H01 | Conferir versão instalada no Opera GX e dashboard | Manifesto 0.5.2; painel abre sem erro; controles acessíveis |
| H02 | Abrir aba autorizada e usar Capturar agora | Versão do Bear identificada; campos incertos indicados como desconhecidos/candidatos |
| H03 | Comparar leitura com tela Bear | Fonte, foco, ranking e score conferidos separadamente; divergências não tratadas como confirmação |
| H04 | Pausar observação | Estado de leitura manual/parada; dados históricos não apresentados como captura atual |
| H05 | Abrir feed público e Multi-Market | Estados separados por símbolo; dados ausentes permanecem desconhecidos; nenhum comando de negociação |
| H06 | Desligar feed independente | Estados offline e cotações atuais ocultadas; nenhum reinício automático após parada manual |
| H07 | Conferir interrupção do feed original | Dados antigos invalidados, coleta virtual ativa interrompida se houver; retomada não automática |
| H08 | Testar botão Emergência | Shadow travado até recarregar painel; feed independente desligado e sem reconexão automática |
| H09 | Conferir evidências e exportações | JSON de auditoria e Multi-Market disponíveis; sem credenciais; anotar lacunas |
| H10 | Conferir layout | Controles legíveis em Full HD, sem sobreposição; rolagem interna registrada como pendência quando pertinente |

H08: a trava persistente até recarga pertence ao Shadow. O feed independente pode ser iniciado manualmente de novo; não confundir parada de observação pública com a trava do Shadow. O Observer é separado. Não afirmar que a emergência desliga absolutamente todos os módulos.

## Decisão de aceite
- Nenhum H01–H10 foi executado no navegador nesta rodada.
- Todos os itens críticos devem ter evidência válida; não compensar falhas críticas com aprovação em outros testes.
- Homologação nativa integral e empacotamento real pendentes.
- Não há comprovação de capacidade preditiva, vantagem financeira, ou integração autorizada de execução com Bear.
- Escopo de release permanece observacional. Sem Action.
- Custo adicional contratado nesta rodada: zero; nenhum Actions, Render ou Cloudflare provisionado.

## Início formal da homologação — rodada 1

Referência inspecionada: 25c53a36f5a9a9e26b70ca0d577c9347227a6928. Comparação com a release 0.5.2: 26 commits posteriores, 18 caminhos alterados, nenhum em extension/.

Pré-verificação estática: 10/10 verificações positivas (manifesto 0.5.2, permissões esperadas, 86 IDs sem duplicidade, presença dos controles necessários, sintaxe de quatro scripts, chamada de invalidação ao pausar Observer, chamada de invalidação na interrupção do feed, latch de emergência do Shadow, chamada de parada do Multi-Market na emergência, cancelamento de retry na parada do feed independente). Trata-se de inspeção do código, não prova de funcionamento durante a execução. Os 168 testes isolados são evidência da rodada anterior, não foram reexecutados nesta rodada.

A tentativa de listar as abas pela conexão do navegador retornou indisponibilidade do contexto de origem; não foi possível ler a instalação atual. H01–H10 permanecem NÃO TESTADOS no navegador (0/10). Nenhuma falha operacional foi inferida dessa indisponibilidade. Próxima evidência: captura atual do Opera GX mostrando versão instalada 0.5.2 e dashboard, com informações sensíveis ocultadas. H01 será avaliado primeiro, seguido da leitura observacional. Nenhuma ordem financeira ou credencial é necessária.

Nenhum arquivo da extensão alterado, nenhum serviço contratado e nenhum workflow criado. A aprovação técnica parcial não constitui aceite de release estável.

## TC01 — evidência visual fornecida pelo responsável

Captura de tela recebida: 1871 × 946 pixels. Cabeçalho exibe V0.5.2 RC1, painel carregado e botão MULTI-MARKET visível. H01: evidência visual parcial positiva; versão do manifesto instalado e ausência de erros no console ainda não verificadas. H10: pendência visual confirmada (cabeçalho do Shadow parcialmente fora da área visível; barras de rolagem internas); resolução física do monitor não verificada. H02–H09 ainda não testados: nenhuma aba Bear disponível no seletor, Vision sem leitura válida, feed desconectado, Shadow parado, auditoria com zero registros, conta não consultada. Execução bloqueada indicada pela interface, sem comprovação dinâmica nesta captura. Próximo caso H02: abrir aba autorizada do Bear, selecionar e capturar leitura exclusivamente observacional. Nenhum token ou ordem necessário. Sem alteração na extensão.

## TC — validação independente de segurança da interface

Referência dos arquivos operacionais: 729da17e8e9a3c1737f6babba3c307228f6199fb. Nova suíte reproduzível `tests/ui-safety-052.test.cjs`, commit 74a96cc016a82dc764e10c618f8ae54cef10e5af. O código real de lab.js e markets-ui.js foi carregado em harness JS isolado com DOM, WebSocket, timers e armazenamento fictícios. Oito verificações passaram (8/8): estado inicial, parada manual, emergência com trava Shadow, cancelamento de reconexão manual e por emergência, callbacks tardios, observação expirada, timeout seguido de parada. Não houve conexão externa, conta, ordem ou simulação de estratégia. H04/H06/H08 têm evidência complementar limitada aos mocks; não promover para PASS no navegador. H07 do feed original continua não homologado. A suite não foi executada em Node nativo nesta rodada.

Somatório de casos distintos com evidência isolada: 168 anteriores + 8 novos = 176; não significa execução integral em uma única rodada nem inclui todas as suítes QA. A cópia integral local segue indisponível. A nova tentativa de listar abas do navegador falhou por ausência do contexto conectado; nenhuma falha do produto é inferida. H01 permanece parcial, H10 tem pendência visual, H02–H09 aguardam evidência real. Próxima intervenção necessária: abrir a aba autorizada do Bear, retornar ao painel, selecionar a aba e capturar uma leitura, sem credenciais e sem ordens. Enviar imagem ou exportação de diagnóstico sanitizada. Nenhuma alteração em extension/, nenhuma despesa adicional contratada.
