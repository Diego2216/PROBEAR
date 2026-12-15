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
