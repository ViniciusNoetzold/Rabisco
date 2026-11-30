import { Buffer } from 'node:buffer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MODELO_DESENHO, MODELO_GEMINI, type ModeloDesenho } from '../../src/agente/openrouter';
import { PLANO_EXEMPLO } from '../../src/agente/plano';
import {
  LIMITE_BYTES_IMAGEM_RABI,
  LIMITE_PERGUNTA_RABI,
  LIMITE_TROCAS_RABI,
  pedirDicasRabi,
} from '../../src/rabi/cliente';

const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==';
const PREVIA = `data:image/png;base64,${PNG_BASE64}`;
const pedido = {
  pergunta: ' Como dou volume à copa? ',
  largura: 800,
  altura: 600,
  chave: 'chave-ficticia',
  modelo: MODELO_DESENHO,
};
const conselho = {
  resposta: 'Defina de onde vem a luz.',
  dicas: ['Use dois tons de verde.'],
  guia: null,
};
const guia = { versao: 1, passos: [PLANO_EXEMPLO.passos[0]] };
const requisicao = vi.fn<typeof fetch>();

beforeEach(() => {
  requisicao.mockReset();
  vi.stubGlobal('fetch', requisicao);
});

afterEach(() => vi.unstubAllGlobals());

function resposta(dados: unknown, finish_reason = 'stop') {
  return Response.json({
    choices: [{ finish_reason, message: { content: JSON.stringify(dados) } }],
  });
}

function corpoEnviado() {
  return JSON.parse(String(requisicao.mock.calls[0]?.[1]?.body));
}

describe('Cliente do Tutor Rabi', () => {
  it('envia só as informações textuais autorizadas e usa o JSON estruturado', async () => {
    const historico = [
      { pergunta: ' Como sombrear? ', resposta: 'Use camadas.', arquivo: 'privado' },
    ];
    requisicao.mockResolvedValueOnce(resposta(conselho));
    const { signal } = new AbortController();

    await expect(pedirDicasRabi({ ...pedido, historico }, signal)).resolves.toEqual(conselho);

    expect(requisicao).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: {
          Authorization: 'Bearer chave-ficticia',
          'Content-Type': 'application/json',
        },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal,
      }),
    );
    const corpo = corpoEnviado();
    expect(corpo).toMatchObject({
      model: 'openrouter/free',
      max_tokens: 4096,
      stream: false,
      response_format: {
        type: 'json_schema',
        json_schema: {
          strict: true,
          schema: { additionalProperties: false, required: ['resposta', 'dicas', 'guia'] },
        },
      },
    });
    expect(corpo.provider).toEqual({ require_parameters: true, data_collection: 'deny' });
    expect(JSON.parse(corpo.messages[1].content)).toEqual({
      pergunta: pedido.pergunta.trim(),
      largura: 800,
      altura: 600,
      historico: [{ pergunta: 'Como sombrear?', resposta: 'Use camadas.' }],
    });
    expect(JSON.stringify(corpo)).not.toContain(pedido.chave);
  });

  it('envia a captura explícita como imagem inline e admite um guia válido no modelo gratuito', async () => {
    const comGuia = { ...conselho, guia };
    requisicao.mockResolvedValueOnce(resposta(comGuia));

    await expect(
      pedirDicasRabi({ ...pedido, imagem: PREVIA }, new AbortController().signal),
    ).resolves.toEqual(comGuia);

    const corpo = corpoEnviado();
    expect(corpo.model).toBe('openrouter/free');
    expect(corpo.messages[1].content).toEqual([
      {
        type: 'text',
        text: JSON.stringify({ pergunta: pedido.pergunta.trim(), largura: 800, altura: 600 }),
      },
      { type: 'image_url', image_url: { url: PREVIA } },
    ]);
    expect(corpo).not.toHaveProperty('models');
  });

  it('limita o modelo Gemini selecionado explicitamente aos provedores do Google', async () => {
    requisicao.mockResolvedValueOnce(resposta(conselho));
    await pedirDicasRabi({ ...pedido, modelo: MODELO_GEMINI }, new AbortController().signal);
    expect(corpoEnviado()).toMatchObject({
      model: 'google/gemini-3.1-flash-lite',
      provider: { only: ['google-ai-studio', 'google-vertex'] },
    });
  });

  it('mantém o pedido em texto quando o papel não comporta as duas camadas do guia', async () => {
    const papelGrande = { ...pedido, largura: 5000, altura: 2800 };
    requisicao.mockResolvedValueOnce(resposta(conselho));
    await expect(pedirDicasRabi(papelGrande, new AbortController().signal)).resolves.toEqual(
      conselho,
    );
    expect(corpoEnviado().messages[0].content).toContain('devolva guia como null');

    requisicao.mockResolvedValueOnce(resposta({ ...conselho, guia }));
    await expect(pedirDicasRabi(papelGrande, new AbortController().signal)).rejects.toThrow(
      'O guia visual do Rabi está inválido.',
    );
  });

  it.each([
    { pergunta: ' ' },
    { pergunta: 'a'.repeat(LIMITE_PERGUNTA_RABI + 1) },
    { largura: 0 },
    { chave: 'chave\ninválida' },
    { modelo: 'openrouter/auto' as ModeloDesenho },
    {
      historico: Array.from({ length: LIMITE_TROCAS_RABI + 1 }, () => ({
        pergunta: 'Q',
        resposta: 'R',
      })),
    },
    {
      historico: Array.from({ length: 5 }, () => ({
        pergunta: 'q'.repeat(1000),
        resposta: 'r'.repeat(900),
      })),
    },
    { imagem: 'https://example.com/rascunho.png' },
    { imagem: `data:image/webp;base64,${PNG_BASE64}` },
    { imagem: 'data:image/png;base64,AAAA' },
  ])('recusa o pedido inválido antes do envio %#', async (mudanca) => {
    await expect(
      pedirDicasRabi({ ...pedido, ...mudanca }, new AbortController().signal),
    ).rejects.toThrow();
    expect(requisicao).not.toHaveBeenCalled();
  });

  it('confere o limite de bytes e o tamanho real da captura', async () => {
    const arquivoGrande = Buffer.alloc(LIMITE_BYTES_IMAGEM_RABI + 1).toString('base64');
    await expect(
      pedirDicasRabi(
        { ...pedido, imagem: `data:image/png;base64,${arquivoGrande}` },
        new AbortController().signal,
      ),
    ).rejects.toThrow('500 KiB');

    const png = Buffer.from(PNG_BASE64, 'base64');
    png.writeUInt32BE(513, 16);
    await expect(
      pedirDicasRabi(
        { ...pedido, imagem: `data:image/png;base64,${png.toString('base64')}` },
        new AbortController().signal,
      ),
    ).rejects.toThrow('512 pixels');
    expect(requisicao).not.toHaveBeenCalled();
  });

  it.each([
    { resposta: '<svg onload="alert(1)"></svg>' },
    { resposta: 'a'.repeat(1201) },
    { dicas: ['a'.repeat(241)] },
    { dicas: Array(5).fill('Teste') },
    { outraPropriedade: 'extra' },
    { guia: { versao: 1, passos: PLANO_EXEMPLO.passos.slice(0, 7) } },
    { guia: { versao: 1, passos: [{ ...PLANO_EXEMPLO.passos[0], tipo: 'apagar' }] } },
  ])('descarta texto ou guia visual fora do contrato %#', async (mudanca) => {
    requisicao.mockResolvedValueOnce(resposta({ ...conselho, ...mudanca }));
    await expect(pedirDicasRabi(pedido, new AbortController().signal)).rejects.toThrow(/inválid/);
  });

  it('não faz fallback pago quando a rota gratuita está indisponível', async () => {
    requisicao.mockResolvedValueOnce(
      Response.json({ error: 'texto do provedor' }, { status: 503 }),
    );
    await expect(
      pedirDicasRabi({ ...pedido, imagem: PREVIA }, new AbortController().signal),
    ).rejects.toThrow('O modelo escolhido não está disponível para o Rabi no momento.');
    expect(requisicao).toHaveBeenCalledOnce();
    expect(corpoEnviado().model).toBe('openrouter/free');
  });

  it('recusa resposta truncada e conteúdo acima do limite de bytes', async () => {
    requisicao.mockResolvedValueOnce(resposta(conselho, 'length'));
    await expect(pedirDicasRabi(pedido, new AbortController().signal)).rejects.toThrow(
      'incompleta',
    );
    requisicao.mockResolvedValueOnce(new Response(new Uint8Array(128 * 1024 + 1)));
    await expect(pedirDicasRabi(pedido, new AbortController().signal)).rejects.toThrow('inválida');
  });

  it('segue o cancelamento e não revela o motivo bruto da interrupção', async () => {
    const controle = new AbortController();
    requisicao.mockImplementationOnce(async () => {
      controle.abort('texto privado');
      throw controle.signal.reason;
    });
    await expect(pedirDicasRabi(pedido, controle.signal)).rejects.toMatchObject({
      name: 'AbortError',
      message: 'O pedido ao Rabi foi cancelado.',
    });
  });
});
