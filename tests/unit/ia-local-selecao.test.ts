import { Tensor, type InferenceSession } from 'onnxruntime-web/wasm';
import { describe, expect, it, vi } from 'vitest';
import { selecionarComModelo, type ModeloSlimSam } from '../../src/ia-local/selecao';

const papel = {
  width: 4,
  height: 1,
  data: Uint8ClampedArray.of(255, 0, 0, 255, 0, 0, 0, 0, 0, 100, 0, 255, 0, 0, 255, 255),
};

describe('seleção local com SlimSAM', () => {
  it('usa o clique no quadro ajustado, escolhe a máscara com maior confiança e preserva transparência', async () => {
    const imagem = new Tensor('float32', Float32Array.of(1), [1]);
    const posicoes = new Tensor('float32', Float32Array.of(2), [1]);
    const liberar = vi.spyOn(imagem, 'dispose');
    const codificador = {
      run: vi.fn(async ({ pixel_values }: InferenceSession.FeedsType) => {
        expect(pixel_values.dims).toEqual([1, 3, 1024, 1024]);
        expect(pixel_values.data[0]).toBeCloseTo((1 - 0.485) / 0.229);
        expect(pixel_values.data[1024 * 1024]).toBeCloseTo(-0.456 / 0.224);
        expect(pixel_values.data[1024 * 256]).toBe(0);
        return { image_embeddings: imagem, image_positional_embeddings: posicoes };
      }),
    };
    const decodificador = {
      run: vi.fn(async (entrada: InferenceSession.FeedsType) => {
        expect(entrada.image_embeddings).toBe(imagem);
        expect(entrada.image_positional_embeddings).toBe(posicoes);
        expect(entrada.input_points.dims).toEqual([1, 1, 1, 2]);
        expect(Array.from(entrada.input_points.data as Float32Array)).toEqual([64, 128]);
        expect(Array.from(entrada.input_labels.data as BigInt64Array)).toEqual([1n]);

        const area = 256 * 256;
        const campos = new Float32Array(3 * area).fill(-1);
        campos.fill(1, 0, area);
        for (let y = 0; y < 64; y++) campos.fill(1, area + y * 256, area + y * 256 + 128);
        return {
          iou_scores: new Tensor('float32', Float32Array.of(0.3, 0.9, 0.1), [1, 1, 3]),
          pred_masks: new Tensor('float32', campos, [1, 1, 3, 256, 256]),
        };
      }),
    };
    const carregar = vi.fn(async (modelo: ModeloSlimSam) =>
      modelo === 'slimsam-codificador' ? codificador : decodificador,
    );

    await expect(selecionarComModelo(papel, { x: 0.25, y: 0.5 }, carregar)).resolves.toEqual(
      Uint8Array.of(255, 0, 0, 0),
    );
    expect(carregar.mock.calls).toEqual([['slimsam-codificador'], ['slimsam-decodificador']]);
    expect(liberar).toHaveBeenCalledOnce();
  });

  it('ignora pontos em pixels transparentes ou fora do papel sem carregar os pesos', async () => {
    const carregar = vi.fn();
    await expect(selecionarComModelo(papel, { x: 1.5, y: 0 }, carregar)).resolves.toEqual(
      new Uint8Array(4),
    );
    await expect(selecionarComModelo(papel, { x: 4, y: 0 }, carregar)).resolves.toEqual(
      new Uint8Array(4),
    );
    expect(carregar).not.toHaveBeenCalled();
  });

  it('recusa uma saída incompatível e libera os tensores de entrada', async () => {
    const iou = new Tensor('float32', Float32Array.of(0.9), [1]);
    const liberar = vi.spyOn(iou, 'dispose');
    const carregar = vi.fn(async (modelo: ModeloSlimSam) => ({
      run: async () =>
        modelo === 'slimsam-codificador'
          ? {
              image_embeddings: new Tensor('float32', Float32Array.of(1), [1]),
              image_positional_embeddings: new Tensor('float32', Float32Array.of(1), [1]),
            }
          : { iou_scores: iou },
    }));

    await expect(selecionarComModelo(papel, { x: 0, y: 0 }, carregar)).rejects.toThrow(
      'máscaras com dimensões inesperadas',
    );
    expect(liberar).toHaveBeenCalledOnce();
  });
});
