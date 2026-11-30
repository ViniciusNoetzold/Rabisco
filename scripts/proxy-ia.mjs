const ROTAS_NVIDIA = {
  '/api/ia/nvidia/chat': {
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    limitePedido: 128 * 1024,
    limiteResposta: 256 * 1024,
  },
  '/api/ia/nvidia/imagem': {
    endpoint: 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell',
    limitePedido: 64 * 1024,
    limiteResposta: 12 * 1024 * 1024,
  },
};

function erroProxyIA(status, mensagem) {
  return Response.json(
    { erro: mensagem },
    {
      status,
      headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    },
  );
}

async function lerBytesProxyIA(corpo, limite, sinal) {
  if (!corpo) throw new Error('Corpo vazio');
  const leitor = corpo.getReader();
  const interromper = () => {
    void leitor.cancel().catch(() => undefined);
  };
  sinal.addEventListener('abort', interromper, { once: true });
  const partes = [];
  let tamanho = 0;
  try {
    while (true) {
      sinal.throwIfAborted();
      const { done, value } = await leitor.read();
      sinal.throwIfAborted();
      if (done) break;
      tamanho += value.byteLength;
      if (tamanho > limite) throw new RangeError('Corpo acima do limite');
      partes.push(value);
    }
    const bytes = new Uint8Array(tamanho);
    let posicao = 0;
    for (const parte of partes) {
      bytes.set(parte, posicao);
      posicao += parte.length;
    }
    return bytes;
  } finally {
    sinal.removeEventListener('abort', interromper);
    void leitor.cancel().catch(() => undefined);
    leitor.releaseLock();
  }
}

function pedidoNvidiaValido(caminho, dados) {
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return false;
  const campos = Object.keys(dados);
  if (caminho.endsWith('/imagem')) {
    return (
      campos.every((campo) => ['prompt', 'width', 'height', 'steps'].includes(campo)) &&
      typeof dados.prompt === 'string' &&
      dados.prompt.trim().length > 0 &&
      dados.prompt.length <= 10000 &&
      dados.width === 1024 &&
      dados.height === 1024 &&
      dados.steps === 4
    );
  }
  const permitidos = [
    'model',
    'messages',
    'response_format',
    'stream',
    'max_tokens',
    'temperature',
    'chat_template_kwargs',
  ];
  return (
    campos.every((campo) => permitidos.includes(campo)) &&
    dados.model === 'nvidia/nemotron-3.5-bolt-e4b' &&
    dados.stream === false &&
    Number.isInteger(dados.max_tokens) &&
    dados.max_tokens >= 1 &&
    dados.max_tokens <= 8192 &&
    (dados.temperature === undefined ||
      (Number.isFinite(dados.temperature) && dados.temperature >= 0 && dados.temperature <= 2)) &&
    (dados.chat_template_kwargs === undefined ||
      (Object.keys(dados.chat_template_kwargs ?? {}).length === 1 &&
        dados.chat_template_kwargs.enable_thinking === false)) &&
    dados.response_format?.type === 'json_schema' &&
    dados.response_format.json_schema?.strict === true &&
    typeof dados.response_format.json_schema.schema === 'object' &&
    Array.isArray(dados.messages) &&
    dados.messages.length === 2 &&
    dados.messages.every(
      (mensagem, i) =>
        mensagem &&
        Object.keys(mensagem).every((campo) => ['role', 'content'].includes(campo)) &&
        mensagem.role === (i === 0 ? 'system' : 'user') &&
        typeof mensagem.content === 'string',
    )
  );
}

function aguardarProxyIA(sinal) {
  sinal.throwIfAborted();
  return new Promise((resolver, rejeitar) => {
    const cancelar = () => {
      clearTimeout(temporizador);
      rejeitar(new DOMException('Pedido encerrado', 'AbortError'));
    };
    const temporizador = setTimeout(() => {
      sinal.removeEventListener('abort', cancelar);
      resolver();
    }, 1500);
    sinal.addEventListener('abort', cancelar, { once: true });
  });
}

/** Encaminha somente as duas operações NVIDIA do editor, com a chave de cada pedido. */
export async function atenderProxyIA(pedido, requisitar = fetch) {
  const url = new URL(pedido.url);
  const rota = ROTAS_NVIDIA[url.pathname];
  if (!Object.hasOwn(ROTAS_NVIDIA, url.pathname)) return null;
  if (pedido.method !== 'POST') return erroProxyIA(405, 'Use POST para chamar a NVIDIA.');
  if (
    pedido.headers.get('Origin') !== url.origin ||
    pedido.headers.get('Sec-Fetch-Site') === 'cross-site'
  ) {
    return erroProxyIA(403, 'Abra esta operação pelo editor Rabisco.');
  }
  const autorizacao = pedido.headers.get('Authorization') ?? '';
  if (!/^Bearer nvapi-[A-Za-z0-9_-]{8,500}$/.test(autorizacao)) {
    return erroProxyIA(401, 'Informe sua chave da NVIDIA.');
  }
  if (!pedido.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) {
    return erroProxyIA(415, 'Envie o pedido como JSON.');
  }
  if (Number(pedido.headers.get('Content-Length')) > rota.limitePedido) {
    return erroProxyIA(413, 'O pedido excedeu o limite de tamanho.');
  }
  const sinal = AbortSignal.any([pedido.signal, AbortSignal.timeout(120_000)]);
  let dados;
  try {
    dados = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(
        await lerBytesProxyIA(pedido.body, rota.limitePedido, sinal),
      ),
    );
  } catch (erro) {
    if (sinal.aborted) return erroProxyIA(504, 'O pedido à NVIDIA foi encerrado.');
    return erroProxyIA(
      erro instanceof RangeError ? 413 : 400,
      'O pedido JSON está inválido ou excedeu o limite.',
    );
  }
  if (!pedidoNvidiaValido(url.pathname, dados)) {
    return erroProxyIA(400, 'Use um modelo e os parâmetros disponíveis no Rabisco.');
  }
  try {
    // A referência standalone usa stg/, enquanto o catálogo público mantém o ID sem prefixo.
    const chat = url.pathname.endsWith('/chat');
    const dadosUpstream = chat ? { ...dados, model: 'stg/nvidia/nemotron-3.5-bolt-e4b' } : dados;
    const opcoes = {
      method: 'POST',
      headers: {
        Authorization: autorizacao,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(dadosUpstream),
      credentials: 'omit',
      redirect: 'manual',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: sinal,
    };
    let resposta = await requisitar(rota.endpoint, opcoes);
    // Só um 404 anterior à criação do trabalho permite usar o identificador do catálogo.
    if (chat && resposta.status === 404) {
      await resposta.body?.cancel();
      resposta = await requisitar(rota.endpoint, { ...opcoes, body: JSON.stringify(dados) });
    }
    // A NVIDIA identifica o mesmo trabalho assíncrono no cabeçalho, sem outro POST de geração.
    const trabalho = resposta.headers.get('NVCF-REQID');
    let consultas = 0;
    while (resposta.status === 202) {
      await resposta.body?.cancel();
      if (consultas++ >= 40) return erroProxyIA(504, 'A NVIDIA ainda está processando o pedido.');
      if (
        !trabalho ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trabalho)
      ) {
        return erroProxyIA(502, 'A NVIDIA não informou como acompanhar o pedido pendente.');
      }
      await aguardarProxyIA(sinal);
      resposta = await requisitar('https://api.nvcf.nvidia.com/v2/nvcf/pexec/status/' + trabalho, {
        method: 'GET',
        headers: {
          Authorization: autorizacao,
          Accept: 'application/json',
          'NVCF-POLL-SECONDS': '5',
        },
        credentials: 'omit',
        redirect: 'manual',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: sinal,
      });
    }
    if (!resposta.ok) {
      await resposta.body?.cancel();
      const status = [400, 401, 402, 403, 404, 422, 429, 503].includes(resposta.status)
        ? resposta.status
        : 502;
      return erroProxyIA(
        status,
        'A NVIDIA não concluiu o pedido. Confira sua chave, cota e modelo.',
      );
    }
    if (!resposta.headers.get('Content-Type')?.toLowerCase().includes('application/json')) {
      await resposta.body?.cancel();
      return erroProxyIA(502, 'A NVIDIA devolveu um formato inesperado.');
    }
    const bytes = await lerBytesProxyIA(resposta.body, rota.limiteResposta, sinal);
    return new Response(bytes, {
      status: resposta.status,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return erroProxyIA(
      sinal.aborted ? 504 : 502,
      sinal.aborted
        ? 'O pedido à NVIDIA foi encerrado ou demorou para responder.'
        : 'Não foi possível conectar à NVIDIA. Tente novamente.',
    );
  }
}
