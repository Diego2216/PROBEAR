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
