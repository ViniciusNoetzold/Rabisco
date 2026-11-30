/* O build acrescenta o tamanho, o ETag e os caminhos das partes em `modelo`. */
export default {
  async fetch(pedido, env, contexto) {
    const respostaIA = await atenderProxyIA(pedido);
    if (respostaIA) return respostaIA;
    if (new URL(pedido.url).pathname !== '/modelos/lama.onnx') return env.ASSETS.fetch(pedido);
    if (pedido.method !== 'GET' && pedido.method !== 'HEAD')
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });

    const headers = {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'public, max-age=3600',
      ETag: modelo.etag,
    };
    if (pedido.headers.get('If-None-Match') === modelo.etag)
      return new Response(null, { status: 304, headers });
    if (pedido.method === 'HEAD')
      return new Response(null, {
        headers: { ...headers, 'Content-Length': String(modelo.tamanho) },
      });

    const respostas = await Promise.all(
      modelo.partes.map(({ caminho }) =>
        env.ASSETS.fetch(new Request(new URL(caminho, pedido.url))),
      ),
    );
    const arquivoAusente = respostas.some((resposta, i) => {
      const tamanho = resposta.headers.get('Content-Length');
      return (
        !resposta.ok || !resposta.body || (tamanho && Number(tamanho) !== modelo.partes[i].tamanho)
      );
    });
    if (arquivoAusente) {
      await Promise.allSettled(respostas.map((resposta) => resposta.body?.cancel()));
      return new Response('Modelo LaMa indisponível nesta publicação.', { status: 502 });
    }

    const fluxo = new FixedLengthStream(modelo.tamanho);
    contexto.waitUntil(
      (async () => {
        for (let i = 0; i < respostas.length; i++) {
          await respostas[i].body.pipeTo(fluxo.writable, {
            preventClose: i + 1 < respostas.length,
          });
        }
      })(),
    );
    return new Response(fluxo.readable, { headers });
  },
};
