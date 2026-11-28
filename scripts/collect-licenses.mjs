import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

// O arquivo acompanha a distribuição e é acessível pela janela Sobre.
const root = process.cwd();
const lock = JSON.parse(await readFile(path.join(root, 'package-lock.json'), 'utf8'));
const sections = [await readFile(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8')];
// Só licenças permissivas entram no app (ver docs/FERRAMENTAS.md). Zlib: a do pako (ag-psd).
const PERMITIDAS = ['MIT', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', 'ISC', '0BSD', 'Zlib'];
// Estes arquivos complementam apenas as versões publicadas com o texto integral ausente.
const LICENCAS_AVULSAS = new Map([
  ['guid-typescript@1.0.9', { spdx: 'ISC', arquivo: 'guid-typescript-1.0.9-ISC.txt' }],
  ['onnxruntime-common@1.30.0', { spdx: 'MIT', arquivo: 'onnxruntime-MIT.txt' }],
  ['onnxruntime-web@1.30.0', { spdx: 'MIT', arquivo: 'onnxruntime-MIT.txt' }],
]);

/** Expressões SPDX simples: "A AND B" exige todas permitidas; "A OR B" basta uma. */
function licencaPermitida(expressao = '') {
  const limpa = expressao.replace(/[()]/g, '').trim();
  if (/ OR /.test(limpa)) return limpa.split(/ OR /).some((parte) => licencaPermitida(parte));
  return limpa.split(/ AND /).every((parte) => PERMITIDAS.includes(parte.trim()));
}

for (const [location, item] of Object.entries(lock.packages)) {
  if (!location || item.dev) continue;
  if (!licencaPermitida(item.license)) {
    throw new Error(`Revise a licença de ${location}: ${item.license}`);
  }
  const directory = path.join(root, location);
  const files = await readdir(directory);
  const license = files.find((file) => /^licen[cs]e(\.(txt|md))?$/i.test(file));
  const pacote = location.split('node_modules/').at(-1);
  const avulsa = LICENCAS_AVULSAS.get(`${pacote}@${item.version}`);
  const arquivo = license
    ? path.join(directory, license)
    : avulsa?.spdx === item.license
      ? path.join(root, 'public/licencas', avulsa.arquivo)
      : null;
  if (!arquivo) throw new Error(`Aviso de licença não encontrado em ${location}.`);
  sections.push(
    `\n\n${'='.repeat(72)}\n${location} ${item.version} — ${item.license}\n${'='.repeat(72)}\n${await readFile(arquivo, 'utf8')}`,
  );
}
if (lock.packages['node_modules/onnxruntime-web']?.version === '1.30.0') {
  sections.push(
    '\n\nONNX Runtime — avisos de terceiros\n',
    await readFile(path.join(root, 'public/licencas/onnxruntime-ThirdPartyNotices.txt'), 'utf8'),
  );
}
sections.push(
  '\n\nModelos de imagem e procedência\n',
  await readFile(path.join(root, 'docs/modelos-ia.md'), 'utf8'),
  '\n\nModelos de imagem — Apache License 2.0\n',
  await readFile(path.join(root, 'public/modelos/LICENSE-APACHE-2.0.txt'), 'utf8'),
);
sections.push(
  '\n\nSelawik — OFL 1.1\n',
  await readFile(path.join(root, 'public/fonts/OFL.txt'), 'utf8'),
);
sections.push(
  '\n\nFugue — CC BY 3.0\n',
  await readFile(path.join(root, 'public/icons/FUGUE-LICENSE.txt'), 'utf8'),
);
await writeFile(path.join(root, 'public/THIRD_PARTY_NOTICES.txt'), sections.join('\n'), 'utf8');
console.log('Créditos e licenças da distribuição atualizados.');
