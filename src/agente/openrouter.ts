import { validarPapelPlanoDesenho, validarPlanoDesenho } from './plano';

export const MODELO_DESENHO = 'openrouter/free';
export const MODELO_GEMINI = 'google/gemini-3.1-flash-lite';
export const MODELOS_DESENHO = {
  [MODELO_DESENHO]: 'Gratuito (OpenRouter)',
  [MODELO_GEMINI]: 'Gemini 3.1 Flash-Lite (créditos)',
} as const;
export type ModeloDesenho = keyof typeof MODELOS_DESENHO;
export const LIMITE_DESCRICAO_DESENHO = 2000;
const LIMITE_BYTES_PEDIDO = 128 * 1024;
const LIMITE_BYTES_RESPOSTA = 128 * 1024;
const LIMITE_TOKENS_RESPOSTA = 8192;
const ENDPOINT_CHAT_OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions';

function objetoEstrito(properties: Record<string, object>) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  };
}

// O Gemini limita a complexidade do esquema. O Rabisco aplica os limites numéricos e de texto.
const coordenada = { type: 'integer', description: 'Coordenada normalizada, de 0 a 1000.' };
const ponto = objetoEstrito({ x: coordenada, y: coordenada });
const camposComuns = {
  rotulo: { type: 'string', description: 'Rótulo de 1 a 60 caracteres, sem links.' },
  cor: { type: 'string', description: 'Cor no formato hexadecimal #RRGGBB.' },
  espessura: { type: 'integer', description: 'Espessura de 1 a 32 pixels.' },
};
const esquemaPassos = {
  type: 'array',
  items: {
    anyOf: [
      objetoEstrito({
        ...camposComuns,
        tipo: { type: 'string', enum: ['forma'] },
        forma: { type: 'string', enum: ['linha', 'retangulo', 'elipse'] },
        inicio: ponto,
        fim: ponto,
        preenchida: { type: 'boolean' },
      }),
      objetoEstrito({
        ...camposComuns,
        tipo: { type: 'string', enum: ['traco'] },
        pontos: { type: 'array', items: ponto, description: 'De 1 a 64 pontos ordenados.' },
      }),
    ],
  },
};

export function esquemaPlanoDesenho(limitePassos = 24) {
  return objetoEstrito({
    versao: { type: 'integer', minimum: 1, maximum: 1 },
    passos: {
      ...esquemaPassos,
      description: `Sequência com 1 a ${limitePassos} passos de desenho.`,
    },
  });
}

const formatoPlano = {
  type: 'json_schema',
  json_schema: {
    name: 'plano_rabisco',
    strict: true,
    schema: esquemaPlanoDesenho(),
  },
};

const INSTRUCOES = [
  'Planeje um desenho no Rabisco com os comandos do esquema.',
  'Use 1 a 24 passos, agrupando formas simples e traços para construir a cena.',
  'Use de 1 a 64 pontos por traço. Prefira apenas os pontos necessários ao contorno.',
  'As coordenadas x e y são inteiras, de 0 a 1000, da esquerda para a direita e de cima para baixo.',
  'Use pelo menos dois pontos distintos para uma linha. Retângulos e elipses precisam de largura e altura positivas.',
  'Use rótulos curtos em português, cores #RRGGBB e espessuras inteiras de 1 a 32 px.',
  'Quando houver planosAnteriores, eles representam o desenho em ordem de aplicação. Proponha apenas os novos passos que o complementam.',
].join(' ');

interface PedidoDesenho {
  descricao: string;
  largura: number;
  altura: number;
  chave: string;
  modelo?: ModeloDesenho;
  anterior?: readonly unknown[];
}

export interface RespostaChatOpenRouter {
  error?: unknown;
  choices?: Array<{
    finish_reason?: unknown;
    message?: { content?: unknown; refusal?: unknown };
  }>;
}

export function preferenciasModeloOpenRouter(modelo: ModeloDesenho) {
  if (typeof modelo !== 'string' || !Object.hasOwn(MODELOS_DESENHO, modelo)) {
    throw new Error('Escolha uma das opções de modelo do Rabisco.');
  }
  return {
    require_parameters: true,
    data_collection: 'deny',
    ...(modelo === MODELO_GEMINI ? { only: ['google-ai-studio', 'google-vertex'] } : {}),
  };
}

export function validarChaveOpenRouter(entrada: string): string {
  const chave = entrada.trim();
  if (!/^[!-~]{1,512}$/.test(chave)) {
    throw new Error('Informe uma chave de API válida do OpenRouter.');
  }
  return chave;
}

export function enviarChatOpenRouter(
  chave: string,
  body: string,
  signal: AbortSignal,
): Promise<Response> {
  return fetch(ENDPOINT_CHAT_OPENROUTER, {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body,
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal,
  });
}

/** Limita bytes do corpo durante a leitura, inclusive quando não há Content-Length. */
export async function lerJsonOpenRouter(resposta: Response, limite: number): Promise<unknown> {
  if (!resposta.body) throw new Error('O OpenRouter devolveu uma resposta vazia.');
  const leitor = resposta.body.getReader();
  const decodificador = new TextDecoder('utf-8', { fatal: true });
  let bytes = 0;
  let texto = '';
  try {
    while (true) {
      const { done, value } = await leitor.read();
      if (done) return JSON.parse(texto + decodificador.decode());
      bytes += value.byteLength;
      if (bytes > limite) {
        throw new Error('A resposta do OpenRouter excedeu o limite de tamanho.');
      }
      texto += decodificador.decode(value, { stream: true });
    }
  } finally {
    void leitor.cancel().catch(() => undefined);
    leitor.releaseLock();
  }
}

function verificarCancelamento(sinal: AbortSignal): void {
  if (!sinal.aborted) return;
  if (sinal.reason instanceof DOMException && sinal.reason.name === 'TimeoutError') {
    throw new Error('O OpenRouter demorou para responder. Tente novamente.');
  }
  throw new DOMException('A geração do desenho foi cancelada.', 'AbortError');
}

function falhaHttp(status: number): Error {
  switch (status) {
    case 401:
    case 403:
      return new Error('O OpenRouter recusou a chave. Verifique a conexão ou use outra chave.');
    case 402:
      return new Error('Confira o saldo e o limite da chave no OpenRouter.');
    case 404:
    case 503:
      return new Error(
        'A opção de modelo escolhida está indisponível no OpenRouter. Tente novamente mais tarde.',
      );
    case 429:
      return new Error('O OpenRouter recebeu muitos pedidos. Aguarde um pouco e tente novamente.');
    default:
      return new Error('O OpenRouter não conseguiu gerar o desenho. Tente novamente.');
  }
}

export async function gerarPlanoDesenho(
  pedido: PedidoDesenho,
  sinal: AbortSignal,
): Promise<unknown> {
  verificarCancelamento(sinal);
  const descricao = pedido.descricao.trim();
  if (!descricao || descricao.length > LIMITE_DESCRICAO_DESENHO) {
    throw new Error(`Descreva o desenho em até ${LIMITE_DESCRICAO_DESENHO} caracteres.`);
  }
  const { largura, altura, anterior, modelo = MODELO_DESENHO } = pedido;
  const provider = preferenciasModeloOpenRouter(modelo);
  const papel = { width: largura, height: altura };
  validarPapelPlanoDesenho(papel);
  const chave = validarChaveOpenRouter(pedido.chave);
  if (anterior !== undefined) {
    if (!Array.isArray(anterior) || anterior.length === 0) {
      throw new Error('O contexto do desenho está inválido. Gere uma nova sequência.');
    }
    for (const plano of anterior) validarPlanoDesenho(plano, papel);
  }
  const conteudoPedido = JSON.stringify({ descricao, largura, altura, planosAnteriores: anterior });
  const body = JSON.stringify({
    model: modelo,
    messages: [
      { role: 'system', content: INSTRUCOES },
      { role: 'user', content: conteudoPedido },
    ],
    response_format: formatoPlano,
    provider,
    stream: false,
    max_tokens: LIMITE_TOKENS_RESPOSTA,
  });
  if (new TextEncoder().encode(body).byteLength > LIMITE_BYTES_PEDIDO) {
    throw new Error('A descrição e os planos anteriores excedem o limite do pedido de desenho.');
  }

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
  if (!resposta.ok) throw falhaHttp(resposta.status);

  let dados: RespostaChatOpenRouter | null;
  try {
    dados = (await lerJsonOpenRouter(
      resposta,
      LIMITE_BYTES_RESPOSTA,
    )) as RespostaChatOpenRouter | null;
  } catch {
    verificarCancelamento(sinal);
    throw new Error('O OpenRouter devolveu uma resposta inválida ou grande demais.');
  }
  verificarCancelamento(sinal);
  const escolha = Array.isArray(dados?.choices) ? dados.choices[0] : undefined;
  if (escolha?.finish_reason === 'length') {
    throw new Error('O desenho ficou incompleto. Peça uma sequência mais simples.');
  }
  const conteudo = escolha?.message?.content;
  if (
    dados?.error ||
    escolha?.finish_reason !== 'stop' ||
    escolha.message?.refusal ||
    typeof conteudo !== 'string'
  ) {
    throw new Error(
      'O modelo não devolveu um plano de desenho. Revise a descrição e tente novamente.',
    );
  }

  let plano: unknown;
  try {
    plano = JSON.parse(conteudo);
  } catch {
    throw new Error('O modelo devolveu um plano de desenho inválido. Tente novamente.');
  }
  validarPlanoDesenho(plano, papel);
  return plano;
}
