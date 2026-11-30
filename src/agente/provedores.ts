export type ProvedorDesenho = 'openrouter' | 'nvidia' | 'groq';
type ProvedorExterno = Exclude<ProvedorDesenho, 'openrouter'>;

export const MODELOS_EXTERNOS_DESENHO = {
  nvidia: { 'nvidia/nemotron-3.5-bolt-e4b': 'Nemotron 3.5 Bolt E4B' },
  groq: { 'openai/gpt-oss-20b': 'GPT-OSS 20B' },
} as const;

const ENDPOINTS_CHAT = {
  nvidia: '/api/ia/nvidia/chat',
  groq: 'https://api.groq.com/openai/v1/chat/completions',
} as const;

export function validarChaveExterna(provedor: ProvedorExterno, entrada: string): string {
  const chave = entrada.trim();
  const padrao = provedor === 'nvidia' ? /^nvapi-[A-Za-z0-9_-]+$/ : /^gsk_[A-Za-z0-9_-]+$/;
  if (chave.length > 512 || !padrao.test(chave)) {
    const nome = provedor === 'nvidia' ? 'NVIDIA' : 'Groq';
    throw new Error(`Informe uma chave de API válida de ${nome}.`);
  }
  return chave;
}

export async function enviarChatExterno(
  provedor: ProvedorExterno,
  entrada: string,
  body: object,
  signal: AbortSignal,
): Promise<Response> {
  const modelo = 'model' in body ? body.model : undefined;
  if (
    !Object.hasOwn(MODELOS_EXTERNOS_DESENHO, provedor) ||
    typeof modelo !== 'string' ||
    !Object.hasOwn(MODELOS_EXTERNOS_DESENHO[provedor], modelo)
  ) {
    throw new Error('Escolha um modelo de desenho do provedor selecionado.');
  }
  const chave = validarChaveExterna(provedor, entrada);
  return fetch(ENDPOINTS_CHAT[provedor], {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${chave}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    signal,
  });
}
