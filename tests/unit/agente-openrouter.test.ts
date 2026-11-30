import { Buffer } from 'node:buffer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  iniciarAutenticacaoOpenRouter,
  receberAutenticacaoOpenRouter,
} from '../../src/agente/autenticacao';
import {
  gerarPlanoDesenho,
  LIMITE_DESCRICAO_DESENHO,
  MODELO_GEMINI,
  type ModeloDesenho,
} from '../../src/agente/openrouter';
import { PLANO_EXEMPLO } from '../../src/agente/plano';
import { enviarChatExterno } from '../../src/agente/provedores';

vi.mock('../../src/agente/provedores', async (importarOriginal) => ({
  ...(await importarOriginal<typeof import('../../src/agente/provedores')>()),
  enviarChatExterno: vi.fn(),
}));

const pedido = {
  descricao: ' Uma casinha com uma nuvem ',
  largura: 1024,
  altura: 640,
  chave: 'chave-ficticia',
};
const requisicao = vi.fn<typeof fetch>();
const requisicaoExterna = vi.mocked(enviarChatExterno);

beforeEach(() => {
  requisicao.mockReset();
  requisicaoExterna.mockReset();
  vi.stubGlobal('fetch', requisicao);
});

afterEach(() => vi.unstubAllGlobals());

function resultadoGeracao(plano: unknown, finish_reason = 'stop') {
  return Response.json({
    choices: [{ finish_reason, message: { content: JSON.stringify(plano) } }],
  });
}

describe('Geração de planos por NVIDIA e Groq', () => {
  it.each([
    {
      provedor: 'nvidia',
      modelo: 'nvidia/nemotron-3.5-bolt-e4b',
      chave: 'nvapi-chave-ficticia',
      parametros: { max_tokens: 8192, chat_template_kwargs: { enable_thinking: false } },
    },
    {
      provedor: 'groq',
      modelo: 'openai/gpt-oss-20b',
      chave: 'gsk_chave-ficticia',
      parametros: { max_completion_tokens: 4096 },
    },
  ] as const)(
    'envia ao provedor $provedor com o esquema de desenho',
    async ({ provedor, modelo, chave, parametros }) => {
      requisicaoExterna.mockResolvedValueOnce(resultadoGeracao(PLANO_EXEMPLO));
      const { signal } = new AbortController();
      await expect(gerarPlanoDesenho({ ...pedido, provedor, chave }, signal)).resolves.toEqual(
        PLANO_EXEMPLO,
      );

      const [[destino, credencial, corpo, sinal]] = requisicaoExterna.mock.calls;
      expect({ destino, credencial, sinal }).toEqual({
        destino: provedor,
        credencial: chave,
        sinal: signal,
      });
      expect(corpo).toMatchObject({
        model: modelo,
        stream: false,
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'plano_rabisco', strict: true },
        },
        ...parametros,
      });
      expect(corpo).not.toHaveProperty('provider');
      expect(JSON.stringify(corpo)).not.toContain(chave);
      expect(requisicao).not.toHaveBeenCalled();
    },
  );

  it('recusa modelo de outro provedor e credencial com prefixo incorreto antes do envio', async () => {
    const { signal } = new AbortController();
    await expect(
      gerarPlanoDesenho({ ...pedido, provedor: 'nvidia', modelo: MODELO_GEMINI }, signal),
    ).rejects.toThrow('Escolha uma das opções de modelo');
    await expect(
      gerarPlanoDesenho({ ...pedido, provedor: 'groq', chave: 'nvapi-chave-ficticia' }, signal),
    ).rejects.toThrow(/chave.*Groq/i);
    expect(requisicaoExterna).not.toHaveBeenCalled();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('mantém a validação local do plano vindo da NVIDIA', async () => {
    const plano = {
      versao: 1,
      passos: [{ ...PLANO_EXEMPLO.passos[0], url: 'https://example.net' }],
    };
    requisicaoExterna.mockResolvedValueOnce(resultadoGeracao(plano));
    await expect(
      gerarPlanoDesenho(
        { ...pedido, provedor: 'nvidia', chave: 'nvapi-chave-ficticia' },
        new AbortController().signal,
      ),
    ).rejects.toThrow('Passo 1');
  });

  it('exibe o processamento pendente da NVIDIA sem reenviar', async () => {
    requisicaoExterna.mockResolvedValueOnce(Response.json({}, { status: 202 }));
    await expect(
      gerarPlanoDesenho(
        { ...pedido, provedor: 'nvidia', chave: 'nvapi-chave-ficticia' },
        new AbortController().signal,
      ),
    ).rejects.toThrow('A NVIDIA ainda está processando este pedido.');
    expect(requisicaoExterna).toHaveBeenCalledOnce();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('não envia um segundo pedido nem mostra a mensagem remota após falha da Groq', async () => {
    const chave = 'gsk_chave-ficticia';
    requisicaoExterna.mockResolvedValueOnce(Response.json({ error: chave }, { status: 429 }));
    await expect(
      gerarPlanoDesenho({ ...pedido, provedor: 'groq', chave }, new AbortController().signal),
    ).rejects.toThrow('O serviço Groq recebeu muitos pedidos. Aguarde um pouco e tente novamente.');
    expect(requisicaoExterna).toHaveBeenCalledOnce();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('descarta a resposta externa quando o pedido foi cancelado', async () => {
    const controle = new AbortController();
    requisicaoExterna.mockImplementationOnce(async () => {
      controle.abort();
      return resultadoGeracao(PLANO_EXEMPLO);
    });
    await expect(
      gerarPlanoDesenho(
        { ...pedido, provedor: 'groq', chave: 'gsk_chave-ficticia' },
        controle.signal,
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('Geração de planos pelo OpenRouter', () => {
  it('usa o roteador gratuito por padrão e retorna o plano validado', async () => {
    requisicao.mockResolvedValueOnce(resultadoGeracao(PLANO_EXEMPLO));
    const { signal } = new AbortController();

    await expect(gerarPlanoDesenho(pedido, signal)).resolves.toEqual(PLANO_EXEMPLO);

    const [[url, opcoes]] = requisicao.mock.calls;
    expect(url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(opcoes).toMatchObject({
      method: 'POST',
      headers: { Authorization: 'Bearer chave-ficticia' },
      signal,
      credentials: 'omit',
      redirect: 'error',
    });
    const corpo = JSON.parse(String(opcoes?.body));
    expect(corpo).toMatchObject({
      model: 'openrouter/free',
      stream: false,
      response_format: {
        type: 'json_schema',
        json_schema: {
          strict: true,
          schema: {
            additionalProperties: false,
            properties: { passos: { items: { anyOf: expect.any(Array) } } },
          },
        },
      },
    });
    expect(corpo.provider).toEqual({ require_parameters: true, data_collection: 'deny' });
    expect(JSON.parse(corpo.messages[1].content)).toEqual({
      descricao: pedido.descricao.trim(),
      largura: pedido.largura,
      altura: pedido.altura,
    });
    expect(opcoes?.body).not.toContain(pedido.chave);
  });

  it('usa Gemini e restringe os provedores ao Google quando a pessoa seleciona essa opção', async () => {
    requisicao.mockResolvedValueOnce(resultadoGeracao(PLANO_EXEMPLO));
    await gerarPlanoDesenho({ ...pedido, modelo: MODELO_GEMINI }, new AbortController().signal);

    const corpo = JSON.parse(String(requisicao.mock.calls[0][1]?.body));
    expect(corpo).toMatchObject({
      model: 'google/gemini-3.1-flash-lite',
      provider: {
        require_parameters: true,
        data_collection: 'deny',
        only: ['google-ai-studio', 'google-vertex'],
      },
    });
  });

  it.each(['openrouter/auto', 'toString'])('recusa modelo fora da lista %s', async (modelo) => {
    await expect(
      gerarPlanoDesenho(
        { ...pedido, modelo: modelo as ModeloDesenho },
        new AbortController().signal,
      ),
    ).rejects.toThrow('Escolha uma das opções de modelo');
    expect(requisicao).not.toHaveBeenCalled();
  });

  it.each([404, 503])('informa indisponibilidade HTTP %s do roteador gratuito', async (status) => {
    requisicao.mockResolvedValueOnce(Response.json({ error: 'sem rota' }, { status }));
    await expect(gerarPlanoDesenho(pedido, new AbortController().signal)).rejects.toThrow(
      'está indisponível no OpenRouter',
    );
    expect(requisicao).toHaveBeenCalledOnce();
    const corpo = JSON.parse(String(requisicao.mock.calls[0][1]?.body));
    expect(corpo.model).toBe('openrouter/free');
    expect(corpo).not.toHaveProperty('models');
  });

  it('mantém o desenho base e a primeira continuação no segundo complemento', async () => {
    const complemento = { versao: 1, passos: [PLANO_EXEMPLO.passos.at(-1)] };
    requisicao
      .mockResolvedValueOnce(resultadoGeracao(complemento))
      .mockResolvedValueOnce(resultadoGeracao(complemento));
    const { signal } = new AbortController();
    const primeiro = await gerarPlanoDesenho({ ...pedido, anterior: [PLANO_EXEMPLO] }, signal);
    await gerarPlanoDesenho({ ...pedido, anterior: [PLANO_EXEMPLO, primeiro] }, signal);

    const contextos = requisicao.mock.calls.map(([, opcoes]) => {
      const corpo = JSON.parse(String(opcoes?.body));
      return JSON.parse(corpo.messages[1].content).planosAnteriores;
    });
    expect(contextos).toEqual([[PLANO_EXEMPLO], [PLANO_EXEMPLO, complemento]]);
  });

  it.each([
    { descricao: '   ' },
    { descricao: 'a'.repeat(LIMITE_DESCRICAO_DESENHO + 1) },
    { largura: 0 },
    { largura: 8192, altura: 4096 },
    { chave: 'chave inválida\n123' },
    { anterior: [] },
    { anterior: [{ versao: 1, passos: [], imagem: 'não enviar' }] },
  ])('rejeita antes de enviar dados inválidos %o', async (mudanca) => {
    await expect(
      gerarPlanoDesenho({ ...pedido, ...mudanca }, new AbortController().signal),
    ).rejects.toThrow();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('limita o contexto de um plano anterior antes de enviá-lo', async () => {
    const anterior = {
      versao: 1,
      passos: [{ ...PLANO_EXEMPLO.passos[0], rotulo: ' '.repeat(128 * 1024) + 'Forma' }],
    };
    await expect(
      gerarPlanoDesenho({ ...pedido, anterior: [anterior] }, new AbortController().signal),
    ).rejects.toThrow('excedem o limite do pedido');
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('rejeita comandos desconhecidos mesmo quando o provedor terminou com sucesso', async () => {
    requisicao.mockResolvedValueOnce(
      resultadoGeracao({
        versao: 1,
        passos: [
          {
            ...PLANO_EXEMPLO.passos[0],
            tipo: 'apagar',
          },
        ],
      }),
    );
    await expect(gerarPlanoDesenho(pedido, new AbortController().signal)).rejects.toThrow(
      'Passo 1',
    );
  });

  it('descarta respostas truncadas e corpos acima do limite', async () => {
    const { signal } = new AbortController();
    requisicao.mockResolvedValueOnce(resultadoGeracao(PLANO_EXEMPLO, 'length'));
    await expect(gerarPlanoDesenho(pedido, signal)).rejects.toThrow('incompleto');

    const cancelarLeitura = vi.fn();
    const corpoGrande = new ReadableStream<Uint8Array>({
      start(leitor) {
        leitor.enqueue(new Uint8Array(128 * 1024 + 1));
      },
      cancel: cancelarLeitura,
    });
    requisicao.mockResolvedValueOnce(new Response(corpoGrande));
    await expect(gerarPlanoDesenho(pedido, signal)).rejects.toThrow('grande demais');
    expect(cancelarLeitura).toHaveBeenCalledOnce();
  });

  it('normaliza a falha HTTP sem reproduzir campos devolvidos pelo provedor', async () => {
    requisicao.mockResolvedValueOnce(Response.json({ error: pedido.chave }, { status: 402 }));
    await expect(gerarPlanoDesenho(pedido, new AbortController().signal)).rejects.toThrow(
      'Confira o saldo e o limite da chave no OpenRouter.',
    );
  });

  it('para com AbortError sem reproduzir o motivo recebido do chamador', async () => {
    const controlador = new AbortController();
    requisicao.mockImplementationOnce(async () => {
      controlador.abort('texto privado do chamador');
      throw controlador.signal.reason;
    });

    await expect(gerarPlanoDesenho(pedido, controlador.signal)).rejects.toMatchObject({
      name: 'AbortError',
      message: 'A geração do desenho foi cancelada.',
    });
  });
});

function abrirJanela(href = 'https://rabisco-editor.pages.dev/editor?teste=1#papel') {
  const entradas = new Map<string, string>();
  const mudarDePagina = vi.fn();
  const local = {
    assign: mudarDePagina,
    href,
    origin: new URL(href).origin,
    pathname: new URL(href).pathname,
  };
  const substituirUrl = vi.fn((_estado: unknown, _titulo: string, novaUrl: string) => {
    local.href = novaUrl;
  });
  vi.stubGlobal('window', {
    location: local,
    sessionStorage: {
      setItem: entradas.set.bind(entradas),
      getItem: entradas.get.bind(entradas),
      removeItem: entradas.delete.bind(entradas),
    },
    history: { state: null, replaceState: substituirUrl },
  });
  return { entradas, local, mudarDePagina, substituirUrl };
}

describe('Autenticação OpenRouter', () => {
  it('gera PKCE S256 e state e guarda apenas a tentativa na aba', async () => {
    const { entradas, mudarDePagina } = abrirJanela();
    await iniciarAutenticacaoOpenRouter();

    expect(entradas.size).toBe(1);
    const tentativa = JSON.parse([...entradas.values()][0]);
    const url = new URL(mudarDePagina.mock.calls[0][0]);
    const hash = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(tentativa.verificador),
    );
    expect(Object.keys(tentativa)).toEqual(['verificador', 'state', 'iniciadaEm']);
    expect(tentativa.verificador).toHaveLength(43);
    expect(tentativa.verificador).not.toBe(tentativa.state);
    expect(url.origin + url.pathname).toBe('https://openrouter.ai/auth');
    expect(url.searchParams.get('callback_url')).toBe(
      'https://rabisco-editor.pages.dev/editor?rabisco_auth=openrouter',
    );
    expect(url.searchParams.get('state')).toBe(tentativa.state);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe(Buffer.from(hash).toString('base64url'));
    expect(url.searchParams.get('limit')).toBe('1');
    expect(url.searchParams.get('expiration')).toBe('1-day');
    expect(url.href).not.toContain(tentativa.verificador);
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('consome o estado e limpa o endereço antes de trocar o código uma única vez', async () => {
    const { entradas, local, substituirUrl } = abrirJanela();
    await iniciarAutenticacaoOpenRouter();
    const tentativa = JSON.parse([...entradas.values()][0]);
    const retorno = new URL(local.href);
    retorno.searchParams.set('rabisco_auth', 'openrouter');
    retorno.searchParams.set('code', 'apenas-um-codigo');
    retorno.searchParams.set('state', tentativa.state);
    local.href = retorno.href;
    requisicao.mockImplementationOnce(async () => {
      expect(entradas.size).toBe(0);
      expect(local.href).toBe('https://rabisco-editor.pages.dev/editor?teste=1#papel');
      return Response.json({ key: pedido.chave });
    });

    const recebimento = receberAutenticacaoOpenRouter();
    await expect(receberAutenticacaoOpenRouter()).resolves.toBeNull();
    await expect(recebimento).resolves.toBe(pedido.chave);

    expect(substituirUrl).toHaveBeenCalledOnce();
    expect(requisicao).toHaveBeenCalledOnce();
    const [[url, opcoes]] = requisicao.mock.calls;
    expect(url).toBe('https://openrouter.ai/api/v1/auth/keys');
    expect(JSON.parse(String(opcoes?.body))).toEqual({
      code: 'apenas-um-codigo',
      code_verifier: tentativa.verificador,
      code_challenge_method: 'S256',
    });
    expect(entradas.size).toBe(0);
  });

  it.each(['state incorreto', 'estado vencido', 'parâmetros duplicados'])(
    'rejeita %s sem trocar o código',
    async (falha) => {
      const { entradas, local } = abrirJanela('https://rabisco-editor.pages.dev/');
      await iniciarAutenticacaoOpenRouter();
      const [chave, valor] = [...entradas.entries()][0];
      const tentativa = JSON.parse(valor);
      const state = falha === 'state incorreto' ? 'outro-state' : tentativa.state;
      if (falha === 'estado vencido') {
        entradas.set(chave, JSON.stringify({ ...tentativa, iniciadaEm: Date.now() - 600001 }));
      }
      const duplicado = falha === 'parâmetros duplicados' ? '&code=outro-codigo' : '';
      local.href += `?rabisco_auth=openrouter&code=codigo&state=${state}${duplicado}`;

      await expect(receberAutenticacaoOpenRouter()).rejects.toThrow('venceu ou é inválida');
      expect(entradas.size).toBe(0);
      expect(local.href).toBe('https://rabisco-editor.pages.dev/');
      expect(requisicao).not.toHaveBeenCalled();
    },
  );

  it('ignora parâmetros genéricos de uma URL sem a marca de retorno do Rabisco', async () => {
    const { substituirUrl } = abrirJanela(
      'https://rabisco-editor.pages.dev/?code=cid&state=parametro',
    );
    await expect(receberAutenticacaoOpenRouter()).resolves.toBeNull();
    expect(substituirUrl).not.toHaveBeenCalled();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('limpa a tentativa e o endereço quando a pessoa recusa a autorização', async () => {
    const { entradas, local } = abrirJanela('https://rabisco-editor.pages.dev/');
    await iniciarAutenticacaoOpenRouter();
    local.href += '?rabisco_auth=openrouter&error=access_denied&error_description=erro-externo';
    await expect(receberAutenticacaoOpenRouter()).rejects.toThrow(
      'A conexão com o OpenRouter foi cancelada.',
    );
    expect(local.href).toBe('https://rabisco-editor.pages.dev/');
    expect(entradas.size).toBe(0);
    expect(requisicao).not.toHaveBeenCalled();
  });
});
