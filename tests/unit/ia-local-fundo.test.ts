import { describe, expect, it } from 'vitest';
import {
  aplicarMascaraFundo,
  LADO_U2NETP,
  normalizarMascaraFundo,
  prepararEntradaFundo,
} from '../../src/ia-local/fundo';

const celulas = LADO_U2NETP ** 2;

describe('remoção de fundo com U²-Net lite', () => {
  it('prepara os canais RGB nas três posições NCHW e normaliza pelo valor máximo', () => {
    const entrada = prepararEntradaFundo({
      width: 1,
      height: 1,
      data: Uint8ClampedArray.of(100, 50, 0, 255),
    });
    expect(entrada).toHaveLength(celulas * 3);
    expect(entrada[celulas - 1]).toBeCloseTo((1 - 0.485) / 0.229);
    expect(entrada[celulas]).toBeCloseTo((0.5 - 0.456) / 0.224);
    expect(entrada[celulas * 2]).toBeCloseTo((0 - 0.406) / 0.225);
  });

  it('preenche áreas invisíveis em branco só para a inferência', () => {
    const entrada = prepararEntradaFundo({
      width: 1,
      height: 1,
      data: Uint8ClampedArray.of(0, 42, 196, 0),
    });
    expect(entrada[0]).toBeCloseTo((1 - 0.485) / 0.229);
    expect(entrada[celulas]).toBeCloseTo((1 - 0.456) / 0.224);
    expect(entrada[celulas * 2]).toBeCloseTo((1 - 0.406) / 0.225);
  });

  it('preserva a posição e os valores intermediários do mapa da primeira saída', () => {
    const saida = new Float32Array(celulas).fill(0.2);
    saida[123] = 0.5;
    saida[456] = 0.8;
    const mascara = normalizarMascaraFundo(saida);
    expect(mascara[0]).toBe(0);
    expect(mascara[123]).toBeCloseTo(0.5);
    expect(mascara[456]).toBe(1);
    expect(saida[123]).toBe(0.5);
  });

  it('mantém valores finitos numa previsão uniforme e recusa saídas inválidas', () => {
    expect(normalizarMascaraFundo(new Float32Array(celulas).fill(0.25))[100]).toBe(0.25);
    expect(() => normalizarMascaraFundo(new Float32Array(1))).toThrow('máscara inválida');
    const saida = new Float32Array(celulas);
    saida[100] = NaN;
    expect(() => normalizarMascaraFundo(saida)).toThrow('máscara inválida');
  });

  it('reduz alfa com bordas suaves sem mudar dimensões, cor ou pixels de origem', () => {
    const dados = Uint8ClampedArray.of(67, 36, 222, 255, 1, 2, 3, 106, 4, 5, 6, 0);
    const mascara = new Float32Array(celulas);
    for (let y = 0; y < LADO_U2NETP; y++) {
      const inicio = LADO_U2NETP * y;
      mascara.fill(1, inicio + LADO_U2NETP / 2, inicio + LADO_U2NETP);
    }

    const resultado = aplicarMascaraFundo({ width: 3, height: 1, data: dados }, mascara);
    expect(resultado.width).toBe(3);
    expect(resultado.height).toBe(1);
    expect(Array.from(resultado.data)).toEqual([67, 36, 222, 0, 1, 2, 3, 53, 4, 5, 6, 0]);
    expect([dados[3], dados[7], dados[11]]).toEqual([255, 106, 0]);
  });
});
