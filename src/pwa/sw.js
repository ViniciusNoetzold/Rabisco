const PREFIXO_CACHE = 'rabisco-pwa-';
const CACHE_EDITOR = `${PREFIXO_CACHE}editor-${BUILD_EDITOR}`;
const CACHE_DADOS = `${PREFIXO_CACHE}dados-${BUILD_DADOS}`;
const ENTRADA_EDITOR = '/';
const arquivosEditor = new Set(ARQUIVOS_EDITOR);

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches
      .open(CACHE_EDITOR)
      .then((cache) =>
        cache.addAll(ARQUIVOS_EDITOR.map((caminho) => new Request(caminho, { cache: 'reload' }))),
      ),
  );
});

self.addEventListener('activate', (evento) => {
  // A atualização espera as abas da versão anterior fecharem antes de remover seus arquivos.
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves
            .filter(
              (chave) =>
                chave.startsWith(PREFIXO_CACHE) && chave !== CACHE_EDITOR && chave !== CACHE_DADOS,
            )
            .map((chave) => caches.delete(chave)),
        ),
      ),
  );
});

async function abrirEditor(requisicao) {
  // O HTML e seus módulos pertencem à mesma versão até todas as janelas fecharem.
  const cache = await caches.open(CACHE_EDITOR);
  return (await cache.match(ENTRADA_EDITOR)) ?? fetch(requisicao);
}

async function buscarArquivoEditor(requisicao, caminho) {
  const cache = await caches.open(CACHE_EDITOR);
  const arquivo = await cache.match(caminho);
  if (arquivo) return arquivo;
  return fetch(requisicao);
}

async function buscarDados(requisicao) {
  const cache = await caches.open(CACHE_DADOS);
  const salvo = await cache.match(requisicao);
  if (salvo) return { resposta: salvo };

  const resposta = await fetch(requisicao);
  if (
    resposta.status !== 200 ||
    resposta.redirected ||
    resposta.headers.has('Content-Range') ||
    resposta.headers.get('Content-Type')?.includes('text/html')
  ) {
    return { resposta };
  }
  const gravacao = cache.put(requisicao, resposta.clone()).catch(() => undefined);
  return { resposta, gravacao };
}

self.addEventListener('fetch', (evento) => {
  const requisicao = evento.request;
  if (
    requisicao.method !== 'GET' ||
    requisicao.headers.has('Authorization') ||
    requisicao.headers.has('Range')
  )
    return;
  const url = new URL(requisicao.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  if (requisicao.mode === 'navigate') {
    if (url.pathname === '/' || url.pathname === '/index.html') {
      evento.respondWith(abrirEditor(requisicao));
    }
    return;
  }

  if (
    /^\/modelos\/.+\.(?:onnx|bin)$/i.test(url.pathname) ||
    /^\/assets\/.+\.wasm$/i.test(url.pathname)
  ) {
    const dados = buscarDados(requisicao);
    evento.respondWith(dados.then(({ resposta }) => resposta));
    evento.waitUntil(dados.then(({ gravacao }) => gravacao));
    return;
  }

  if (arquivosEditor.has(url.pathname) || url.pathname.startsWith('/assets/')) {
    evento.respondWith(buscarArquivoEditor(requisicao, url.pathname));
  }
});
