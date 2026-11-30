import { describe, expect, it, vi } from 'vitest';
import { atenderProxyIA } from '../../scripts/proxy-ia.mjs';

const ORIGEM = 'https://rabisco-editor.pages.dev';
const chave = 'Bearer nvapi-chave-ficticia-teste';
const imagem = { prompt: 'Uma casinha ilustrada', width: 1024, height: 1024, steps: 4 };
const chat = {
  model: 'nvidia/nemotron-3.5-bolt-e4b',
  messages: [
    { role: 'system', content: 'Planeje um desenho' },
    { role: 'user', content: 'Uma casa' },
  ],
  max_tokens: 8192,
  stream: false,
  response_format: {
    type: 'json_schema',
    json_schema: { strict: true, schema: { type: 'object' } },
  },
};

function pedido(caminho = 'imagem', dados: unknown = imagem, headers?: Record<string, string>) {
  return new Request(`${ORIGEM}/api/ia/nvidia/${caminho}`, {
    method: 'POST',
    headers: {
      Origin: ORIGEM,
      Authorization: chave,
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(dados),
  });
}

function json(dados: unknown, status = 200, headers?: Record<string, string>) {
  return Response.json(dados, { status, headers });
}

describe('proxy NVIDIA com chave da pessoa', () => {
  it('encaminha somente a imagem para o endpoint fixo e devolve resposta sem cache', async () => {
    const requisitar = vi.fn<typeof fetch>().mockResolvedValue(json({ artifacts: [] }));
    const resposta = await atenderProxyIA(
      pedido('imagem', imagem, { Cookie: 'privado=1' }),
      requisitar,
    );
    expect(resposta?.status).toBe(200);
    expect(resposta?.headers.get('Cache-Control')).toBe('no-store');
    expect(resposta?.headers.has('Access-Control-Allow-Origin')).toBe(false);
    expect(requisitar).toHaveBeenCalledTimes(1);
    const [url, opcoes] = requisitar.mock.calls[0];
    expect(url).toBe('https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell');
    expect(opcoes).toMatchObject({
      method: 'POST',
      credentials: 'omit',
      redirect: 'manual',
      cache: 'no-store',
    });
    const headers = new Headers(opcoes?.headers);
    expect(headers.get('Authorization')).toBe(chave);
    expect(headers.has('Cookie')).toBe(false);
    expect(JSON.parse(String(opcoes?.body))).toEqual(imagem);
  });

  it('aceita chat estruturado do modelo autorizado', async () => {
    const requisitar = vi.fn<typeof fetch>().mockResolvedValue(json({ choices: [] }));
    expect((await atenderProxyIA(pedido('chat', chat), requisitar))?.status).toBe(200);
    expect(requisitar.mock.calls[0][0]).toBe(
      'https://integrate.api.nvidia.com/v1/chat/completions',
    );
    expect(JSON.parse(String(requisitar.mock.calls[0][1]?.body)).model).toBe(
      'stg/nvidia/nemotron-3.5-bolt-e4b',
    );
  });

  it('usa o identificador do catálogo somente se o alias standalone retornar 404', async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ erro: 'Modelo não encontrado' }, 404))
      .mockResolvedValueOnce(json({ choices: [] }));
    expect((await atenderProxyIA(pedido('chat', chat), requisitar))?.status).toBe(200);
    expect(
      requisitar.mock.calls.map(([, opcoes]) => JSON.parse(String(opcoes?.body)).model),
    ).toEqual(['stg/nvidia/nemotron-3.5-bolt-e4b', 'nvidia/nemotron-3.5-bolt-e4b']);
  });

  it.each([
    [{ Origin: 'https://outro.example' }, 403],
    [{ 'Sec-Fetch-Site': 'cross-site' }, 403],
    [{ Authorization: 'Bearer gsk_outra-chave' }, 401],
    [{ 'Content-Type': 'text/plain' }, 415],
    [{ 'Content-Length': '1000000' }, 413],
  ])(
    'rejeita origem, chave, formato ou tamanho antes de chamar a NVIDIA %#',
    async (headers, status) => {
      const requisitar = vi.fn<typeof fetch>();
      expect((await atenderProxyIA(pedido('imagem', imagem, headers), requisitar))?.status).toBe(
        status,
      );
      expect(requisitar).not.toHaveBeenCalled();
    },
  );

  it('rejeita campos de destino, modelos e prompts fora dos limites', async () => {
    const requisitar = vi.fn<typeof fetch>();
    for (const req of [
      pedido('imagem', { ...imagem, url: 'https://outro.example' }),
      pedido('imagem', { ...imagem, prompt: 'a'.repeat(10001) }),
      pedido('chat', { ...chat, model: 'outro/modelo' }),
      pedido('chat', { ...chat, stream: true }),
    ])
      expect((await atenderProxyIA(req, requisitar))?.status).toBe(400);
    expect(requisitar).not.toHaveBeenCalled();
  });

  it('deixa os assets para o Pages e limita os métodos das rotas de IA', async () => {
    const requisitar = vi.fn<typeof fetch>();
    expect(await atenderProxyIA(new Request(`${ORIGEM}/modelos/lama.onnx`), requisitar)).toBeNull();
    expect(
      (await atenderProxyIA(new Request(`${ORIGEM}/api/ia/nvidia/chat`), requisitar))?.status,
    ).toBe(405);
    expect(requisitar).not.toHaveBeenCalled();
  });

  it('mantém o erro do provedor sem reproduzir conteúdo sensível ou seguir redirecionamento', async () => {
    for (const status of [401, 302]) {
      const requisitar = vi
        .fn<typeof fetch>()
        .mockResolvedValue(json({ segredo: chave }, status, { Location: 'https://outro.example' }));
      const resposta = await atenderProxyIA(pedido(), requisitar);
      expect(resposta?.status).toBe(status === 401 ? 401 : 502);
      expect(await resposta?.text()).not.toContain(chave);
      expect(requisitar).toHaveBeenCalledTimes(1);
    }
  });

  it('limita resposta sem Content-Length', async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValue(json({ texto: 'a'.repeat(256 * 1024) }));
    expect((await atenderProxyIA(pedido('chat', chat), requisitar))?.status).toBe(502);
  });

  it('consulta o mesmo trabalho pendente sem repetir a geração', async () => {
    const id = '12345678-1234-1234-1234-123456789012';
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({}, 202, { 'NVCF-REQID': id }))
      .mockResolvedValueOnce(json({ choices: [] }));
    const resposta = await atenderProxyIA(pedido('chat', chat), requisitar);
    expect(resposta?.status).toBe(200);
    expect(requisitar.mock.calls.map(([url, opcoes]) => [url, opcoes?.method])).toEqual([
      ['https://integrate.api.nvidia.com/v1/chat/completions', 'POST'],
      [`https://api.nvcf.nvidia.com/v2/nvcf/pexec/status/${id}`, 'GET'],
    ]);
  });

  it('rejeita acompanhamento com identificador de trabalho malformado', async () => {
    const requisitar = vi
      .fn<typeof fetch>()
      .mockResolvedValue(json({}, 202, { 'NVCF-REQID': 'https://outro.example' }));
    expect((await atenderProxyIA(pedido('chat', chat), requisitar))?.status).toBe(502);
    expect(requisitar).toHaveBeenCalledTimes(1);
  });
});
