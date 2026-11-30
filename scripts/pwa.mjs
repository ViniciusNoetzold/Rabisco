import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const CODIGO_WORKER = new URL('../src/pwa/sw.js', import.meta.url);
const ARQUIVO_EDITOR = /\.(?:js|mjs|css|woff2?|ttf|otf|svg|ico|png|jpe?g|webp|avif)$/i;
const ARQUIVO_DADOS = /\.(?:onnx|wasm|bin)$/i;

async function listarArquivos(diretorio, pasta) {
  const arquivos = [];
  for (const entrada of await readdir(join(diretorio, pasta), { withFileTypes: true })) {
    const caminho = `${pasta}/${entrada.name}`;
    if (entrada.isDirectory()) arquivos.push(...(await listarArquivos(diretorio, caminho)));
    else if (entrada.isFile()) arquivos.push(caminho);
  }
  return arquivos;
}

async function revisao(diretorio, arquivos, codigo = '') {
  const hash = createHash('sha256').update(codigo);
  for (const caminho of arquivos.sort()) {
    const bytes = await readFile(join(diretorio, caminho));
    hash.update(`${caminho}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest('hex').slice(0, 20);
}

/** Gera o service worker apenas para o diretório final de um build. */
export async function gerarPwa(diretorio) {
  const [assets, fontes, icones, modelos, codigo] = await Promise.all([
    listarArquivos(diretorio, 'assets'),
    listarArquivos(diretorio, 'fonts'),
    listarArquivos(diretorio, 'icons'),
    listarArquivos(diretorio, 'modelos'),
    readFile(CODIGO_WORKER, 'utf8'),
  ]);
  const editor = [
    'index.html',
    'manifest.webmanifest',
    'favicon.svg',
    ...[...assets, ...fontes, ...icones].filter((arquivo) => ARQUIVO_EDITOR.test(arquivo)),
  ];
  const dados = [...assets, ...modelos].filter((arquivo) => ARQUIVO_DADOS.test(arquivo));
  const [revisaoEditor, revisaoDados] = await Promise.all([
    revisao(diretorio, editor, codigo),
    revisao(diretorio, dados),
  ]);
  // Pages redireciona /index.html para /. Guardar a URL canônica evita uma resposta
  // redirecionada no cache, incompatível com navegações interceptadas pelo worker.
  const urls = editor.map((caminho) =>
    caminho === 'index.html' ? '/' : '/' + caminho.split('/').map(encodeURIComponent).join('/'),
  );
  await writeFile(
    join(diretorio, 'sw.js'),
    `const BUILD_EDITOR = ${JSON.stringify(revisaoEditor)};\nconst BUILD_DADOS = ${JSON.stringify(revisaoDados)};\nconst ARQUIVOS_EDITOR = ${JSON.stringify(urls)};\n\n${codigo}`,
  );
  console.log(`PWA Rabisco preparado com ${editor.length} arquivos para abrir o editor offline.`);
}
