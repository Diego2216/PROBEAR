# PROBEAR — Diretriz custo zero adicional

- GitHub para código e documentação, sem novos workflows Actions ou runners pagos. A raiz de main consultada antes desta entrega não continha .github. Não foi possível consultar o painel de faturamento nem listar workflows pelo endpoint do conector; não se presume bloqueio de gastos no nível da conta.
- Verificação sob demanda com Node.js 22+ já instalado: `node tools/verify-local.cjs`. Sem npm install, dependências externas ou chamadas de rede no verificador. Descobre todas as suítes .test.cjs, valida sintaxe e referências locais do manifesto/dashboard, executa testes nativos e retorna código de erro se falharem. Testes existentes usam fixtures; homologação no Opera GX e feed real continuam separadas.
- O script foi adicionado e teve a sintaxe conferida em JavaScript isolado; a execução nativa completa ainda não foi realizada nesta entrega.
- Render e Cloudflare não são requisitos imediatos. Só avaliar recursos gratuitos quando houver necessidade comprovada, após conferir franquias compartilhadas, requisitos de cartão, limites e risco de cobrança. Não manter serviços artificialmente ativos, não provisionar recursos pagos.
- Sem API OpenAI paga, VPS, bancos pagos ou atualização de plano sem autorização específica.
- Se algum limite não puder ser verificado ou garantido, não iniciar o recurso. Não desativar workflows de outros projetos ou alterar configurações gerais da conta sem autorização.
- O custo zero refere-se a novas despesas do projeto, não à assinatura ChatGPT ou a energia/conexão já existentes.
- Escopo funcional da extensão permanece observacional, sem Action ou envio de ordens. Nenhuma alteração no motor ou na versão nesta entrega.

## FAST TRACK — ZERO COST

Diretriz ativa a partir desta entrega: trabalhar incrementalmente, priorizar verificações offline, registrar commits pequenos, não iniciar novos serviços ou workflows, não contratar recursos e preservar o escopo observacional. Não equivale a uma tarefa agendada nem execução contínua do ChatGPT.

### Ferramentas entregues
- `tools/test-lab.html`: abrir localmente no navegador, sem servidor, credencial ou instalação. CSP bloqueia conexões externas. O botão executa oito verificações sintéticas de apresentação e integridade, com status PASS/FAIL. Os oito casos passaram no harness JS isolado; a abertura do HTML no Opera ainda precisa ser conferida. Não reproduz o DOM completo do Bear e não envia ordens.
- `tests/test-lab-offline.test.cjs`: integra o laboratório ao conjunto de testes existentes.
- `node tools/verify-local.cjs`: verificação nativa offline, caso Node.js 22+ já esteja instalado.
- `node tools/package-local.cjs`: executa o verificador antes de copiar a extensão para `dist/PROBEAR-<versão>/extension/`, escreve checksums SHA-256 e bloqueia publicação local se houver falha de verificação ou destino existente. Não cria ZIP, não faz upload e não instala a extensão. A sintaxe foi conferida; o ciclo completo de empacotamento nativo permanece pendente. Pasta dist ignorada no Git.

### Fila restante
1. Validar a execução nativa de todas as suítes e do empacotador.
2. Ampliar o laboratório com fixtures DOM da interface, exclusivamente sintéticas e sem acesso real a contas.
3. Testar layout e estados em navegador local, sem serviços externos.
4. Consolidar relatórios e diagnósticos sem transmitir dados privados.
5. Homologar a extensão no Opera GX em escopo observacional.
6. Avaliar infraestrutura gratuita somente quando houver necessidade demonstrada.

Nenhum custo adicional autorizado, nenhuma alteração da versão 0.5.2 ou dos arquivos operacionais da extensão. Não foram provisionados Render, Cloudflare, Actions ou API paga.

### Rodada FAST TRACK — diagnóstico e gate local

- `node tools/diagnose-local.cjs`: relatório JSON de oito verificações estáticas (Manifest V3, permissões, hosts, permissões opcionais, scripts locais, IDs únicos, workflows na árvore local, inventário regular), com hashes SHA-256 dos arquivos da extensão.
- O verificador local passou a exigir sucesso desse diagnóstico antes dos testes nativos; o empacotador existente herda o bloqueio via verificador.
- 8/8 novos testes nativos passaram em Node.js v22.16.0 com diretórios sintéticos temporários, sem dependências ou rede. Os blobs no GitHub dos dois arquivos novos foram comparados aos hashes Git dos arquivos testados e coincidem.
- 8/8 verificações equivalentes da estrutura real foram conferidas via leitura da árvore main, manifesto e dashboard do GitHub: 19 arquivos na extensão, 86 IDs distintos, nenhuma pasta .github na raiz consultada. Isso não comprova configurações de faturamento, outras branches, nem segurança operacional.
- A execução nativa integral do repositório, incluindo o novo gate e empacotamento, não foi realizada: a cópia completa do repositório não estava disponível no ambiente local. Os 150 testes anteriores continuam com evidência de harness isolado, e os oito testes do laboratório anterior não devem ser somados como uma suíte independente de regressão integral.
- Nenhuma alteração na extensão 0.5.2, nenhuma hospedagem, workflow ou serviço pago criado. Próxima fila: fixtures DOM sintéticas, homologação local do laboratório e relatório consolidado.

### Rodada FAST TRACK — fixture de interface

- `tools/dom-fixture.html` e `tools/dom-fixture.js`: página local responsiva de telemetria inteiramente fictícia, sem conta, feed, estratégia ou execução externa. Não replica o DOM proprietário do Bear nem a extensão operacional.
- O botão Verificar interface executa oito verificações de IDs, estados de controles, transições, duplicidade de eventos, mensagens de status e ausência de rolagem horizontal. Há modo opcional `?autorun=1` para um navegador local autorizado.
- Sintaxe JavaScript conferida com Node.js 22.16.0; os hashes Git dos arquivos locais coincidem com os blobs publicados. Os oito casos de navegador **não foram homologados**: Chromium headless não concluiu a navegação e a tentativa Playwright retornou ERR_BLOCKED_BY_ADMINISTRATOR para a página local. Não contornar essa restrição. Validar no ambiente local autorizado do responsável.
- Não foram criados workflows, serviços externos ou recursos pagos. Motor e versão 0.5.2 preservados. A fixture complementa o laboratório anterior, mas não substitui testes do dashboard real.
