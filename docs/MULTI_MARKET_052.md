# PROBEAR 0.5.2 RC1 — Multi-Market Observational

## Entregas
- Leitura heurística de cartões IA Cross-Market e ranking explicitamente exibido, a partir das seções delimitadas observadas no vídeo Ultra 10.0. Sete mercados fixos: R_100, R_75, R_50, R_25, R_10, RDBEAR, RDBULL. Conflitos e ausência de evidência resultam em campos desconhecidos.
- Foco candidato derivado das evidências de seleção já existentes; não é inferido do ranking. Gate, foco, score e contrato permanecem separados.
- Visão independente dos sete mercados por WebSocket público, iniciada manualmente, com assinaturas de ticks e ping apenas. Reconexão limitada, encerramento manual e por emergência. Sem credenciais. Não alimenta o Shadow, não altera suas regras e não retoma sua coleta.
- Estado e buffers de até 100 dígitos por mercado; janelas 10/25/50/100 com tamanho observado explícito. Ticks duplicados, fora de ordem e sem precisão rejeitados. Dados vencidos não exibidos como atuais.
- Timeline dos candidatos de cartões e alterações de foco/contrato/barreira/gate, até 500 eventos em memória; exportação JSON antes de fechar. Não há persistência própria nem replay integrado da timeline nesta versão. Capturas Bear seguem no audit existente.
- Novo botão MULTI-MARKET na barra de telemetria, painel separado, sem reorganizar os seis painéis existentes.

## Verificações
150/150 testes de lógica e integração simulada (139 anteriores + 11 novos), executados em harness JS isolado compatível com assert/node:test, não Node nativo ou Opera real. Verificação estática de IDs, ordem dos scripts e sintaxe. Nenhuma permissão adicional. Não houve teste de conexão simultânea real com a API ou leitura DOM ao vivo dos cartões/ranking; formato de texto e suporte dos sete símbolos devem ser homologados. Não se garante cobertura completa, continuidade upstream ou capacidade preditiva.

## Homologação
1. Atualizar a extensão e recarregar a aba Ultra 10.0 em ambiente DEMO, mantendo execução externa desabilitada.
2. Abrir Multi-Market, iniciar observação original do Bear e verificar cartões, foco candidato, ranking e gate. Comparar com a tela Bear; não forçar campos desconhecidos.
3. Acionar o feed independente e observar status de cada símbolo. Conferir que a seleção original do Shadow não mudou.
4. Exportar JSON Multi-Market após observar transições naturais. Verificar que alterações de contexto interrompem a coleta Shadow conforme regras anteriores.
5. Validar parada, perda de conexão e emergência. Exportar evidências; não enviar ordens.
6. Pendências: calibração ao vivo, persistência/replay da timeline, leitura estruturada de modos e indicadores por cartão, layout principal sem rolagem interna, homologação de segurança. Action continua não implementado.
