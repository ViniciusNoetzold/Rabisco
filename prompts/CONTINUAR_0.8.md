# Continuar depois da 0.8

A versão 0.8.1 inclui o agente **Desenhe pra mim** com geração de planos pelo OpenRouter, autenticação OAuth PKCE ou chave própria em memória, revisão das etapas e execução em uma camada própria. O modelo inicial é o roteador gratuito e o Gemini com créditos é opcional. A demonstração local usa o mesmo contrato. Há pausa, cancelamento, desfazer por etapa e continuação com contexto dos planos anteriores. [Plano da 0.8](PROMPT_0.8.md)

**Gerar ou transformar imagem** tem seletor de estilo e prévia antes de inserir. A versão da interface vem de `package.json`. Cada push para `main` publica no Cloudflare Pages. [Editor publicado](https://rabisco-editor.pages.dev/) · [Deploy](../docs/deploy-cloudflare.md)

## Verificação

Passaram 345 testes unitários, 22 cenários de regressão no Edge e o build do Cloudflare. A verificação do agente cobriu revisão antes de aplicar, complementos sucessivos, cancelamento, comandos inválidos, troca de documento, desfazer e controles em tela de 390 × 844. O callback OAuth foi conferido no modo estrito do React, incluindo remoção da chave e estado inválido.

Execute `npm install`, `npm test`, `npm run build:cloudflare` e os testes de navegador. A geração de planos e a autenticação usaram respostas simuladas. Uma verificação de geração real exige uma conta OpenRouter com créditos e ação explícita de envio no editor.

## Próxima etapa

Planejar a 0.9, **Tutor Rabi**, com dicas, lições e modo de traçar por cima. Antes de integrar visão, definir prévia e consentimento para cada captura enviada, destino, tamanho e política de dados. As credenciais seguem em memória. Ampliar o contrato de comandos somente depois de definir limites e desfazer de cada operação.

## Em outro computador

```powershell
git clone https://github.com/ViniciusNoetzold/Rabisco.git
cd Rabisco
npm install
npm run dev
```
