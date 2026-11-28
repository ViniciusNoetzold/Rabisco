import { Tensor, type InferenceSession } from 'onnxruntime-web/wasm';
import { dimensoesValidas, validarDimensoes } from '../document/dimensoes';
import { luminancia } from '../filtros/cores';
import type { PixelBuffer, Rect } from '../layers/types';

export const FATOR_ESPCN = 3;
const LADO_ESPCN = 224;
// As quatro convoluções de 5, 3, 3 e 3 pixels somam um raio de cinco pixels de entrada.
const BORDA_ESPCN = 5;
const NUCLEO_ESPCN = LADO_ESPCN - 2 * BORDA_ESPCN;
const LADO_RESULTADO = LADO_ESPCN * FATOR_ESPCN;

function prepararBloco(pixels: PixelBuffer, area: Rect): Float32Array {
  const { width, height, data } = pixels;
  const entrada = new Float32Array(LADO_ESPCN * LADO_ESPCN);
  for (let y = 0; y < LADO_ESPCN; y++) {
    const linha = Math.max(0, Math.min(height - 1, area.y + y - BORDA_ESPCN)) * width;
    for (let x = 0; x < LADO_ESPCN; x++) {
      const coluna = Math.max(0, Math.min(width - 1, area.x + x - BORDA_ESPCN));
      const i = (linha + coluna) * 4;
      entrada[y * LADO_ESPCN + x] =
        (luminancia(data[i], data[i + 1], data[i + 2]) * data[i + 3]) / (255 * 255);
    }
  }
  return entrada;
}

function eixoParaAmpliar(lado: number) {
  const comprimento = lado * FATOR_ESPCN;
  const anterior = new Uint16Array(comprimento);
  const seguinte = new Uint16Array(comprimento);
  const peso = new Float32Array(comprimento);
  for (let i = 0; i < comprimento; i++) {
    const posicao = Math.max(0, Math.min(lado - 1, (i + 0.5) / FATOR_ESPCN - 0.5));
    anterior[i] = Math.floor(posicao);
    seguinte[i] = Math.min(lado - 1, anterior[i] + 1);
    peso[i] = posicao - anterior[i];
  }
  return { anterior, seguinte, peso };
}

function gravarBloco(
  pixels: PixelBuffer,
  resultado: PixelBuffer,
  area: Rect,
  luma: Float32Array,
  horizontal: ReturnType<typeof eixoParaAmpliar>,
  vertical: ReturnType<typeof eixoParaAmpliar>,
): void {
  const fonte = pixels.data;
  const destino = resultado.data;
  const borda = BORDA_ESPCN * FATOR_ESPCN;
  const x0 = area.x * FATOR_ESPCN;
  const y0 = area.y * FATOR_ESPCN;
  const largura = area.width * FATOR_ESPCN;
  const altura = area.height * FATOR_ESPCN;

  for (let dy = 0; dy < altura; dy++) {
    const y = y0 + dy;
    const topo = vertical.anterior[y] * pixels.width;
    const base = vertical.seguinte[y] * pixels.width;
    const py = vertical.peso[y];
    const linhaModelo = (dy + borda) * LADO_RESULTADO + borda;
    for (let dx = 0; dx < largura; dx++) {
      const x = x0 + dx;
      const esquerda = horizontal.anterior[x];
      const direita = horizontal.seguinte[x];
      const px = horizontal.peso[x];
      const a = (topo + esquerda) * 4;
      const b = (topo + direita) * 4;
      const c = (base + esquerda) * 4;
      const d = (base + direita) * 4;
      const pa = (1 - px) * (1 - py) * fonte[a + 3];
      const pb = px * (1 - py) * fonte[b + 3];
      const pc = (1 - px) * py * fonte[c + 3];
      const pd = px * py * fonte[d + 3];
      const alfa = pa + pb + pc + pd;
      const i = (y * resultado.width + x) * 4;
      destino[i + 3] = alfa;
      if (!destino[i + 3]) continue;

      const r = (fonte[a] * pa + fonte[b] * pb + fonte[c] * pc + fonte[d] * pd) / alfa;
      const g =
        (fonte[a + 1] * pa + fonte[b + 1] * pb + fonte[c + 1] * pc + fonte[d + 1] * pd) / alfa;
      const bCor =
        (fonte[a + 2] * pa + fonte[b + 2] * pb + fonte[c + 2] * pc + fonte[d + 2] * pd) / alfa;
      const luminosidade = luma[linhaModelo + dx];
      if (!Number.isFinite(luminosidade)) throw new Error('O modelo devolveu pixels inválidos.');

      // Somar o mesmo delta aos três canais conserva a crominância interpolada. O delta
      // premultiplicado reduz a correção em bordas transparentes, onde há menos cor visível.
      const lumaCorrigida = Math.max(0, Math.min(1, luminosidade)) * 255;
      const ajuste = lumaCorrigida - (luminancia(r, g, bCor) * alfa) / 255;
      destino[i] = r + ajuste;
      destino[i + 1] = g + ajuste;
      destino[i + 2] = bCor + ajuste;
    }
  }
}

/** Amplia a imagem por 3× com ESPCN na luminância. Blocos sobrepostos mantêm as bordas contínuas. */
export async function ampliarComModelo(
  pixels: PixelBuffer,
  carregarModelo: (nome: 'ampliar-espcn') => Promise<InferenceSession>,
  informar?: (percentual: number) => void,
): Promise<PixelBuffer> {
  validarDimensoes(pixels.width, pixels.height);
  if (pixels.data.length !== pixels.width * pixels.height * 4)
    throw new Error('Os pixels não correspondem às dimensões da imagem.');
  const width = pixels.width * FATOR_ESPCN;
  const height = pixels.height * FATOR_ESPCN;
  if (!dimensoesValidas(width, height))
    throw new Error('A ampliação de 3× ultrapassa 8192 px por lado ou 40 milhões de pixels.');

  const sessao = await carregarModelo('ampliar-espcn');
  const entrada = sessao.inputNames[0];
  const saida = sessao.outputNames[0];
  const resultado = { width, height, data: new Uint8ClampedArray(width * height * 4) };
  const horizontal = eixoParaAmpliar(pixels.width);
  const vertical = eixoParaAmpliar(pixels.height);
  const blocos = Math.ceil(pixels.width / NUCLEO_ESPCN) * Math.ceil(pixels.height / NUCLEO_ESPCN);
  let concluidos = 0;
  for (let y = 0; y < pixels.height; y += NUCLEO_ESPCN) {
    for (let x = 0; x < pixels.width; x += NUCLEO_ESPCN) {
      const area = {
        x,
        y,
        width: Math.min(NUCLEO_ESPCN, pixels.width - x),
        height: Math.min(NUCLEO_ESPCN, pixels.height - y),
      };
      const tensor = new Tensor('float32', prepararBloco(pixels, area), [
        1,
        1,
        LADO_ESPCN,
        LADO_ESPCN,
      ]);
      let ampliado: Tensor | undefined;
      try {
        ({ [saida]: ampliado } = await sessao.run({ [entrada]: tensor }, [saida]));
        if (
          !(ampliado?.data instanceof Float32Array) ||
          ampliado.dims.length !== 4 ||
          ampliado.dims[0] !== 1 ||
          ampliado.dims[1] !== 1 ||
          ampliado.dims[2] !== LADO_RESULTADO ||
          ampliado.dims[3] !== LADO_RESULTADO
        )
          throw new Error('O modelo devolveu um bloco com dimensões inválidas.');
        gravarBloco(pixels, resultado, area, ampliado.data, horizontal, vertical);
      } finally {
        tensor.dispose();
        ampliado?.dispose();
      }
      informar?.(Math.round((++concluidos / blocos) * 100));
    }
  }
  return resultado;
}
