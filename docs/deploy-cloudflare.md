# Publicar o Rabisco no Cloudflare Pages

O editor está publicado no Cloudflare Pages. Cada push para `main` no GitHub inicia uma publicação de produção. O check **Cloudflare Pages** no commit mostra o estado do build. [Abrir o Rabisco](https://rabisco-editor.pages.dev/)

O projeto `rabisco-editor` usa a integração com o GitHub, Node.js 22, a raiz do repositório, o comando `npm run build:cloudflare` e o diretório de saída `output/cloudflare`.

O arquivo `wrangler.jsonc` define o diretório e a data de compatibilidade do Worker. Além do LaMa, o Worker atende `/api/ia/nvidia/chat` e `/api/ia/nvidia/imagem`. A chave vem de cada pedido e é encaminhada à NVIDIA. As rotas limitam origem, método, modelos, corpo e resposta. O servidor Vite usa o mesmo encaminhamento durante desenvolvimento e prévia local. [Provedores de IA](provedores-ia.md)

O pacote de publicação inclui os arquivos do editor e os modelos de IA local. O build divide o modelo LaMa em partes menores que o limite de 25 MiB do Pages. A função do Pages reúne as partes em streaming no endereço `/modelos/lama.onnx`. O navegador continua usando a mesma URL e processa as imagens no aparelho. [Limites do Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Configuração por Git](https://developers.cloudflare.com/pages/configuration/git-integration/)

Para conferir o pacote localmente, execute `npm run build:cloudflare` e `npx wrangler pages dev output/cloudflare`. A compilação de rede local continua usando o comando padrão `npm run build`.
