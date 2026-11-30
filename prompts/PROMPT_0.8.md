# Rabisco 0.8 — Desenhe pra mim

A pessoa descreve uma cena, revisa a sequência proposta e decide quando desenhar. O Rabisco usa suas ferramentas no papel, um passo por vez, em uma camada nova. A versão 0.8 inclui a geração por descrição, a continuação por texto e a cena local **Casinha com sol**.

## Decisões

- A demonstração roda no navegador. Ela usa o mesmo contrato que será aplicado às propostas de um provedor.
- O provedor é o OpenRouter, com autenticação OAuth PKCE S256 ou chave própria em memória. A autorização sugere limite de US$ 1 e validade de um dia, editáveis no serviço. O modelo inicial é `openrouter/free`, que escolhe entre opções gratuitas com suporte ao formato solicitado. O seletor oferece `google/gemini-3.1-flash-lite` com créditos e roteamento para Google AI Studio ou Google Vertex. [Autenticação](https://openrouter.ai/docs/guides/overview/auth/oauth) · [Saída estruturada](https://openrouter.ai/docs/guides/features/structured-outputs) · [Roteador gratuito](https://openrouter.ai/docs/guides/routing/routers/free-router)
- A primeira conexão externa envia somente a descrição digitada, as dimensões do papel e o esquema de comandos. No gratuito, identifique que o OpenRouter escolhe o provedor do modelo. No Gemini, identifique o Google e o uso de créditos. Peça a ação **Enviar e gerar sequência**, mostre a lista recebida e peça uma ação separada para aplicá-la. [Roteamento de provedores](https://openrouter.ai/docs/guides/routing/provider-selection)
- A captura reduzida do papel exige prévia do conteúdo, identificação do destinatário e consentimento específico por envio. Refinamento com geração de imagem segue o fluxo de confirmação de **Gerar ou transformar imagem**.
- Pedidos e respostas têm limite de 128 KiB. O pedido limita a resposta a 8.192 tokens e aguarda até 60 segundos. Na continuação, envia as sequências anteriores concluídas na ordem em que foram aplicadas. Uma edição posterior invalida a continuação para que o contexto corresponda ao papel.

## Contrato de desenho

A proposta é um objeto `{ "versao": 1, "passos": [...] }` com 1 a 24 passos. Cada passo tem `rotulo` de 1 a 60 caracteres, sem links, `cor` hexadecimal `#RRGGBB` e `espessura` inteira de 1 a 32 pixels. Os pontos `{ "x": 0, "y": 0 }` usam inteiros de 0 a 1000 nas duas dimensões, do primeiro ao último pixel do papel.

| `tipo`  | Campos                                                                               | Comando interno |
| ------- | ------------------------------------------------------------------------------------ | --------------- |
| `forma` | `forma` (`linha`, `retangulo` ou `elipse`), `inicio`, `fim`, `preenchida` (booleano) | `DesenharForma` |
| `traco` | `pontos` com 1 a 64 posições                                                         | `TracarPincel`  |

Valide o objeto completo antes de criar a camada. Cada comando é construído com os campos previstos no contrato. Rejeite chaves extras, comandos fora da lista, coordenadas inválidas e sequências cujo custo de histórico ultrapasse 96 MiB, incluindo a criação da camada. A seleção do documento, o identificador da nova camada e a ordem das edições são responsabilidade do editor.

## Etapas

1. **Demonstração local.** Mostre os dez passos e seu progresso. Crie a camada junto com o primeiro desenho e dê a cada passo uma entrada no histórico existente. Pause ou cancele entre edições. Cancelar conserva o que já foi aplicado para desfazer pelo histórico. Interrompa se o documento ou a revisão mudar ou o alvo deixar de ser a camada esperada.
2. **Geração por texto.** Integre o provedor com credencial dedicada e cancelamento de pedidos. Valide a resposta contra o contrato local mesmo com JSON Schema no provedor. Mostre o plano antes da aplicação e descarte respostas obsoletas após troca de documento. Permita corrigir a descrição e repetir após erro.
3. **Continuar o desenho.** Permita pedir uma nova sequência para complementar a anterior. Avalie contexto visual reduzido com consentimento e acrescente comandos, como texto e ferramentas de seleção, após definir parâmetros e verificar o impacto de cada um. Planeje o refinamento com geração de imagem como uma ação explícita.
4. **Validação e publicação.** Verifique respostas inválidas, cancelamento, troca de documento, tentativa de pintar outra camada e recuperação após erro. Execute dez passos e desfaça os dez, verificando os pixels e as camadas. Use respostas simuladas para testar integração sem credenciais e confirme o fluxo publicado.
