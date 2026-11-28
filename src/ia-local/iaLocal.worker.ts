/// <reference lib="webworker" />
import { InferenceSession, Tensor, env } from 'onnxruntime-web/wasm';
import glue from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';
import binario from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import { caminhoDaSelecao, type SelecaoGeometrica } from '../document/selecao';
import { ampliarComModelo } from './ampliar';
import {
  aplicarMascaraFundo,
  LADO_U2NETP,
  normalizarMascaraFundo,
  prepararEntradaFundo,
} from './fundo';
import { apagarComModelo } from './objeto';
import { selecionarComModelo } from './selecao';
import type { PedidoIALocal, RespostaIALocal, ResultadoIALocal } from './worker';

env.wasm.numThreads = 1;
env.wasm.wasmPaths = {
  wasm: new URL(binario, self.location.href).href,
  mjs: new URL(glue, self.location.href).href,
};

const worker = self as DedicatedWorkerGlobalScope;
type Modelo = 'u2netp' | 'slimsam-codificador' | 'slimsam-decodificador' | 'lama' | 'ampliar-espcn';

function enviar(resposta: RespostaIALocal, transferir: Transferable[] = []) {
  worker.postMessage(resposta, transferir);
}

function informar(mensagem: string) {
  enviar({ tipo: 'andamento', mensagem });
}

async function carregarModelo(modelo: Modelo) {
  informar('Carregando o modelo local…');
  const sessao = await InferenceSession.create(`/modelos/${modelo}.onnx`, {
    executionProviders: ['wasm'],
    logSeverityLevel: 3,
    ...(modelo === 'lama' ? { extra: { session: { disable_quant_qdq: '1' } } } : {}),
  });
  informar('Processando neste aparelho…');
  return sessao;
}

function lerSelecao(
  grafico: OffscreenCanvasRenderingContext2D,
  { area, mascara }: SelecaoGeometrica,
) {
  const { width, height } = grafico.canvas;
  const selecao = new Uint8Array(width * height);
  if (!mascara) {
    const esquerda = Math.max(0, area.x);
    const direita = Math.min(width, area.x + area.width);
    const topo = Math.max(0, area.y);
    const base = Math.min(height, area.y + area.height);
    if (esquerda < direita)
      for (let y = topo; y < base; y++) selecao.fill(1, y * width + esquerda, y * width + direita);
    return selecao;
  }
  grafico.clearRect(0, 0, width, height);
  grafico.fill(caminhoDaSelecao(area, mascara), 'evenodd');
  const { data } = grafico.getImageData(0, 0, width, height);
  for (let i = 0; i < selecao.length; i++) selecao[i] = data[i * 4 + 3] >= 128 ? 1 : 0;
  return selecao;
}

async function calcular(pedido: PedidoIALocal): Promise<ResultadoIALocal> {
  const { imagem, operacao, ponto, selecao } = pedido;
  const { width, height } = imagem;
  const tela = new OffscreenCanvas(width, height);
  const grafico = tela.getContext('2d', { willReadFrequently: true });
  if (!grafico) {
    imagem.close();
    throw new Error('O navegador não conseguiu ler o papel no worker.');
  }
  try {
    grafico.drawImage(imagem, 0, 0);
  } finally {
    imagem.close();
  }
  const pixels = { width, height, data: grafico.getImageData(0, 0, width, height).data };
  const mascara = operacao === 'objeto' && selecao ? lerSelecao(grafico, selecao) : null;
  tela.width = tela.height = 1;

  if (operacao === 'objeto') {
    if (!mascara) throw new Error('Selecione a região que deseja apagar.');
    const depois = await apagarComModelo(pixels, mascara, async (nome) => ({
      sessao: await carregarModelo(nome),
      Tensor,
    }));
    return { tipo: 'imagem', pixels: depois };
  }
  if (operacao === 'selecao') {
    if (!ponto) throw new Error('Clique no objeto que deseja selecionar.');
    const selecionada = await selecionarComModelo(pixels, ponto, carregarModelo);
    for (let i = 0; i < selecionada.length; i++) selecionada[i] = selecionada[i] ? 1 : 0;
    return { tipo: 'mascara', mascara: selecionada };
  }
  if (operacao === 'ampliar') {
    const depois = await ampliarComModelo(pixels, carregarModelo, (percentual) =>
      informar(`Ampliando neste aparelho… ${Math.floor(percentual)}%`),
    );
    return { tipo: 'imagem', pixels: depois };
  }

  const sessao = await carregarModelo('u2netp');
  const entrada = new Tensor('float32', prepararEntradaFundo(pixels), [
    1,
    3,
    LADO_U2NETP,
    LADO_U2NETP,
  ]);
  const nome = sessao.outputNames[0];
  try {
    const saidas = await sessao.run({ [sessao.inputNames[0]]: entrada }, [nome]);
    const saida = saidas[nome];
    try {
      if (!(saida?.data instanceof Float32Array))
        throw new Error('O modelo retornou uma máscara inválida.');
      const depois = aplicarMascaraFundo(pixels, normalizarMascaraFundo(saida.data));
      return { tipo: 'imagem', pixels: depois };
    } finally {
      saida?.dispose();
    }
  } finally {
    entrada.dispose();
    await sessao.release();
  }
}

worker.onmessage = async ({ data }: MessageEvent<PedidoIALocal>) => {
  try {
    const resultado = await calcular(data);
    enviar(resultado, [
      (resultado.tipo === 'imagem'
        ? resultado.pixels.data.buffer
        : resultado.mascara.buffer) as ArrayBuffer,
    ]);
  } catch (erro) {
    enviar({
      tipo: 'erro',
      mensagem: erro instanceof Error ? erro.message : 'A IA local encontrou um erro.',
    });
  }
};
