import { Buffer } from 'node:buffer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gerarImagemNvidia, type AspectoImagemNvidia } from '../../src/ia/nvidia';

// JPEG sintético de 16 × 16 px, com preenchimento vermelho.
const JPEG =
  '/9j/4AAQSkZJRgABAgAAAQABAAD//gAQTGF2YzYyLjI4LjEwMgD/2wBDAAgEBAQEBAUFBQUFBQYGBgYGBgYGBgYGBgYHBwcICAgHBwcGBgcHCAgICAkJCQgICAgJCQoKCgwMCwsODg4RERT/xABMAAEBAAAAAAAAAAAAAAAAAAAABgEBAQAAAAAAAAAAAAAAAAAABgcQAQAAAAAAAAAAAAAAAAAAAAARAQAAAAAAAAAAAAAAAAAAAAD/wAARCAAQABADASIAAhEAAxEA/9oADAMBAAIRAxEAPwCLAE1/f//Z';
const pedido = {
  prompt: ' Uma floresta em aquarela ',
  chave: 'nvapi-ficticia',
  aspecto: '1:1',
} as const;
const requisicao = vi.fn<typeof fetch>();

beforeEach(() => {
  requisicao.mockReset();
  vi.stubGlobal('fetch', requisicao);
});

afterEach(() => vi.unstubAllGlobals());

describe('Geração de imagens pela NVIDIA', () => {
  it('envia o pedido FLUX ao proxy e retorna o JPEG', async () => {
    requisicao.mockResolvedValueOnce(
      Response.json({ artifacts: [{ finishReason: 'SUCCESS', base64: JPEG }] }),
    );
    const { signal } = new AbortController();

    const resultado = await gerarImagemNvidia(pedido, signal);

    expect(requisicao).toHaveBeenCalledWith(
      '/api/ia/nvidia/imagem',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer nvapi-ficticia',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ prompt: pedido.prompt.trim(), width: 1024, height: 1024, steps: 4 }),
        signal,
      }),
    );
    expect(resultado.modelo).toBe('black-forest-labs/flux.1-schnell');
    expect(resultado.imagem.type).toBe('image/jpeg');
    expect(Buffer.from(await resultado.imagem.arrayBuffer()).toString('base64')).toBe(JPEG);
  });

  it.each([
    { prompt: '   ' },
    { prompt: 'a'.repeat(10001) },
    { aspecto: '16:9' as AspectoImagemNvidia },
    { chave: 'gsk_ficticia' },
  ])('valida o pedido antes do envio %#', async (mudanca) => {
    await expect(
      gerarImagemNvidia({ ...pedido, ...mudanca }, new AbortController().signal),
    ).rejects.toThrow();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it.each([
    { artifacts: [] },
    { artifacts: [{ finishReason: 'ERROR', base64: JPEG }] },
    { artifacts: [{ finishReason: 'SUCCESS', base64: 'bmFvLWUtaW1hZ2Vt' }] },
    { artifacts: [{ finishReason: 'SUCCESS', base64: `data:image/jpeg;base64,${JPEG}` }] },
  ])('recusa um artefato inválido %#', async (corpo) => {
    requisicao.mockResolvedValueOnce(Response.json(corpo));
    await expect(gerarImagemNvidia(pedido, new AbortController().signal)).rejects.toThrow(
      'imagem inválida',
    );
  });

  it('explica a filtragem e omite detalhes brutos do provedor', async () => {
    requisicao.mockResolvedValueOnce(
      Response.json({ artifacts: [{ finishReason: 'CONTENT_FILTERED' }] }),
    );
    await expect(gerarImagemNvidia(pedido, new AbortController().signal)).rejects.toThrow(
      'filtrou',
    );
    requisicao.mockResolvedValueOnce(Response.json({ error: pedido.chave }, { status: 429 }));
    await expect(gerarImagemNvidia(pedido, new AbortController().signal)).rejects.toThrow(
      'limite de pedidos',
    );
  });

  it('cancela a leitura de uma resposta declaradamente maior que o limite', async () => {
    const cancelar = vi.fn();
    requisicao.mockResolvedValueOnce(
      new Response(new ReadableStream({ cancel: cancelar }), {
        headers: { 'Content-Length': String(12 * 1024 * 1024) },
      }),
    );
    await expect(gerarImagemNvidia(pedido, new AbortController().signal)).rejects.toThrow(
      'imagem inválida',
    );
    expect(cancelar).toHaveBeenCalledOnce();
  });

  it('normaliza o cancelamento sem reproduzir o motivo do chamador', async () => {
    const controle = new AbortController();
    requisicao.mockImplementationOnce(async () => {
      controle.abort('detalhes privados');
      throw controle.signal.reason;
    });
    await expect(gerarImagemNvidia(pedido, controle.signal)).rejects.toMatchObject({
      name: 'AbortError',
      message: 'A geração da imagem foi cancelada.',
    });
  });
});
