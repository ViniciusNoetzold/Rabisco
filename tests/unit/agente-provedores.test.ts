import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { enviarChatExterno, validarChaveExterna } from '../../src/agente/provedores';

const requisicao = vi.fn<typeof fetch>();

beforeEach(() => {
  requisicao.mockReset();
  vi.stubGlobal('fetch', requisicao);
});

afterEach(() => vi.unstubAllGlobals());

describe('Provedores externos de desenho', () => {
  it.each([
    ['nvidia', 'nvapi-ficticia', 'nvidia/nemotron-3.5-bolt-e4b', '/api/ia/nvidia/chat'],
    [
      'groq',
      'gsk_ficticia',
      'openai/gpt-oss-20b',
      'https://api.groq.com/openai/v1/chat/completions',
    ],
  ] as const)(
    'usa o destino fixo de %s e transmite a chave apenas no cabeçalho',
    async (provedor, chave, model, destino) => {
      const body = { model, stream: false };
      const reply = Response.json({ choices: [] });
      const { signal } = new AbortController();
      requisicao.mockResolvedValueOnce(reply);

      await expect(enviarChatExterno(provedor, ` ${chave} `, body, signal)).resolves.toBe(reply);
      expect(requisicao).toHaveBeenCalledWith(destino, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${chave}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal,
      });
    },
  );

  it('rejeita chaves trocadas ou com caracteres de controle', () => {
    expect(() => validarChaveExterna('groq', 'nvapi-ficticia')).toThrow('Groq');
    expect(() => validarChaveExterna('nvidia', 'nvapi-ficticia\r\nInjecao: sim')).toThrow('NVIDIA');
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('rejeita modelos que não constam no provedor antes do envio', async () => {
    await expect(
      enviarChatExterno(
        'groq',
        'gsk_ficticia',
        { model: 'nvidia/nemotron-3.5-bolt-e4b' },
        new AbortController().signal,
      ),
    ).rejects.toThrow('modelo de desenho');
    expect(requisicao).not.toHaveBeenCalled();
  });
});
