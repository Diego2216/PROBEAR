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

## Rodada de continuidade — validação nativa e integridade

- Os arquivos existentes `tools/report-local.cjs` e `tests/report-local.test.cjs` foram copiados textualmente para ambiente local autorizado e tiveram seus hashes Git conferidos contra main. Os seis testes passaram agora em Node.js 22.16.0 nativo.
- Novo `tools/check-package.cjs` verifica inventário, tamanhos, hashes SHA-256, versão do manifesto, arquivos ausentes/adicionais e links simbólicos de um pacote local. Uso: `node tools/check-package.cjs dist/PROBEAR-0.5.2`. Não altera arquivos, não instala, não envia dados.
- O verificador de pacote e sua suíte têm oito testes nativos aprovados em fixtures temporárias. Hashes Git dos arquivos publicados coincidem com os arquivos testados. Total desta rodada: 14/14 testes nativos (6 existentes revalidados + 8 novos).
- Integridade é relativa ao inventário local; não equivale a assinatura, autenticidade ou homologação. O pacote real ainda não foi gerado nem verificado. A execução integral das suítes permanece pendente pela ausência da cópia completa local.
- Nenhuma alteração em extension/, nenhuma nova despesa, workflow ou serviço provisionado. Homologação de navegador permanece pendente no ambiente autorizado.

## Rodada — empacotamento com verificação de integridade

- O empacotador local compara o inventário SHA-256 da extensão antes e depois do verificador e antes da publicação local, verifica os arquivos copiados em uma pasta temporária com check-package.cjs e preserva pacotes existentes. Falhas impedem a publicação.
- Seis novos testes de integração em Node.js 22.16.0 passaram (6/6) com diretórios temporários fictícios e subprocessos reais de verificação controlada: sucesso, falha, alteração de arquivo, arquivo novo, destino existente e estrutura inesperada. Os hashes Git dos arquivos publicados e do verificador de integridade usado coincidem com os arquivos testados.
- Os cenários não executam a suíte completa da extensão nem homologam o pacote real; o subprocesso de teste usa scripts fictícios. O empacotador não oferece assinatura/autenticidade e não foi testado contra alterações concorrentes adversariais.
- Não havia cópia completa do repositório no ambiente local. Homologação nativa integral e navegador permanecem pendentes. Nenhum arquivo extension/ alterado; nenhuma despesa adicional contratada nem workflow criado.
