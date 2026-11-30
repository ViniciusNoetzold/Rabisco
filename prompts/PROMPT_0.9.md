# Rabisco 0.9 — Tutor Rabi

O Rabi ajuda a praticar com lições locais, explica ferramentas e responde perguntas sobre desenho. A pessoa pode preparar uma captura reduzida do papel, conferir a prévia e enviá-la para receber dicas. Os guias entram como camadas novas, com uma camada de prática acima.

## Decisões

- As lições iniciais cobrem formas, perspectiva com um ponto de fuga e luz e sombra. O progresso registra os passos que a pessoa marca como concluídos. As instruções e os guias são conteúdo original do Rabisco.
- O painel usa a chave em memória e os modelos do OpenRouter já disponíveis no agente. O padrão é o roteador gratuito. O Gemini com créditos exige seleção explícita. O roteador gratuito filtra capacidades, incluindo visão e saída estruturada, conforme o pedido. [Roteador gratuito](https://openrouter.ai/docs/guides/routing/routers/free-router)
- A pergunta por texto envia a descrição, as dimensões do papel e até seis pares recentes de pergunta e resposta. O aviso identifica o OpenRouter e o provedor escolhido pelo roteador, ou Google no modo Gemini. A chave é enviada somente ao OpenRouter.
- **Olhar meu desenho** prepara uma captura do composto visível inteiro, com até 512 px por lado. O painel mostra a imagem congelada antes do botão **Enviar pergunta e imagem**. É possível remover a captura. Uma edição do papel invalida a captura e as propostas de guia associadas.
- O tutor devolve texto simples, até quatro dicas e um guia opcional limitado a seis passos do contrato da 0.8. A interface só adiciona o guia quando a pessoa confirma. O cliente valida a resposta inteira, as dimensões e os limites antes de aplicar.
- **Traçar por cima** cria **Guia do Rabi**, com opacidade de 28% e pixels bloqueados, e **Prática com Rabi**, ativa para desenhar. A ação inteira ocupa um item do histórico. O orçamento de 96 MiB inclui as duas camadas e os recortes de desenho.

## Etapas

1. Integrar o catálogo local de lições e explicações de ferramentas. Permitir navegar pelos passos, marcar a prática e aplicar o guia.
2. Integrar perguntas com a credencial e a escolha de modelos existentes. Mostrar o histórico, permitir cancelar e recuperar após erro. Descartar respostas e guias pendentes ao trocar de documento.
3. Integrar a captura reduzida, sua prévia e a confirmação por envio. Validar o conteúdo binário, o tamanho e a resolução da imagem antes da requisição.
4. Verificar lições, guias, pintura na camada de prática, desfazer e refazer. Usar respostas simuladas para perguntas e visão, conferir a ausência de envio antes da confirmação e verificar troca de documento, cancelamento e tela móvel. Publicar pela `main` e conferir a versão no site.
