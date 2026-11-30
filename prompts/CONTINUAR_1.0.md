# Continuar depois da 1.0

A 1.0.0 fecha a versão web. A interface fala português, inglês e espanhol, com o seletor em **Exibir › Preferências**. A troca não recria o documento. O mesmo grupo oferece alto contraste e interface em 115% ou 130%, sem alterar o papel. No celular, a faixa rola com o dedo, os menus recolhidos abrem inteiros na tela e o painel do ateliê vira gaveta pelo botão **Camadas**. O código original está sob a [licença MIT](../LICENSE). [Critérios da 1.0](PROMPT_1.0.md) · [Histórico](../CHANGELOG.md)

Cada push para `main` inicia o deploy do Cloudflare Pages e o workflow **Qualidade do Rabisco**, que roda os testes unitários e o build do Cloudflare. [Editor publicado](https://rabisco-editor.pages.dev/) · [Configuração do deploy](../docs/deploy-cloudflare.md)

## Verificação da 1.0.0

Passaram 423 testes unitários, os 129 cenários E2E no Edge e o build do Cloudflare. Os cenários incluem `mobile.spec.ts` em 375 × 812 com toque, `acessibilidade.spec.ts` e `fluxos-1-0.spec.ts`. Este último cobre o fluxo de iniciante em menos de três minutos. No endereço publicado, o editor mostrou a versão 1.0.0, registrou o service worker e o manifesto e trocou para inglês. A rota de IA recusou um GET com 405.

## Como manter os idiomas

- Textos da interface passam por `t('…')` de `src/i18n`. Componentes usam `useT()`. Módulos que mostram texto fora do React importam `t` e chamam `useIdioma()` no componente que redesenha.
- As traduções ficam em `src/i18n/nucleo.ts`, `faixa.ts`, `acessibilidade.ts` e `paineis.ts`, no formato `'texto em português': ['English', 'Español']`.
- Constantes de módulo guardam a chave em português e são traduzidas onde aparecem, como em `t(MENSAGENS[estado])`. Prompts enviados aos modelos de IA não são traduzidos.
- `tests/unit/i18n.test.ts` falha quando um `t('…')` literal não tem tradução ou quando os marcadores `{nome}` divergem entre os idiomas.

## Pendências

- Validar em aparelhos reais: instalação, desenho com dedo e caneta, pinça para zoom, dois dedos para desfazer e o celular na horizontal.
- Medir os pedidos de IA com contas reais e ação explícita de envio da pessoa.
- O pacote principal passou de 500 kB (169 kB compactado) com os catálogos de idioma. Um próximo passo é carregar o catálogo do idioma escolhido sob demanda.
- Considerar a lista de camadas antes dos controles de traço na gaveta do celular.
- Formatar com Prettier os arquivos antigos que ainda acusam diferenças (`npx prettier --check src tests`).

## Próxima etapa

A distribuição desktop com Tauri vem depois da versão web. Defina os sistemas, o empacotamento e a atualização antes de adicionar dependências nativas. [Roteiro](../ROADMAP.md)

## Em outro computador

```powershell
git clone https://github.com/ViniciusNoetzold/Rabisco.git
cd Rabisco
npm install
npm run dev
```

Valide mudanças com `npm test`, `npm run build:cloudflare` e `npm run test:e2e`. A suíte E2E sobe o Vite na porta 5173; feche servidores antigos nessa porta antes de rodá-la.
