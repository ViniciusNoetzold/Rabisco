import { Tensor, type InferenceSession } from 'onnxruntime-web/wasm';
import type { PixelBuffer, Point } from '../layers/types';

export type ModeloSlimSam = 'slimsam-codificador' | 'slimsam-decodificador';
type CarregarModelo = (modelo: ModeloSlimSam) => Promise<Pick<InferenceSession, 'run'>>;

const LADO_ENTRADA = 1024;
const LADO_SAIDA = 256;
const MEDIA = [0.485, 0.456, 0.406] as const;
const DESVIO = [0.229, 0.224, 0.225] as const;

function eixoDeAmostragem(origem: number, destino: number, limite = destino) {
  const razao = origem / destino;
  return Array.from({ length: limite }, (_, indice) => {
    const ponto = Math.max(0, Math.min(origem - 1, (indice + 0.5) * razao - 0.5));
    const inicio = Math.floor(ponto);
    return { inicio, fim: Math.min(inicio + 1, origem - 1), peso: ponto - inicio };
  });
}

function interpolar(inicio: number, fim: number, peso: number): number {
  return inicio + (fim - inicio) * peso;
}

function canalSobreBranco(data: Uint8ClampedArray, pixel: number, canal: number): number {
  return 1 - ((255 - data[pixel + canal]) * data[pixel + 3]) / (255 * 255);
}

function prepararEntrada({ width, height, data }: PixelBuffer) {
  const escala = LADO_ENTRADA / Math.max(width, height);
  const largura = Math.max(1, Math.round(width * escala));
  const altura = Math.max(1, Math.round(height * escala));
  const xs = eixoDeAmostragem(width, largura);
  const ys = eixoDeAmostragem(height, altura);
  const tamanhoDoCanal = LADO_ENTRADA * LADO_ENTRADA;
  const valores = new Float32Array(3 * tamanhoDoCanal);

  // A imagem ocupa o canto superior esquerdo do quadro CHW. A área de padding fica em zero
  // depois da normalização, conforme o pré-processador publicado junto aos pesos do SlimSAM.
  for (let y = 0; y < altura; y++) {
    const linha = ys[y];
    for (let x = 0; x < largura; x++) {
      const coluna = xs[x];
      const superior = linha.inicio * width;
      const inferior = linha.fim * width;
      const a = (superior + coluna.inicio) * 4;
      const b = (superior + coluna.fim) * 4;
      const c = (inferior + coluna.inicio) * 4;
      const d = (inferior + coluna.fim) * 4;
      for (let canal = 0; canal < 3; canal++) {
        const topo = interpolar(
          canalSobreBranco(data, a, canal),
          canalSobreBranco(data, b, canal),
          coluna.peso,
        );
        const base = interpolar(
          canalSobreBranco(data, c, canal),
          canalSobreBranco(data, d, canal),
          coluna.peso,
        );
        const cor = interpolar(topo, base, linha.peso);
        valores[canal * tamanhoDoCanal + y * LADO_ENTRADA + x] =
          (cor - MEDIA[canal]) / DESVIO[canal];
      }
    }
  }
  return { largura, altura, valores };
}

/** Interpolação bilinear com centros de pixel, como `align_corners=false` do modelo. */
function interpolarCampo(
  campo: Float32Array,
  largura: number,
  x: ReturnType<typeof eixoDeAmostragem>[number],
  y: ReturnType<typeof eixoDeAmostragem>[number],
): number {
  const superior = y.inicio * largura;
  const inferior = y.fim * largura;
  return interpolar(
    interpolar(campo[superior + x.inicio], campo[superior + x.fim], x.peso),
    interpolar(campo[inferior + x.inicio], campo[inferior + x.fim], x.peso),
    y.peso,
  );
}

function obterMascara(
  pixels: PixelBuffer,
  largura: number,
  altura: number,
  classificacoes: Tensor | undefined,
  candidatas: Tensor | undefined,
): Uint8Array<ArrayBuffer> {
  const { width, height, data } = pixels;
  const notas = classificacoes?.data;
  const campos = candidatas?.data;
  const pixelsPorCandidata = LADO_SAIDA * LADO_SAIDA;
  if (
    !(notas instanceof Float32Array) ||
    !(campos instanceof Float32Array) ||
    notas.length !== 3 ||
    campos.length !== notas.length * pixelsPorCandidata
  ) {
    throw new Error('O SlimSAM devolveu máscaras com dimensões inesperadas.');
  }
  let melhor = 0;
  for (let i = 1; i < notas.length; i++) if (notas[i] > notas[melhor]) melhor = i;
  const campo = campos.subarray(melhor * pixelsPorCandidata, (melhor + 1) * pixelsPorCandidata);

  // A saída cobre o quadro quadrado inteiro. Amplia para 1024, retira o padding e só então
  // interpola o recorte no tamanho do papel. O limiar zero é aplicado aos logits finais.
  const xs = eixoDeAmostragem(LADO_SAIDA, LADO_ENTRADA, largura);
  const ys = eixoDeAmostragem(LADO_SAIDA, LADO_ENTRADA, altura);
  const recorte = new Float32Array(largura * altura);
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      recorte[y * largura + x] = interpolarCampo(campo, LADO_SAIDA, xs[x], ys[y]);
    }
  }
  const xsOriginais = eixoDeAmostragem(largura, width);
  const ysOriginais = eixoDeAmostragem(altura, height);
  const resultado = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (data[i * 4 + 3] && interpolarCampo(recorte, largura, xsOriginais[x], ysOriginais[y]) > 0)
        resultado[i] = 255;
    }
  }
  return resultado;
}

/** Seleção por clique positivo, feita com os dois estágios quantizados do SlimSAM no worker. */
export async function selecionarComModelo(
  pixels: PixelBuffer,
  ponto: Point,
  carregarModelo: CarregarModelo,
): Promise<Uint8Array<ArrayBuffer>> {
  const { width, height, data } = pixels;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    data.length !== width * height * 4
  ) {
    throw new Error('A imagem da seleção não tem as dimensões esperadas.');
  }
  if (
    !Number.isFinite(ponto.x) ||
    !Number.isFinite(ponto.y) ||
    ponto.x < 0 ||
    ponto.y < 0 ||
    ponto.x >= width ||
    ponto.y >= height ||
    !data[(Math.floor(ponto.y) * width + Math.floor(ponto.x)) * 4 + 3]
  ) {
    return new Uint8Array(width * height);
  }

  const codificador = await carregarModelo('slimsam-codificador');
  const { largura, altura, valores } = prepararEntrada(pixels);
  const entrada = new Tensor('float32', valores, [1, 3, LADO_ENTRADA, LADO_ENTRADA]);
  const tensores: Tensor[] = [entrada];
  try {
    const estado = await codificador.run({ pixel_values: entrada });
    tensores.push(...Object.values(estado));
    const { image_embeddings, image_positional_embeddings } = estado;
    if (!image_embeddings || !image_positional_embeddings) {
      throw new Error('O SlimSAM não devolveu a imagem codificada.');
    }

    const decodificador = await carregarModelo('slimsam-decodificador');
    const coordenadas = new Tensor(
      'float32',
      Float32Array.of((ponto.x * largura) / width, (ponto.y * altura) / height),
      [1, 1, 1, 2],
    );
    const rotulos = new Tensor('int64', BigInt64Array.of(1n), [1, 1, 1]);
    tensores.push(coordenadas, rotulos);
    const saida = await decodificador.run({
      image_embeddings,
      image_positional_embeddings,
      input_points: coordenadas,
      input_labels: rotulos,
    });
    tensores.push(...Object.values(saida));
    return obterMascara(pixels, largura, altura, saida.iou_scores, saida.pred_masks);
  } finally {
    for (const tensor of tensores) tensor.dispose();
  }
}
