import { Tensor, type InferenceSession } from 'onnxruntime-web/wasm';
import { describe, expect, it, vi } from 'vitest';
import { ampliarComModelo } from '../../src/ia-local/ampliar';
import type { PixelBuffer } from '../../src/layers/types';

const LADO_SAIDA = 672;

function modeloFalso(retorno: () => Tensor) {
  const run = vi.fn(async (_entrada: Record<string, Tensor>) => ({ output: retorno() }));
  const carregar = vi.fn(
    async () =>
      ({ inputNames: ['input'], outputNames: ['output'], run }) as unknown as InferenceSession,
  );
  return { carregar, run };
}

function tensorLuminancia(brilho: number) {
  const forma = [1, 1, LADO_SAIDA, LADO_SAIDA];
  return new Tensor('float32', new Float32Array(LADO_SAIDA ** 2).fill(brilho), forma);
}

function pixel(imagem: PixelBuffer, x: number, y: number) {
  const i = (y * imagem.width + x) * 4;
  return Array.from(imagem.data.subarray(i, i + 4));
}

describe('super-resolução local', () => {
  it('amplia por 3× e aplica a luminância da rede, preservando as diferenças de cor', async () => {
    const forma: number[][] = [];
    const entrada: number[] = [];
    const { carregar, run } = modeloFalso(() => tensorLuminancia(0.6));
    run.mockImplementationOnce(async (tensores) => {
      forma.push([...tensores.input.dims]);
      entrada.push(tensores.input.data[0] as number);
      return { output: tensorLuminancia(0.6) };
    });
    const pixels = { width: 1, height: 1, data: Uint8ClampedArray.of(128, 80, 40, 255) };
    const resultado = await ampliarComModelo(pixels, carregar);
    expect(carregar).toHaveBeenCalledWith('ampliar-espcn');
    expect(forma).toEqual([[1, 1, 224, 224]]);
    expect(entrada[0]).toBeCloseTo(89.792 / 255);
    expect(resultado).toMatchObject({ width: 3, height: 3 });
    expect(pixel(resultado, 2, 2)).toEqual([191, 143, 103, 255]);
    expect(pixel(pixels, 0, 0)).toEqual([128, 80, 40, 255]);
  });

  it('elimina a cor invisível do tensor e interpola o alfa sem criar franjas dessa cor', async () => {
    const { carregar, run } = modeloFalso(() => tensorLuminancia(0));
    run.mockImplementationOnce(async (tensores) => {
      expect(tensores.input.data[5]).toBeCloseTo(0.299);
      expect(tensores.input.data[6]).toBe(0);
      return { output: tensorLuminancia(0) };
    });
    const resultado = await ampliarComModelo(
      {
        width: 2,
        height: 1,
        data: Uint8ClampedArray.of(255, 0, 0, 255, 0, 0, 255, 0),
      },
      carregar,
    );
    expect(pixel(resultado, 2, 1).slice(1)).toEqual([0, 0, 170]);
    expect(pixel(resultado, 3, 1).slice(1)).toEqual([0, 0, 85]);
    expect(pixel(resultado, 5, 1)).toEqual([0, 0, 0, 0]);
  });

  it('recorta as margens num resultado em dois blocos e informa o progresso', async () => {
    const { carregar, run } = modeloFalso(() => {
      const saida = tensorLuminancia(0.9);
      const luma = saida.data as Float32Array;
      luma.fill(0.4, 15 * LADO_SAIDA + 15, 15 * LADO_SAIDA + LADO_SAIDA - 15);
      return saida;
    });
    const progresso = vi.fn();
    const resultado = await ampliarComModelo(
      {
        width: 215,
        height: 1,
        data: new Uint8ClampedArray(215 * 4).fill(255),
      },
      carregar,
      progresso,
    );
    expect(run).toHaveBeenCalledTimes(2);
    expect(progresso.mock.calls).toEqual([[50], [100]]);
    expect(resultado).toMatchObject({ width: 645, height: 3 });
    expect(pixel(resultado, 641, 0)).toEqual([102, 102, 102, 255]);
    expect(pixel(resultado, 642, 0)).toEqual([102, 102, 102, 255]);
  });

  it('rejeita dimensões acima do limite de documento antes de carregar o modelo', async () => {
    const { carregar } = modeloFalso(() => tensorLuminancia(0));
    await expect(
      ampliarComModelo(
        {
          width: 2731,
          height: 1,
          data: new Uint8ClampedArray(2731 * 4),
        },
        carregar,
      ),
    ).rejects.toThrow('A ampliação de 3× ultrapassa');
    expect(carregar).not.toHaveBeenCalled();
  });

  it('recusa resultado com dimensões diferentes da saída ESPCN', async () => {
    const { carregar } = modeloFalso(() => new Tensor('float32', Float32Array.of(0), [1, 1, 1, 1]));
    await expect(
      ampliarComModelo(
        {
          width: 1,
          height: 1,
          data: Uint8ClampedArray.of(10, 20, 30, 255),
        },
        carregar,
      ),
    ).rejects.toThrow('dimensões inválidas');
  });
});
