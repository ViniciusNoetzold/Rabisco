import { lerJsonOpenRouter } from './openrouter';

const STORAGE_AUTENTICACAO = 'rabisco:openrouter:oauth';
const PARAMETRO_CALLBACK = 'rabisco_auth';
const VALIDADE_TENTATIVA = 10 * 60 * 1000;
const ENDPOINT_CHAVE = 'https://openrouter.ai/api/v1/auth/keys';
const ERRO_INICIAR = 'Não foi possível abrir a autorização do OpenRouter. Tente novamente.';
const ERRO_SESSAO =
  'A tentativa de conexão com o OpenRouter venceu ou é inválida. Conecte novamente.';
const ERRO_CHAVE = 'Não foi possível concluir a conexão com o OpenRouter. Conecte novamente.';

interface TentativaAutenticacao {
  verificador: string;
  state: string;
  iniciadaEm: number;
}

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

export async function iniciarAutenticacaoOpenRouter(painel?: 'rabi'): Promise<void> {
  const { href, origin, pathname } = window.location;
  const origem = new URL(href);
  if (origem.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(origem.hostname)) {
    throw new Error('Abra o Rabisco por HTTPS ou no localhost para conectar o OpenRouter.');
  }

  try {
    const verificador = base64url(crypto.getRandomValues(new Uint8Array(32)));
    const state = base64url(crypto.getRandomValues(new Uint8Array(32)));
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador));
    const tentativa: TentativaAutenticacao = { verificador, state, iniciadaEm: Date.now() };
    window.sessionStorage.setItem(STORAGE_AUTENTICACAO, JSON.stringify(tentativa));

    const callback = new URL(origin);
    callback.pathname = pathname;
    callback.searchParams.set(PARAMETRO_CALLBACK, 'openrouter');
    if (painel) callback.searchParams.set('rabisco_painel', painel);
    const url = new URL('https://openrouter.ai/auth');
    url.search = new URLSearchParams({
      callback_url: callback.href,
      code_challenge: base64url(new Uint8Array(hash)),
      code_challenge_method: 'S256',
      state,
      key_label: 'Rabisco',
      limit: '1',
      expiration: '1-day',
    }).toString();
    window.location.assign(url.href);
  } catch {
    throw new Error(ERRO_INICIAR);
  }
}

export async function receberAutenticacaoOpenRouter(): Promise<string | null> {
  const url = new URL(window.location.href);
  if (url.searchParams.get(PARAMETRO_CALLBACK) !== 'openrouter') return null;

  const codigos = url.searchParams.getAll('code');
  const estados = url.searchParams.getAll('state');
  const negado = url.searchParams.has('error');
  for (const campo of [
    PARAMETRO_CALLBACK,
    'rabisco_painel',
    'code',
    'state',
    'error',
    'error_description',
    'error_uri',
  ]) {
    url.searchParams.delete(campo);
  }

  let tentativa: TentativaAutenticacao | null;
  try {
    window.history.replaceState(window.history.state, '', url.href);
    const salvo = window.sessionStorage.getItem(STORAGE_AUTENTICACAO);
    window.sessionStorage.removeItem(STORAGE_AUTENTICACAO);
    tentativa = salvo ? (JSON.parse(salvo) as TentativaAutenticacao) : null;
  } catch {
    throw new Error(ERRO_SESSAO);
  }
  const idade = typeof tentativa?.iniciadaEm === 'number' ? Date.now() - tentativa.iniciadaEm : NaN;
  if (!tentativa || !Number.isFinite(idade) || idade < 0 || idade >= VALIDADE_TENTATIVA) {
    throw new Error(ERRO_SESSAO);
  }
  if (negado || codigos.length === 0) {
    throw new Error('A conexão com o OpenRouter foi cancelada.');
  }
  const [code] = codigos;
  if (
    codigos.length !== 1 ||
    code.length < 1 ||
    code.length > 2048 ||
    estados.length !== 1 ||
    estados[0] !== tentativa.state ||
    !/^[A-Za-z0-9_-]{43}$/.test(tentativa.state) ||
    typeof tentativa.verificador !== 'string' ||
    !/^[A-Za-z0-9_-]{43}$/.test(tentativa.verificador)
  ) {
    throw new Error(ERRO_SESSAO);
  }

  try {
    const resposta = await fetch(ENDPOINT_CHAVE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        code_verifier: tentativa.verificador,
        code_challenge_method: 'S256',
      }),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(15000),
    });
    if (!resposta.ok) throw new Error(ERRO_CHAVE);
    const dados = (await lerJsonOpenRouter(resposta, 4 * 1024)) as { key?: unknown } | null;
    if (typeof dados?.key === 'string' && /^[!-~]{1,512}$/.test(dados.key)) return dados.key;
  } catch {
    throw new Error(ERRO_CHAVE);
  }
  throw new Error(ERRO_CHAVE);
}
