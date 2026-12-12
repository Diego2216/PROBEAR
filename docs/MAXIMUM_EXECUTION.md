# PROBEAR — MAXIMUM EXECUTION · FAST TRACK · ZERO COST

Status: diretriz ativa. Escopo: desenvolvimento e qualidade de software observacional.

## Protocolo por interação
- Cada solicitação de continuidade inicia o maior lote viável de tarefas independentes, limitado pelo ambiente e pelas permissões disponíveis.
- Priorizar correções de qualidade, testes offline, documentação e evidências; registrar commits e verificar resultados. Não declarar homologação sem teste realizado.
- Prosseguir nas tarefas independentes quando outra estiver bloqueada. Não contornar bloqueios de navegador ou serviço.
- Consolidar resultados ao final da rodada: entregas, commits, testes efetivamente realizados, pendências e custos adicionais contratados.
- Preservar extensão 0.5.2 e escopo somente observacional enquanto a infraestrutura QA estiver em construção. Sem Action, envio de ordens, automação de operações financeiras ou recomendações de entrada.
- Custo adicional autorizado: R$ 0. Não ativar Actions, contratar API, hospedagem, VPS, banco ou alterar faturamento. Render/Cloudflare somente após necessidade comprovada e verificação de franquias.
- Esta metodologia não constitui execução contínua nem uma automação agendada. Não interfere nos demais projetos.

## Fila priorizada
1. Relatório local consolidado de verificação estática e resultado de processo de testes.
2. Validar o relatório com fixtures independentes.
3. Executar todas as suítes nativas e empacotamento quando uma cópia completa autorizada estiver acessível.
4. Homologar a interface fictícia em navegador local autorizado; não contornar bloqueio de administrador.
5. Homologar manualmente o dashboard observacional, mantendo controles e proteções.
6. Documentar regressões e preparar entrega estável somente após evidências.

Referência: docs/CUSTO_ZERO.md. A aprovação de cada item depende de evidências, não de percentuais estimados.

## Rodada de ativação
- Protocolo registrado no GitHub.
- Relatório consolidado implementado em `tools/report-local.cjs`. Executar com Node.js 22+ existente: `node tools/report-local.cjs`. Distingue falha estática, processo não executado, erro e falha de testes; não transmite logs, credenciais ou dados de mercado. Não declara navegador homologado.
- Seis testes de lógica do relatório passaram em harness JavaScript isolado com assert e processo simulado. Ainda não houve execução nativa integral do novo relatório.
- Sem alteração de arquivos da extensão, contratação, novo workflow, deploy ou agendamento. Bloqueio do navegador e ausência de cópia local integral permanecem registrados.
