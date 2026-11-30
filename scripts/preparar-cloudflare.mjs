import { createHash } from 'node:crypto';
import { readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = fileURLToPath(new URL('../output/cloudflare/', import.meta.url));
const caminhoDoModelo = join(pasta, 'modelos', 'lama.onnx');
const limiteDoPages = 25 * 1024 * 1024;
const tamanhoDaParte = 20 * 1024 * 1024;
const modelo = await readFile(caminhoDoModelo);
const hash = createHash('sha256').update(modelo).digest('hex');
const partes = [];

for (let inicio = 0; inicio < modelo.length; inicio += tamanhoDaParte) {
  const bytes = modelo.subarray(inicio, inicio + tamanhoDaParte);
  const nome = `lama-${hash.slice(0, 12)}-${partes.length + 1}.bin`;
  await writeFile(join(pasta, 'modelos', nome), bytes);
  partes.push({ caminho: `/modelos/${nome}`, tamanho: bytes.length });
}

const worker = await readFile(new URL('./cloudflare-lama.mjs', import.meta.url), 'utf8');
const proxyIA = await readFile(new URL('./proxy-ia.mjs', import.meta.url), 'utf8');
const dados = { partes, tamanho: modelo.length, etag: `"${hash}"` };
await writeFile(
  join(pasta, '_worker.js'),
  `const modelo = ${JSON.stringify(dados)};\n\n${proxyIA}\n\n${worker}`,
);
await writeFile(
  join(pasta, '_routes.json'),
  JSON.stringify({
    version: 1,
    include: ['/modelos/lama.onnx', '/api/ia/nvidia/chat', '/api/ia/nvidia/imagem'],
    exclude: [],
  }),
);
// O arquivo original continua em public e nas compilações normais.
await unlink(caminhoDoModelo);

for (const arquivo of await readdir(pasta, { recursive: true, withFileTypes: true })) {
  if (!arquivo.isFile()) continue;
  if ((await stat(join(arquivo.parentPath, arquivo.name))).size > limiteDoPages)
    throw new Error(`${arquivo.name} ultrapassa o limite de 25 MiB do Cloudflare Pages.`);
}
console.log(`Cloudflare Pages preparado. LaMa em ${partes.length} partes, SHA-256 ${hash}.`);
