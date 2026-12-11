# PROBEAR — Diretriz custo zero adicional

- GitHub para código e documentação, sem novos workflows Actions ou runners pagos. A raiz de main consultada antes desta entrega não continha .github. Não foi possível consultar o painel de faturamento nem listar workflows pelo endpoint do conector; não se presume bloqueio de gastos no nível da conta.
- Verificação sob demanda com Node.js 22+ já instalado: `node tools/verify-local.cjs`. Sem npm install, dependências externas ou chamadas de rede no verificador. Descobre todas as suítes .test.cjs, valida sintaxe e referências locais do manifesto/dashboard, executa testes nativos e retorna código de erro se falharem. Testes existentes usam fixtures; homologação no Opera GX e feed real continuam separadas.
- O script foi adicionado e teve a sintaxe conferida em JavaScript isolado; a execução nativa completa ainda não foi realizada nesta entrega.
- Render e Cloudflare não são requisitos imediatos. Só avaliar recursos gratuitos quando houver necessidade comprovada, após conferir franquias compartilhadas, requisitos de cartão, limites e risco de cobrança. Não manter serviços artificialmente ativos, não provisionar recursos pagos.
- Sem API OpenAI paga, VPS, bancos pagos ou atualização de plano sem autorização específica.
- Se algum limite não puder ser verificado ou garantido, não iniciar o recurso. Não desativar workflows de outros projetos ou alterar configurações gerais da conta sem autorização.
- O custo zero refere-se a novas despesas do projeto, não à assinatura ChatGPT ou a energia/conexão já existentes.
- Escopo funcional da extensão permanece observacional, sem Action ou envio de ordens. Nenhuma alteração no motor ou na versão nesta entrega.
