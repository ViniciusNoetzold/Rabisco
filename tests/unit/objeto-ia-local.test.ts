import { Tensor, type InferenceSession } from 'onnxruntime-web';
import { describe, expect, it, vi } from 'vitest';
import { apagarComModelo } from '../../src/ia-local/objeto';
import type { PixelBuffer } from '../../src/layers/types';

const lado = 512;
const celulas = lado * lado;

function papel(width: number, height: number): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let indice = 0; indice < data.length; indice += 4) data.set([240, 100, 10, 255], indice);
  return { width, height, data };
}

function resultadoArtificial() {
  const cores = new Float32Array(celulas * 3);
  cores.fill(50, 0, celulas);
  cores.fill(100, celulas, 2 * celulas);
  cores.fill(200, 2 * celulas);
  return new Tensor('float32', cores, [1, 3, lado, lado]);
}

describe('apagar objeto com LaMa', () => {
  it('envia o recorte em NCHW e limita o preenchimento ao RGB da seleção', async () => {
    const fonte = papel(8, 4);
    fonte.data[11 * 4 + 3] = 67;
    fonte.data[25 * 4 + 3] = 0;
    const mascara = new Uint8Array(fonte.width * fonte.height);
    mascara[11] = 255;
    mascara[25] = 1;

    const run = vi.fn(async (entradas: InferenceSession.FeedsType) => {
      const { image, mask } = entradas;
      expect(image).toBeInstanceOf(Tensor);
      expect(mask).toBeInstanceOf(Tensor);
      if (!(image instanceof Tensor) || !(mask instanceof Tensor)) throw new Error('Sem tensores');
      expect(image.dims).toEqual([1, 3, lado, lado]);
      expect(mask.dims).toEqual([1, 1, lado, lado]);
      expect(image.data[0]).toBeCloseTo(240 / 255);
      const alvo = (mask.data as Float32Array).indexOf(1);
      expect(alvo).toBeGreaterThanOrEqual(0);
      for (let canal = 0; canal < 3; canal++) expect(image.data[canal * celulas + alvo]).toBe(0);
      return { output: resultadoArtificial() };
    });
    const carregarModelo = vi.fn(async () => ({ sessao: { run }, Tensor }));
    const original = fonte.data.slice();
    const resultado = await apagarComModelo(fonte, mascara, carregarModelo);
    const esperado = original.slice();
    esperado.set([50, 100, 200], 11 * 4);
    expect(resultado).toEqual({ width: 8, height: 4, data: esperado });
    expect(fonte.data).toEqual(original);
    expect(carregarModelo).toHaveBeenCalledExactlyOnceWith('lama');
  });

  it('mantém pixels isolados na máscara ao reduzir um recorte largo', async () => {
    const fonte = papel(1025, 5);
    const mascara = new Uint8Array(fonte.width * fonte.height);
    const alvoEsquerdo = 2 * fonte.width;
    const alvoDireito = alvoEsquerdo + fonte.width - 1;
    mascara[alvoEsquerdo] = 1;
    mascara[alvoDireito] = 1;

    const run = vi.fn(async ({ mask }: InferenceSession.FeedsType) => {
      if (!(mask instanceof Tensor)) throw new Error('Sem máscara');
      const dados = mask.data as Float32Array;
      const primeiro = dados.indexOf(1);
      expect(primeiro).toBeGreaterThanOrEqual(0);
      expect(primeiro % lado).toBe(0);
      expect(dados[primeiro + lado - 1]).toBe(1);
      return { output: resultadoArtificial() };
    });
    const resultado = await apagarComModelo(fonte, mascara, async () => ({
      sessao: { run },
      Tensor,
    }));
    expect(Array.from(resultado.data.slice(alvoEsquerdo * 4, alvoEsquerdo * 4 + 4))).toEqual([
      50, 100, 200, 255,
    ]);
    expect(Array.from(resultado.data.slice(alvoDireito * 4, alvoDireito * 4 + 4))).toEqual([
      50, 100, 200, 255,
    ]);
  });

  it('não carrega o modelo sem uma máscara válida e contexto fora do recorte', async () => {
    const fonte = papel(2, 2);
    const carregarModelo = vi.fn();
    await expect(apagarComModelo(fonte, new Uint8Array(4), carregarModelo)).resolves.toBe(fonte);
    await expect(apagarComModelo(fonte, Uint8Array.of(1), carregarModelo)).rejects.toThrow(
      'mesmas dimensões',
    );
    await expect(apagarComModelo(fonte, Uint8Array.of(1, 1, 1, 1), carregarModelo)).rejects.toThrow(
      'fora da seleção',
    );
    expect(carregarModelo).not.toHaveBeenCalled();
  });

  it('recusa uma saída com dimensões diferentes das esperadas', async () => {
    const fonte = papel(2, 2);
    const output = new Tensor('float32', new Float32Array(3), [1, 3, 1, 1]);
    const run = vi.fn(async () => ({ output }));
    await expect(
      apagarComModelo(fonte, Uint8Array.of(1, 0, 0, 0), async () => ({ sessao: { run }, Tensor })),
    ).rejects.toThrow('imagem inválida');
    expect(output.location).toBe('none');
  });
});
