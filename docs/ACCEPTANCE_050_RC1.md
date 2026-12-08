# PROBEAR 0.5.0 RC1 — homologação conjunta

## Entregas
- Auditoria: latência média de pongs correlacionados; contagem explícita de pongs sem correspondência, limpeza após reconexão; qualidade Vision separada por composição (leitor/CSS/percentuais), capturas incompletas e conflitos.
- Feed: erro WebSocket aciona o fluxo de reconexão limitada já existente; reset invalida a coleta e não a retoma automaticamente.
- Strategy Lab: relatório offline descritivo por sessão e mercado/contrato/barreira, coortes fixas por dígito anterior 0/1 versus 2–9, duas metades cronológicas, integridade exigida. Nenhuma regra alterada; inclui amostras bloqueadas apenas para descrição. Exaustão não definida e não testada.
- Performance: calculadora aritmética isolada com entradas manuais, sem uso de saldo, sem previsão de lucro, sem envio de ordens. 
- Interface preserva os seis painéis; novos recursos ficam no popover Intelligence.
- Nenhuma permissão adicional, credencial, serviço externo ou execução financeira.

## Evidência automatizada
139/139 testes (94 anteriores + 35 anteriores + 10 novos) executados com harness JS isolado de compatibilidade com node:test/assert, incluindo fixtures DOM/storage de lab.js. Não foi executado Node nativo nem navegador Opera real nesta sessão. Verificação estática de sintaxe do dashboard e IDs HTML aprovada. Teste real de reconexão automática e layout pendentes.

## Homologação única
1. Instalar a pasta extension da versão 0.5.0 RC1 no Opera GX e recarregar.
2. Verificar Full HD, sem alterar as seleções do Bear Bot.
3. Abrir Relatório Intelligence, importar JSON Shadow já exportado. Conferir integridade, coortes 0/1 e 2–9 e separação por contrato. Não é necessário coletar novamente só para validar relatório.
4. Importar JSON de auditoria, observar cobertura e pongs correlacionados. Rodar proteções sintéticas.
5. Verificar calculadora com quantidade 50, 39 acertos, valor unitário 1, retorno líquido hipotético 40%: resultado aritmético 4,60. Sem associar a conta.
6. Com pesquisa virtual em andamento, testar interrupção de rede, reconexão limitada e ausência de retomada automática; depois testar emergência, exportar evidências.

## Pendências
Identificar causa das duas capturas incompletas em operação real; verificar recuperação real; reproduzir coortes dos arquivos originais; definir exaustão; validação independente permanece pendente. Nenhuma vantagem estatística ou lucratividade demonstrada. Action não implementado.

## Decisão do responsável — 08/12/2026
MVP V0.5.0 RC1 liberado pelo responsável para pesquisa virtual. Homologação final de Security adiada, sem dispensar, desativar ou modificar proteções existentes. Aprovação administrativa do MVP não equivale à aprovação técnica dos testes pendentes. Action permanece não implementado e execução externa desabilitada. Priorizar Strategy Lab, Performance e avaliação descritiva de Decision; validar evidências independentes antes de qualquer conclusão preditiva.
