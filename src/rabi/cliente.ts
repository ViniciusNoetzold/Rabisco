import {
  enviarChatOpenRouter,
  esquemaPlanoDesenho,
  lerJsonOpenRouter,
  preferenciasModeloOpenRouter,
  validarChaveOpenRouter,
  type ModeloDesenho,
  type RespostaChatOpenRouter,
} from '../agente/openrouter';
import { validarPapelPlanoDesenho, validarPlanoDesenho } from '../agente/plano';
import { validarDimensoes } from '../document/dimensoes';
import { dimensoesImagem } from '../io/imagens';

export const LIMITE_PERGUNTA_RABI = 2000;
export const LIMITE_TROCAS_RABI = 6;
export const LIMITE_HISTORICO_RABI = 8000;
export const LIMITE_LADO_IMAGEM_RABI = 512;
export const LIMITE_BYTES_IMAGEM_RABI = 500 * 1024;
const LIMITE_RESPOSTA_RABI = 1200;
const LIMITE_DICAS_RABI = 4;
const LIMITE_TEXTO_DICA = 240;
const LIMITE_PASSOS_GUIA = 6;
const LIMITE_BYTES_RESPOSTA = 128 * 1024;
const LIMITE_TOKENS = 4096;
const ERRO_RESPOSTA = 'O Rabi devolveu uma resposta inválida. Tente novamente.';

export interface ConselhoRabi {
  resposta: string;
  dicas: string[];
  guia: unknown | null;
}

interface TrocaRabi {
  pergunta: string;
  resposta: string;
}

interface PedidoRabi {
  pergunta: string;
  chave: string;
  modelo: ModeloDesenho;
  largura: number;
  altura: number;
  historico?: readonly TrocaRabi[];
  imagem?: string;
}

const formatoConselho = {
  type: 'json_schema',
  json_schema: {
    name: 'conselho_rabi',
    strict: true,
    schema: {
      type: 'object',
      additionalProperties: false,
      required: ['resposta', 'dicas', 'guia'],
      properties: {
        resposta: { type: 'string', description: 'Resposta em português com até 1200 caracteres.' },
        dicas: {
          type: 'array',
          items: { type: 'string' },
          description: 'De zero a quatro dicas em texto simples, até 240 caracteres por dica.',
        },
        guia: {
          description: 'Um guia visual com até seis passos, se for útil. Caso contrário, null.',
          anyOf: [{ type: 'null' }, esquemaPlanoDesenho(LIMITE_PASSOS_GUIA)],
        },
      },
    },
  },
};

const INSTRUCOES = [
  'Você é Rabi, tutor de desenho do editor Rabisco. Responda em português brasileiro.',
  'Dê orientações específicas e fáceis de testar. Use texto simples, sem HTML ou links.',
  'Considere o histórico como contexto da conversa e responda à pergunta atual.',
  'Comente o que vê apenas quando tiver recebido uma imagem nesta pergunta.',
  'Proponha um guia extra só se ele ajudar. O usuário revisa o guia antes de colocá-lo no papel.',
  'No guia use de 1 a 6 formas ou traços simples e coordenadas x e y inteiras de 0 a 1000.',
  'As coordenadas vão da esquerda para a direita e de cima para baixo no papel inteiro.',
  'Use rótulos de até 60 caracteres, cores #RRGGBB, espessuras de 1 a 32 px e 1 a 64 pontos por traço.',
].join(' ');

function validarHistorico(historico: PedidoRabi['historico']): TrocaRabi[] {
  if (historico === undefined) return [];
  const erro = 'O histórico enviado ao Rabi ultrapassa os limites ou está inválido.';
  if (!Array.isArray(historico) || historico.length > LIMITE_TROCAS_RABI) throw new Error(erro);
  const trocas: TrocaRabi[] = [];
  let total = 0;
  for (const troca of historico) {
    const pergunta = typeof troca?.pergunta === 'string' ? troca.pergunta.trim() : '';
    const resposta = typeof troca?.resposta === 'string' ? troca.resposta.trim() : '';
    total += pergunta.length + resposta.length;
    if (
      !pergunta ||
      pergunta.length > LIMITE_PERGUNTA_RABI ||
      !resposta ||
      resposta.length > LIMITE_RESPOSTA_RABI ||
      total > LIMITE_HISTORICO_RABI
    ) {
      throw new Error(erro);
    }
    trocas.push({ pergunta, resposta });
  }
  return trocas;
}

function validarImagem(imagem: string): void {
  const prefixo = /^data:image\/(png|webp);base64,/.exec(imagem);
  const erroFormato = 'A prévia enviada ao Rabi precisa ser uma imagem PNG ou WebP válida.';
  if (!prefixo) throw new Error(erroFormato);
  const base64 = imagem.slice(prefixo[0].length);
  const erroPeso = 'A prévia enviada ao Rabi pode ter até 500 KiB.';
  if (base64.length > Math.ceil(LIMITE_BYTES_IMAGEM_RABI / 3) * 4) throw new Error(erroPeso);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new Error(erroFormato);

  let dados: string;
  try {
    dados = atob(base64);
  } catch {
    throw new Error(erroFormato);
  }
  if (dados.length > LIMITE_BYTES_IMAGEM_RABI) throw new Error(erroPeso);
  const bytes = Uint8Array.from(dados, (caractere) => caractere.charCodeAt(0));
  let dimensoes: ReturnType<typeof dimensoesImagem>;
  try {
    dimensoes = dimensoesImagem(bytes, prefixo[1] === 'png' ? 'png' : 'webp');
  } catch {
    throw new Error(erroFormato);
  }
  if (dimensoes.width > LIMITE_LADO_IMAGEM_RABI || dimensoes.height > LIMITE_LADO_IMAGEM_RABI) {
    throw new Error('A prévia enviada ao Rabi pode ter até 512 pixels por lado.');
  }
}

function verificarCancelamento(sinal: AbortSignal): void {
  if (!sinal.aborted) return;
  if (sinal.reason instanceof DOMException && sinal.reason.name === 'TimeoutError') {
    throw new Error('O Rabi demorou para responder. Tente novamente.');
  }
  throw new DOMException('O pedido ao Rabi foi cancelado.', 'AbortError');
}

function erroHttp(status: number): Error {
  switch (status) {
    case 401:
    case 403:
      return new Error(
        'O OpenRouter recusou a chave ou o acesso ao modelo. Verifique sua conexão.',
      );
    case 402:
      return new Error('Verifique seu saldo e o limite da chave no OpenRouter.');
    case 404:
    case 503:
      return new Error(
        'O modelo escolhido não está disponível para o Rabi no momento. Tente novamente.',
      );
    case 429:
      return new Error(
        'O OpenRouter atingiu o limite de pedidos. Aguarde um pouco e tente novamente.',
      );
    default:
      return new Error('O OpenRouter não conseguiu responder ao Rabi. Tente novamente.');
  }
}

function lerTexto(entrada: unknown, limite: number): string {
  const texto = typeof entrada === 'string' ? entrada.trim() : '';
  if (!texto || texto.length > limite || /<(?:\/?[a-z][^>]*|![^>]*)>/i.test(texto)) {
    throw new Error(ERRO_RESPOSTA);
  }
  return texto;
}

function lerConselho(conteudo: string, largura: number, altura: number): ConselhoRabi {
  let dados: Record<string, unknown> | null;
  try {
    dados = JSON.parse(conteudo);
  } catch {
    throw new Error(ERRO_RESPOSTA);
  }
  if (
    !dados ||
    typeof dados !== 'object' ||
    Object.keys(dados).length !== 3 ||
    !Object.hasOwn(dados, 'resposta') ||
    !Object.hasOwn(dados, 'dicas') ||
    !Object.hasOwn(dados, 'guia') ||
    !Array.isArray(dados.dicas) ||
    dados.dicas.length > LIMITE_DICAS_RABI
  ) {
    throw new Error(ERRO_RESPOSTA);
  }

  const resposta = lerTexto(dados.resposta, LIMITE_RESPOSTA_RABI);
  const dicas = dados.dicas.map((dica) => lerTexto(dica, LIMITE_TEXTO_DICA));
  const { guia } = dados;
  if (guia !== null) {
    try {
      const passos = validarPlanoDesenho(guia, { width: largura, height: altura }, 2);
      if (passos.length > LIMITE_PASSOS_GUIA) throw new Error(ERRO_RESPOSTA);
    } catch {
      throw new Error(
        'O guia visual do Rabi está inválido. Tente novamente ou peça apenas dicas em texto.',
      );
    }
  }
  return { resposta, dicas, guia };
}

export async function pedirDicasRabi(
  pedido: PedidoRabi,
  sinal: AbortSignal,
): Promise<ConselhoRabi> {
  verificarCancelamento(sinal);
  const pergunta = pedido.pergunta.trim();
  if (!pergunta || pergunta.length > LIMITE_PERGUNTA_RABI) {
    throw new Error(`Escreva uma pergunta de até ${LIMITE_PERGUNTA_RABI} caracteres.`);
  }
  const { modelo, largura, altura, imagem } = pedido;
  validarDimensoes(largura, altura);
  let instrucoes = INSTRUCOES;
  try {
    validarPapelPlanoDesenho({ width: largura, height: altura }, 2);
  } catch {
    instrucoes += ' Para este tamanho de papel, responda só com texto e devolva guia como null.';
  }
  const chave = validarChaveOpenRouter(pedido.chave);
  const provider = preferenciasModeloOpenRouter(modelo);
  const historico = validarHistorico(pedido.historico);
  if (imagem !== undefined) validarImagem(imagem);

  const texto = JSON.stringify({
    pergunta,
    largura,
    altura,
    ...(historico.length ? { historico } : {}),
  });
  const content = imagem
    ? [
        { type: 'text', text: texto },
        { type: 'image_url', image_url: { url: imagem } },
      ]
    : texto;
  const body = JSON.stringify({
    model: modelo,
    messages: [
      { role: 'system', content: instrucoes },
      { role: 'user', content },
    ],
    response_format: formatoConselho,
    provider,
    stream: false,
    max_tokens: LIMITE_TOKENS,
  });

  let resposta: Response;
  try {
    resposta = await enviarChatOpenRouter(chave, body, sinal);
  } catch {
    verificarCancelamento(sinal);
    throw new Error(
      'Não foi possível conectar ao OpenRouter. Verifique sua conexão e tente novamente.',
    );
  }
  verificarCancelamento(sinal);
  if (!resposta.ok) throw erroHttp(resposta.status);

  let dados: RespostaChatOpenRouter | null;
  try {
    dados = (await lerJsonOpenRouter(
      resposta,
      LIMITE_BYTES_RESPOSTA,
    )) as RespostaChatOpenRouter | null;
  } catch {
    verificarCancelamento(sinal);
    throw new Error(ERRO_RESPOSTA);
  }
  verificarCancelamento(sinal);
  const escolha = Array.isArray(dados?.choices) ? dados.choices[0] : undefined;
  if (escolha?.finish_reason === 'length') {
    throw new Error('A resposta do Rabi ficou incompleta. Tente uma pergunta mais simples.');
  }
  const conteudo = escolha?.message?.content;
  if (
    dados?.error ||
    escolha?.finish_reason !== 'stop' ||
    escolha.message?.refusal ||
    typeof conteudo !== 'string'
  ) {
    throw new Error(
      'O modelo não devolveu uma resposta ao Rabi. Revise a pergunta e tente novamente.',
    );
  }
  return lerConselho(conteudo, largura, altura);
}
