# Provedores de IA do Rabisco

## Gerar imagens com a NVIDIA

Abra **IA › Gerar ou transformar imagem**, selecione **NVIDIA** em **Provedor** e cole sua chave no campo **Chave NVIDIA**. Escolha um estilo e descreva a imagem. Clique em **Enviar à NVIDIA**, confira a prévia e confirme **Inserir em nova camada**. A imagem entra com sua origem e pode ser desfeita.

O modelo é **FLUX.1 Schnell**, na API do catálogo NVIDIA, com saída JPEG quadrada de 1.024 × 1.024 px. O acesso depende da chave, da disponibilidade e das condições da sua conta. Esse fluxo usa geração por texto. A operação **Transformar desenho** está disponível pelo AI Horde. [Chaves NVIDIA](https://build.nvidia.com/settings/api-keys) · [Referência do FLUX.1 Schnell](https://docs.api.nvidia.com/nim/reference/black-forest-labs-flux_1-schnell-infer)

## Desenhar com comandos

Abra **IA › Desenhe pra mim** e escolha o **Provedor**. Cada provedor tem seu campo de chave e seu catálogo de modelos.

| Provedor   | Modelo                                     | Acesso                                                |
| ---------- | ------------------------------------------ | ----------------------------------------------------- |
| NVIDIA     | Nemotron 3.5 Bolt E4B                      | Chave e cota do catálogo NVIDIA                       |
| Groq       | GPT-OSS 20B                                | Chave Groq, com limites do plano gratuito ou da conta |
| OpenRouter | Roteador gratuito ou Gemini 3.1 Flash-Lite | Chave própria ou conexão por OAuth                    |

Escreva a descrição, clique em **Enviar e gerar sequência** e revise as etapas propostas. **Aplicar sequência** desenha em uma camada nova. Pausa, cancelamento e desfazer acompanham a execução. A continuação pode incluir as sequências que já foram aplicadas ao documento. [Modelos NVIDIA](https://build.nvidia.com/nvidia/nemotron-3.5-bolt-e4b) · [Chaves Groq](https://console.groq.com/keys) · [Limites Groq](https://console.groq.com/docs/rate-limits)

## Chaves e conexão

As chaves NVIDIA, Groq e OpenRouter ficam separadas na memória da aba. A chave NVIDIA é compartilhada entre o gerador de imagens e o agente dentro da mesma aba. Recarregar encerra essa memória. O AI Horde mantém sua configuração anterior, incluindo a opção de guardar sua chave no navegador.

A conexão NVIDIA passa pelas rotas do Rabisco no Cloudflare porque a API não autoriza chamadas diretas dessa origem no navegador. O proxy recebe a chave de cada pedido, encaminha somente as operações e os modelos definidos pelo editor e devolve respostas sem cache. Pedidos assíncronos são consultados pelo identificador retornado pela NVIDIA, com prazo e limite de consultas. Cancelar encerra o acompanhamento no editor e a NVIDIA pode continuar o processamento.

Groq e OpenRouter são chamados diretamente do navegador. Os desenhos enviados pelo agente continuam sendo comandos validados localmente. Os resultados só entram no papel após confirmação. [Saída estruturada Groq](https://console.groq.com/docs/structured-outputs)
