import { validarDimensoes } from '../document/dimensoes';
import type { PixelBuffer } from '../layers/types';

export const LADO_U2NETP = 320;
const CELULAS_U2NETP = LADO_U2NETP * LADO_U2NETP;
const MEDIA_RGB = [0.485, 0.456, 0.406];
const DESVIO_RGB = [0.229, 0.224, 0.225];

function validarPixels(pixels: PixelBuffer): void {
  validarDimensoes(pixels.width, pixels.height);
  if (pixels.data.length !== pixels.width * pixels.height * 4)
    throw new Error('Os pixels não correspondem às dimensões da imagem.');
}

function eixoInterpolado(origem: number, destino: number) {
  const primeiro = new Uint16Array(destino);
  const segundo = new Uint16Array(destino);
  const peso = new Float32Array(destino);
  for (let i = 0; i < destino; i++) {
    const centro = Math.max(0, Math.min(origem - 1, ((i + 0.5) * origem) / destino - 0.5));
    primeiro[i] = Math.floor(centro);
    segundo[i] = Math.min(origem - 1, primeiro[i] + 1);
    peso[i] = centro - primeiro[i];
  }
  return { primeiro, segundo, peso };
}

function interpolar(a: number, b: number, peso: number): number {
  return a + (b - a) * peso;
}

function canalSobreBranco(dados: Uint8ClampedArray, pixel: number, canal: number): number {
  return interpolar(255, dados[pixel + canal], dados[pixel + 3] / 255);
}

/** Prepara os três canais RGB do U²-Net lite no formato NCHW. */
export function prepararEntradaFundo(pixels: PixelBuffer): Float32Array {
  validarPixels(pixels);
  const { width, height, data } = pixels;
  const horizontal = eixoInterpolado(width, LADO_U2NETP);
  const vertical = eixoInterpolado(height, LADO_U2NETP);
  const entrada = new Float32Array(CELULAS_U2NETP * 3);
  let maximo = 0;

  for (let y = 0; y < LADO_U2NETP; y++) {
    const topo = vertical.primeiro[y] * width;
    const base = vertical.segundo[y] * width;
    for (let x = 0; x < LADO_U2NETP; x++) {
      const esquerda = horizontal.primeiro[x];
      const direita = horizontal.segundo[x];
      const i = y * LADO_U2NETP + x;
      for (let canal = 0; canal < 3; canal++) {
        const superior = interpolar(
          canalSobreBranco(data, (topo + esquerda) * 4, canal),
          canalSobreBranco(data, (topo + direita) * 4, canal),
          horizontal.peso[x],
        );
        const inferior = interpolar(
          canalSobreBranco(data, (base + esquerda) * 4, canal),
          canalSobreBranco(data, (base + direita) * 4, canal),
          horizontal.peso[x],
        );
        const valor = interpolar(superior, inferior, vertical.peso[y]);
        entrada[canal * CELULAS_U2NETP + i] = valor;
        maximo = Math.max(maximo, valor);
      }
    }
  }

  const divisor = maximo || 1;
  for (let canal = 0; canal < 3; canal++) {
    const inicio = canal * CELULAS_U2NETP;
    const fim = inicio + CELULAS_U2NETP;
    for (let i = inicio; i < fim; i++)
      entrada[i] = (entrada[i] / divisor - MEDIA_RGB[canal]) / DESVIO_RGB[canal];
  }
  return entrada;
}

/** Converte a primeira saída do modelo em opacidades de 0 a 1. */
export function normalizarMascaraFundo(saida: Float32Array): Float32Array {
  if (saida.length !== CELULAS_U2NETP) throw new Error('O modelo retornou uma máscara inválida.');
  let minimo = Infinity;
  let maximo = -Infinity;
  for (const valor of saida) {
    if (!Number.isFinite(valor)) throw new Error('O modelo retornou uma máscara inválida.');
    minimo = Math.min(minimo, valor);
    maximo = Math.max(maximo, valor);
  }

  const amplitude = maximo - minimo;
  if (amplitude <= 1e-6)
    return new Float32Array(CELULAS_U2NETP).fill(Math.max(0, Math.min(1, maximo)));
  return saida.map((valor) => (valor - minimo) / amplitude);
}

/** Aplica a máscara nas dimensões originais, mantendo a transparência da fonte. */
export function aplicarMascaraFundo(pixels: PixelBuffer, mascara: Float32Array): PixelBuffer {
  validarPixels(pixels);
  if (mascara.length !== CELULAS_U2NETP) throw new Error('A máscara de recorte está incompleta.');
  const { width, height } = pixels;
  const data = new Uint8ClampedArray(pixels.data);
  const horizontal = eixoInterpolado(LADO_U2NETP, width);
  const vertical = eixoInterpolado(LADO_U2NETP, height);

  for (let y = 0; y < height; y++) {
    const topo = vertical.primeiro[y] * LADO_U2NETP;
    const base = vertical.segundo[y] * LADO_U2NETP;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4 + 3;
      if (!data[i]) continue;
      const esquerda = horizontal.primeiro[x];
      const direita = horizontal.segundo[x];
      const peso = horizontal.peso[x];
      const superior = interpolar(mascara[topo + esquerda], mascara[topo + direita], peso);
      const inferior = interpolar(mascara[base + esquerda], mascara[base + direita], peso);
      data[i] *= interpolar(superior, inferior, vertical.peso[y]);
    }
  }

  return { width, height, data };
}
