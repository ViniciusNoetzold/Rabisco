import type { InferenceSession, Tensor } from 'onnxruntime-web';
import { validarDimensoes } from '../document/dimensoes';
import type { PixelBuffer, Rect } from '../layers/types';

const LADO = 512;
const CELULAS = LADO * LADO;

type Mascara = Uint8Array | Uint8ClampedArray;
type CarregarModelo = (
  nome: 'lama',
) => Promise<{ sessao: Pick<InferenceSession, 'run'>; Tensor: typeof Tensor }>;

interface Recorte {
  x: number;
  y: number;
  lado: number;
}

function limitesDaSelecao(mascara: Mascara, largura: number, altura: number): Rect | null {
  let esquerda = largura;
  let topo = altura;
  let direita = -1;
  let base = -1;
  let total = 0;

  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if (!mascara[y * largura + x]) continue;
      esquerda = Math.min(esquerda, x);
      topo = Math.min(topo, y);
      direita = Math.max(direita, x);
      base = Math.max(base, y);
      total++;
    }
  }

  if (!total) return null;
  if (total === mascara.length)
    throw new Error('Deixe uma área fora da seleção para o modelo usar como referência.');
  return { x: esquerda, y: topo, width: direita - esquerda + 1, height: base - topo + 1 };
}

function recortarComMargem(area: Rect, largura: number, altura: number): Recorte {
  const maiorLado = Math.max(largura, altura);
  const lado = Math.min(maiorLado, Math.max(LADO, Math.max(area.width, area.height) * 2));
  const origem = (inicio: number, tamanhoDaArea: number, limite: number) => {
    if (lado > limite) return Math.floor((limite - lado) / 2);
    const centralizado = Math.floor(inicio + (tamanhoDaArea - lado) / 2);
    return Math.max(0, Math.min(limite - lado, centralizado));
  };
  return {
    x: origem(area.x, area.width, largura),
    y: origem(area.y, area.height, altura),
    lado,
  };
}

function prepararEntrada(pixels: PixelBuffer, mascara: Mascara, recorte: Recorte) {
  const imagem = new Float32Array(CELULAS * 3);
  const buracos = new Float32Array(CELULAS);
  const passo = recorte.lado / LADO;
  let conhecidos = 0;

  for (let y = 0; y < LADO; y++) {
    const topo = recorte.y + y * passo;
    const base = recorte.y + (y + 1) * passo;
    for (let x = 0; x < LADO; x++) {
      const esquerda = recorte.x + x * passo;
      const direita = recorte.x + (x + 1) * passo;
      let r = 0;
      let g = 0;
      let b = 0;
      let peso = 0;
      let selecionado = false;

      // Uma seleção de um pixel continua no recorte quando a imagem é reduzida para o modelo.
      for (let sy = Math.floor(topo); sy < base && !selecionado; sy++) {
        const linha = Math.max(0, Math.min(pixels.height - 1, sy)) * pixels.width;
        const altura = Math.min(base, sy + 1) - Math.max(topo, sy);
        for (let sx = Math.floor(esquerda); sx < direita; sx++) {
          const coluna = Math.max(0, Math.min(pixels.width - 1, sx));
          const indice = linha + coluna;
          if (mascara[indice]) {
            selecionado = true;
            break;
          }
          const area = altura * (Math.min(direita, sx + 1) - Math.max(esquerda, sx));
          const posicao = indice * 4;
          const alfa = pixels.data[posicao + 3] / 255;
          r += (255 + (pixels.data[posicao] - 255) * alfa) * area;
          g += (255 + (pixels.data[posicao + 1] - 255) * alfa) * area;
          b += (255 + (pixels.data[posicao + 2] - 255) * alfa) * area;
          peso += area;
        }
      }

      const destino = y * LADO + x;
      if (selecionado) buracos[destino] = 1;
      else {
        const divisor = 255 * peso;
        imagem[destino] = r / divisor;
        imagem[CELULAS + destino] = g / divisor;
        imagem[2 * CELULAS + destino] = b / divisor;
        conhecidos++;
      }
    }
  }

  if (!conhecidos)
    throw new Error('A seleção cobre a área analisada. Selecione um objeto menor para preencher.');
  return { imagem, buracos };
}

function aplicarPreenchimento(
  pixels: PixelBuffer,
  mascara: Mascara,
  area: Rect,
  recorte: Recorte,
  cores: Float32Array,
): PixelBuffer {
  const data = new Uint8ClampedArray(pixels.data);
  const escala = LADO / recorte.lado;
  const coordenada = (valor: number, origem: number) =>
    Math.max(0, Math.min(LADO - 1, (valor + 0.5 - origem) * escala - 0.5));

  for (let y = area.y; y < area.y + area.height; y++) {
    const linha = coordenada(y, recorte.y);
    const topo = Math.floor(linha);
    const base = Math.min(topo + 1, LADO - 1);
    const pesoY = linha - topo;
    for (let x = area.x; x < area.x + area.width; x++) {
      const indice = y * pixels.width + x;
      const posicao = indice * 4;
      if (!mascara[indice] || !data[posicao + 3]) continue;
      const coluna = coordenada(x, recorte.x);
      const esquerda = Math.floor(coluna);
      const direita = Math.min(esquerda + 1, LADO - 1);
      const pesoX = coluna - esquerda;
      for (let canal = 0; canal < 3; canal++) {
        const superior = canal * CELULAS + topo * LADO;
        const inferior = canal * CELULAS + base * LADO;
        const a = cores[superior + esquerda] * (1 - pesoX) + cores[superior + direita] * pesoX;
        const b = cores[inferior + esquerda] * (1 - pesoX) + cores[inferior + direita] * pesoX;
        const valor = a * (1 - pesoY) + b * pesoY;
        if (!Number.isFinite(valor)) throw new Error('O modelo retornou uma imagem inválida.');
        data[posicao + canal] = valor;
      }
    }
  }

  return { width: pixels.width, height: pixels.height, data };
}

/** Executa LaMa em um recorte quadrado e recoloca somente o RGB dos pixels selecionados. */
export async function apagarComModelo(
  pixels: PixelBuffer,
  mascara: Mascara,
  carregarModelo: CarregarModelo,
): Promise<PixelBuffer> {
  validarDimensoes(pixels.width, pixels.height);
  const total = pixels.width * pixels.height;
  if (pixels.data.length !== total * 4 || mascara.length !== total)
    throw new Error('A máscara precisa ter as mesmas dimensões da imagem.');

  const area = limitesDaSelecao(mascara, pixels.width, pixels.height);
  if (!area) return pixels;
  const recorte = recortarComMargem(area, pixels.width, pixels.height);
  const { imagem, buracos } = prepararEntrada(pixels, mascara, recorte);
  const { sessao, Tensor } = await carregarModelo('lama');
  const image = new Tensor('float32', imagem, [1, 3, LADO, LADO]);
  const mask = new Tensor('float32', buracos, [1, 1, LADO, LADO]);

  try {
    const { output } = await sessao.run({ image, mask }, ['output']);
    if (!(output instanceof Tensor)) throw new Error('O modelo retornou uma imagem inválida.');
    try {
      if (
        output.type !== 'float32' ||
        output.dims.length !== 4 ||
        output.dims.some((dimensao, indice) => dimensao !== image.dims[indice]) ||
        !(output.data instanceof Float32Array) ||
        output.data.length !== CELULAS * 3
      )
        throw new Error('O modelo retornou uma imagem inválida.');
      return aplicarPreenchimento(pixels, mascara, area, recorte, output.data);
    } finally {
      output.dispose();
    }
  } finally {
    image.dispose();
    mask.dispose();
  }
}
