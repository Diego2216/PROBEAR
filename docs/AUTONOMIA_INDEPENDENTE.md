# PROBEAR — autonomia independente / fase 1

## Escopo
Preservar a extensão 0.5.2 e construir em paralelo uma base de observação independente, sem API/código do Bear, sem contornar controles do fornecedor, sem ordens, recomendações operacionais ou automação financeira. Não depender da liberação do código para desenvolver componentes offline.

## Entregas
- collector/telemetry.cjs (4f7ca03c063d32401944dbb7d91461a014a66f43): contrato v1 de amostra observacional, sete símbolos, score exibido ou null, origem declarada e timestamps. Não interpreta score como previsão. Rejeita campos extras, valores inválidos, registros expirados, duplicados ou fora de ordem na mesma origem. Buffer limitado em memória; não é banco persistente, não autentica a origem e não é API HTTP.
- tests/collector-telemetry.test.cjs (5db750e7f3acbc41c122d0193f6e6a2151d9c131): 14/14 testes passaram em harness JS isolado; não houve execução Node nativa nesta rodada. Primeira tentativa de harness não tinha structuredClone; contrato ajustado para cópia de dados JSON normalizados e testes ampliados.
- Nenhum acesso ao Bear, captura real, OCR, implantação, negociação ou mudança na extensão.

## Fila e critérios
| Frente | Estado | Próxima evidência |
|---|---|---|
| Collector independente | Contrato offline iniciado | Importação local de fixture e captura autorizada, comparar com tela |
| API própria | Contrato interno iniciado | Interface HTTP local, autenticação, limites e testes |
| Persistência | Buffer em memória | Banco local/testes, retenção e minimização |
| Laboratório | 14 novos casos isolados | Execução nativa de suíte completa, cópia integral autorizada |
| Render | Inventário acessível, nenhum serviço PROBEAR listado | Confirmar franquias e necessidade antes de provisionar |
| Cloudflare Workers/D1 | Sem conector disponível nesta sessão | Verificar acesso autorizado e franquia; não implantar sem confirmação |
| Automação de desenvolvimento | Fila documentada | Agendamento opcional se solicitado, sem cobrança nova |
| Coleta 24/7 do Bear | Bloqueada pela ausência de fonte/sessão autorizada permanente | Provar disponibilidade e autorização; não prometer operação contínua |
| Integração Bear | Aguardando mecanismo oficial | Acesso e contrato do fornecedor |

## Regras
Zero custo adicional contratado. Não ativar workflows pagos, alterar outros serviços, criar banco ou deploy sem comprovação de custo e necessidade. Dados fictícios por padrão. Nenhuma credencial, captura integral, identificador de conta ou ordem em payload. API futura não equivale a fonte de dados; leitura real depende de autorização e interface disponível. Não declarar porcentagem de autonomia medida sem evidência.

## Fase 2 — API e persistência local verificadas
- Importação JSON limitada a 8192 bytes e API HTTP experimental restrita a 127.0.0.1, com autenticação obrigatória por token local (64 caracteres hexadecimais), verificação de Host, rejeição de Origin, limites de conexão e sem CORS. Somente GET /status, GET /history, POST /observations; sem ações externas. Não é serviço público, nem prova de segurança de produção. Token dos testes é fictício, não usar em implantação.
- collector/local-api.cjs (4dbecf7d786064dc26913aff788c5d4df15e4125) e tests/collector-local-api.test.cjs (fbc3de350dadfbe46af353b6ba4a019d991d7914).
- collector/sqlite-store.cjs (1a4c1894c4d03cbce618e221b0cb54515d1a4331) e tests/collector-sqlite.test.cjs (f7401ee703bc574ab838c7d1023149b74eb0df4b): SQLite local com retenção por quantidade (1–1000 amostras), transação e watermark por origem persistente mesmo após descarte de amostra. Não criptografa o arquivo, nem garante proteção contra adulteração local. Usar diretório privado e não versionar banco. Node 22.16.0 expõe node:sqlite experimental.
- tests/collector-integration.test.cjs (9f1c98a2d7b2d523c951f6b55b1427bc267dfa53): integração real HTTP loopback + arquivo SQLite temporário, reinício de ambos e rejeição de duplicata.
- Evidência nativa: Node 22.16.0, SQLite 3.49.1, 20/20 testes (14 anteriores reexecutados + 3 API/importação + 2 persistência + 1 integração). Sete arquivos copiados/desenvolvidos localmente com hashes Git iguais aos publicados. Apenas subconjunto collector/ e respectivas suítes, não suíte inteira da extensão. Todos os servidores e bancos de teste foram encerrados/removidos; sem chamadas externas.
- Próxima rodada: CLI ou cliente local com token gerado em runtime e importação autorizada, fixture de interface e avaliação de captura com autorização. Revisar tratamento de corrupção do banco, permissões de arquivo, concorrência e limites antes de qualquer exposição. A API não coleta do Bear por si só. Collector visual, OCR, fonte permanente, implantação Cloudflare/Render e integração Bear ainda pendentes.
- Não houve alterações no front/extension, deploy, workflow pago, agendamento ou novas despesas contratadas.

## Fase 3 — revisão visual e diagnóstico offline
Base bf84af0870854bebe293670cf9e5e5f48b593f5b.
- collector/visual-review.html, visual-review.css, visual-ui.js e visual-review.js: protótipo local de revisão humana de imagem PNG/JPEG/WebP (até 10 MB). CSP declara ausência de conexão; a imagem é exibida por Blob URL local, sem upload ou persistência; exportação JSON contém somente scores revisados, origem manual e horário declarado pelo usuário. Campo ilegível permanece null. Nenhuma leitura automática, captura contínua, OCR, interpretação de resultado ou contato com Bear. Não selecionar imagem com credenciais. Navegador real ainda não testado. A janela de 60 segundos do contrato existente pode ser insuficiente para revisão manual; não modificar horário original para contornar. Horário e origem são declarações, não prova de autenticidade.
- Seis testes novos de compatibilidade da revisão e dois de fronteira HTTP: JSON revisado aceito por API local, host incorreto 403, token inválido 401, corpo chunked acima do limite 413 sem inserir dados. 28/28 testes nativos em Node 22.16.0 (20 anteriores reexecutados + 8 novos), 6 suítes do Collector. Não é homologação integral da extensão.
- collector/diagnose.cjs: 5/5 verificações locais, saída JSON e exit code 0 com todas as 6 suítes aprovadas. Verificação de CSP é inspeção textual, não prova de execução do navegador. Não imprime payloads. Não confirma coleta ao vivo. SQLite experimental permanece.
- Uso: abrir collector/visual-review.html localmente (pendente homologação visual); executar node collector/diagnose.cjs na raiz do repositório com Node 22.16.0. Exportação ainda exige encaminhamento local explícito; painel não envia dados à API.
- Próximo: cliente de importação local integrado, testes de interface em navegador autorizado, origem e horário verificáveis para importação histórica separada, avaliação de OCR offline sem dados de conta. Coleta 24/7 e integração Bear continuam bloqueadas por falta de fonte autorizada permanente. Nenhum deploy, serviço, agendamento, custo adicional contratado ou alteração da extensão.
