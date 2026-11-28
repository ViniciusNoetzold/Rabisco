# Publicar o Rabisco no Cloudflare Pages

Configure o projeto para acompanhar `main` no GitHub. Use a raiz do repositório, o comando `npm run build:cloudflare` e o diretório de saída `output/cloudflare`. O build funciona com Node.js 22.

O pacote de publicação inclui os arquivos do editor e os modelos de IA local. O build divide o modelo LaMa em partes menores que o limite de 25 MiB do Pages. A função do Pages reúne as partes em streaming no endereço `/modelos/lama.onnx`. O navegador continua usando a mesma URL e processa as imagens no aparelho. [Limites do Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Configuração por Git](https://developers.cloudflare.com/pages/configuration/git-integration/)

Para conferir o pacote localmente, execute `npm run build:cloudflare` e `npx wrangler pages dev output/cloudflare`. A compilação de rede local continua usando o comando padrão `npm run build`.
