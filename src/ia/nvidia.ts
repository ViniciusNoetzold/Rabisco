import { lerJsonOpenRouter } from '../agente/openrouter';
import { validarChaveExterna } from '../agente/provedores';
import { dimensoesImagem } from '../io/imagens';

export const MODELO_IMAGEM_NVIDIA = 'black-forest-labs/flux.1-schnell';
export type AspectoImagemNvidia = '1:1';

const ENDPOINT_IMAGEM = '/api/ia/nvidia/imagem';
const LIMITE_PROMPT = 10000;
const LIMITE_BYTES_IMAGEM = 8 * 1024 * 1024;
const LIMITE_BASE64 = Math.ceil(LIMITE_BYTES_IMAGEM / 3) * 4;
const LIMITE_BYTES_JSON = LIMITE_BASE64 + 32 * 1024;
const ERRO_RESPOSTA = 'A NVIDIA devolveu uma imagem inválida. Tente gerar novamente.';

interface PedidoImagemNvidia {
  prompt: string;
  chave: string;
  aspecto: AspectoImagemNvidia;
}

interface ResultadoImagemNvidia {
  imagem: Blob;
  modelo: string;
}

interface RespostaNvidia {
  artifacts?: Array<{ base64?: unknown; finishReason?: unknown }>;
}

function verificarCancelamento(sinal: AbortSignal): void {
  if (!sinal.aborted) return;
  if (sinal.reason instanceof DOMException && sinal.reason.name === 'TimeoutError') {
    throw new Error('A NVIDIA demorou para gerar a imagem. Tente novamente.');
  }
  throw new DOMException('A geração da imagem foi cancelada.', 'AbortError');
}

function falhaHttp(status: number): Error {
  switch (status) {
    case 401:
    case 403:
      return new Error(
        'A NVIDIA recusou a chave ou o acesso ao modelo. Confira a chave e sua conta.',
      );
    case 429:
      return new Error('A NVIDIA atingiu o limite de pedidos. Aguarde um pouco e tente novamente.');
    case 404:
    case 503:
      return new Error(
        'O FLUX.1 Schnell não está disponível no momento. Tente novamente mais tarde.',
      );
    default:
      return new Error('A NVIDIA não conseguiu gerar a imagem. Revise o pedido e tente novamente.');
  }
}

function lerImagem(dados: RespostaNvidia | null): Blob {
  const arquivos = dados?.artifacts;
  if (!Array.isArray(arquivos) || arquivos.length !== 1) throw new Error(ERRO_RESPOSTA);
  const [arquivo] = arquivos;
  if (arquivo?.finishReason === 'CONTENT_FILTERED') {
    throw new Error('A NVIDIA filtrou o resultado. Revise a descrição e tente novamente.');
  }
  const base64 = arquivo?.base64;
  if (
    arquivo?.finishReason !== 'SUCCESS' ||
    typeof base64 !== 'string' ||
    base64.length > LIMITE_BASE64 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)
  ) {
    throw new Error(ERRO_RESPOSTA);
  }
  try {
    const binario = atob(base64);
    if (binario.length > LIMITE_BYTES_IMAGEM) throw new Error(ERRO_RESPOSTA);
    const bytes = Uint8Array.from(binario, (caractere) => caractere.charCodeAt(0));
    dimensoesImagem(bytes, 'jpeg');
    return new Blob([bytes], { type: 'image/jpeg' });
  } catch {
    throw new Error(ERRO_RESPOSTA);
  }
}

export async function gerarImagemNvidia(
  pedido: PedidoImagemNvidia,
  sinal: AbortSignal,
): Promise<ResultadoImagemNvidia> {
  verificarCancelamento(sinal);
  const prompt = pedido.prompt.trim();
  if (!prompt || prompt.length > LIMITE_PROMPT) {
    throw new Error(`Descreva a imagem em até ${LIMITE_PROMPT} caracteres.`);
  }
  if (pedido.aspecto !== '1:1') throw new Error('O FLUX.1 Schnell usa a proporção quadrada 1:1.');
  const chave = validarChaveExterna('nvidia', pedido.chave);

  let resposta: Response;
  try {
    resposta = await fetch(ENDPOINT_IMAGEM, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${chave}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ prompt, width: 1024, height: 1024, steps: 4 }),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: sinal,
    });
  } catch {
    verificarCancelamento(sinal);
    throw new Error('Não foi possível conectar à NVIDIA. Verifique a conexão e tente novamente.');
  }
  verificarCancelamento(sinal);
  if (!resposta.ok) throw falhaHttp(resposta.status);

  if (Number(resposta.headers.get('Content-Length')) > LIMITE_BYTES_JSON) {
    void resposta.body?.cancel().catch(() => undefined);
    throw new Error(ERRO_RESPOSTA);
  }
  let dados: RespostaNvidia | null;
  try {
    dados = (await lerJsonOpenRouter(resposta, LIMITE_BYTES_JSON)) as RespostaNvidia | null;
  } catch {
    verificarCancelamento(sinal);
    throw new Error(ERRO_RESPOSTA);
  }
  verificarCancelamento(sinal);
  return { imagem: lerImagem(dados), modelo: MODELO_IMAGEM_NVIDIA };
}
