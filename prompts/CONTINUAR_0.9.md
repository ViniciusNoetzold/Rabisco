# Continuar depois da 0.9

A versão 0.9 inclui **Tutor Rabi** na aba IA. Há lições locais de formas, perspectiva e luz e sombra, explicações de ferramentas, perguntas por texto e dicas com uma captura reduzida do papel confirmada pela pessoa. Os guias são adicionados com uma camada de prática e podem ser desfeitos juntos. [Plano](PROMPT_0.9.md) · [Guia de uso](../docs/guia-de-uso.md)

A atualização 0.9.1 acrescenta NVIDIA FLUX.1 Schnell para imagens e NVIDIA Nemotron ou Groq GPT-OSS 20B no **Desenhe pra mim**. As chaves ficam separadas na memória da aba. O proxy NVIDIA é compartilhado pelo Cloudflare e pelo Vite. [Configuração](../docs/provedores-ia.md)

A 0.9.1 passou em 414 testes unitários, 22 regressões no Edge e no build do Cloudflare. As novas chamadas foram simuladas no navegador. As rotas também foram conferidas no runtime local do Cloudflare, junto com o SHA-256 do LaMa. Para medir a qualidade dos resultados de cada serviço, use a conta da pessoa e sua ação explícita de envio.

O tutor e o agente compartilham a chave OpenRouter em memória. O modelo inicial é gratuito e há uma opção Gemini com créditos. O callback OAuth reabre o painel que iniciou a conexão. Testes de geração e visão usam respostas simuladas. A verificação com o serviço real exige a conta da pessoa e sua ação de envio.

Cada push para `main` inicia o deploy do Cloudflare Pages. [Editor publicado](https://rabisco-editor.pages.dev/) · [Configuração do deploy](../docs/deploy-cloudflare.md)

## Verificação da 0.9

Passaram 377 testes unitários, 22 cenários de regressão no Edge e a compilação de produção do Cloudflare. A verificação do tutor usa respostas simuladas e inclui lições, pintura na prática, guia bloqueado, desfazer/refazer, perguntas com e sem imagem, confirmação de envio, cancelamento e troca de documento. O retorno OAuth foi conferido no modo estrito do React e o painel em 390 × 844 px.

Desfazer um guia recuperou o papel original byte a byte. Ao refazer, as camadas, a opacidade e o bloqueio foram recuperados. A maior diferença de pixels medida foi de um nível por canal nas bordas suavizadas, compatível com arredondamento do Canvas. Guias usam o orçamento de histórico de 96 MiB, incluindo duas camadas novas.

## Verificação da instalação web na 0.9.2

A compilação do Cloudflare e os 419 testes unitários passaram. Na prévia de produção, o Edge emitiu o convite nativo e retornou zero erros em `Page.getAppManifest` e `Page.getInstallabilityErrors`. Sem rede, o editor abriu numa nova aba, recuperou os pixels com o mesmo SHA-256 e exibiu **Converter em ASCII** em **Filtros**.

No ensaio de atualização entre duas compilações, o service worker novo ficou em espera enquanto a versão anterior tinha uma janela aberta. A ativação ocorreu após liberar a última janela. Ao abrir o editor novamente, a versão nova recuperou o desenho com o mesmo SHA-256 dos pixels.

## Próxima etapa

O [plano de fechamento da 1.0](PROMPT_1.0.md) prioriza a instalação web, conforme a escolha da pessoa responsável. A 0.9.2 integra a PWA. Confira a instalação e a reabertura offline também no endereço HTTPS após o deploy. Continue pela validação ampla de arquivos e recuperação, acessibilidade, internacionalização e medição do candidato. A distribuição Tauri segue depois da instalação web.

## Em outro computador

```powershell
git clone https://github.com/ViniciusNoetzold/Rabisco.git
cd Rabisco
npm install
npm run dev
```

Valide mudanças com `npm test`, `npm run build:cloudflare` e os testes de navegador pertinentes. O script de publicação preserva os modelos e divide o LaMa conforme o limite de tamanho do Pages.
