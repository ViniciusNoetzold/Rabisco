import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { gerarPwa } from '../../scripts/pwa.mjs';

const ORIGEM = 'https://rabisco.test';
const PREFIXO_TESTE = 'rabisco-pwa-teste-';
const ARQUIVOS_EDITOR = [
  'index.html',
  'manifest.webmanifest',
  'favicon.svg',
  'assets/editor-ABC.js',
  'assets/lazy/filtros-CDE.js',
  'assets/lazy/filtros-HIJ.css',
  'fonts/Fonte Teste.woff2',
  'icons/rabisco-192.png',
  'icons/rabisco-512.png',
];
const ARQUIVOS_FORA_DO_PRECACHE = [
  'assets/runtime-GHI.wasm',
  'assets/editor-ABC.js.map',
  'assets/payload.bin',
  'modelos/lama.onnx',
  'modelos/lama-parte.bin',
  'api/ia/nvidia/chat.js',
];

let raizTemporaria: string;
let diretorio: string | undefined;

beforeEach(async () => {
  raizTemporaria = await realpath(tmpdir());
  diretorio = await mkdtemp(join(raizTemporaria, PREFIXO_TESTE));
  const build = diretorio;
  await Promise.all(
    [...ARQUIVOS_EDITOR, ...ARQUIVOS_FORA_DO_PRECACHE].map(async (arquivo) => {
      const caminho = join(build, arquivo);
      await mkdir(dirname(caminho), { recursive: true });
      await writeFile(caminho, `conteúdo de ${arquivo}`);
    }),
  );
});

afterEach(async () => {
  if (!diretorio) return;
  const caminho = await realpath(diretorio);
  if (dirname(caminho) !== raizTemporaria || !basename(caminho).startsWith(PREFIXO_TESTE)) {
    throw new Error('O teste só remove seu próprio diretório temporário.');
  }
  await rm(caminho, { recursive: true });
  diretorio = undefined;
});

async function gerarWorker() {
  if (!diretorio) throw new Error('O diretório de teste precisa ser criado antes do build.');
  await gerarPwa(diretorio);
  return readFile(join(diretorio, 'sw.js'), 'utf8');
}

interface EventoTeste {
  request?: Request;
  respondWith(resposta: Promise<Response>): void;
  waitUntil(tarefa: Promise<unknown>): void;
}

function abrirWorker(codigo: string, entradas = new Map<string, Map<string, Response>>()) {
  const ouvintes = new Map<string, (evento: EventoTeste) => void>();
  const requisicaoRede = vi.fn<typeof fetch>();
  const precache: Request[] = [];
  const abrirCache = vi.fn(async (nome: string) => {
    const cache = entradas.get(nome) ?? new Map<string, Response>();
    entradas.set(nome, cache);
    return {
      async addAll(requisicoes: Request[]) {
        precache.push(...requisicoes);
        for (const requisicao of requisicoes) {
          const caminho = decodeURIComponent(new URL(requisicao.url).pathname.slice(1)) || 'index.html';
          const dados = await readFile(join(diretorio!, caminho), 'utf8');
          cache.set(requisicao.url, new Response(dados));
        }
      },
      async match(requisicao: Request | string) {
        const url =
          typeof requisicao === 'string' ? new URL(requisicao, ORIGEM).href : requisicao.url;
        return cache.get(url)?.clone();
      },
      async put(requisicao: Request, resposta: Response) {
        cache.set(requisicao.url, resposta);
      },
    };
  });
  class RequisicaoDoWorker extends Request {
    constructor(url: string, opcoes?: RequestInit) {
      super(new URL(url, ORIGEM), opcoes);
    }
  }

  runInNewContext(codigo, {
    self: { addEventListener: ouvintes.set.bind(ouvintes), location: new URL(ORIGEM) },
    caches: {
      open: abrirCache,
      keys: async () => [...entradas.keys()],
      delete: async (nome: string) => entradas.delete(nome),
      match: async (caminho: string) => {
        for (const cache of entradas.values()) {
          const resposta = cache.get(new URL(caminho, ORIGEM).href);
          if (resposta) return resposta.clone();
        }
      },
    },
    Request: RequisicaoDoWorker,
    fetch: requisicaoRede,
    URL,
  });

  async function disparar(nome: string, request?: Request) {
    const tarefas: Promise<unknown>[] = [];
    let resposta: Promise<Response> | undefined;
    ouvintes.get(nome)?.({
      request,
      respondWith: (objeto) => {
        resposta = objeto;
      },
      waitUntil: (tarefa) => {
        tarefas.push(tarefa);
      },
    });
    await Promise.all(tarefas);
    return resposta;
  }

  return { precache, disparar, abrirCache, requisicaoRede, entradas };
}

describe('PWA do Rabisco', () => {
  it('instala o editor, módulos lazy, fontes e ícones sem baixar modelos, WASM ou APIs', async () => {
    const worker = abrirWorker(await gerarWorker());
    await worker.disparar('install');

    const urls = worker.precache.map(({ url }) => new URL(url).pathname);
    expect(urls).toContain('/fonts/Fonte%20Teste.woff2');
    expect(urls).toContain('/');
    expect(urls).not.toContain('/index.html');
    expect(urls.map((url) => decodeURIComponent(url.slice(1)) || 'index.html').sort()).toEqual(
      [...ARQUIVOS_EDITOR].sort(),
    );
    expect(worker.requisicaoRede).not.toHaveBeenCalled();
  });

  it('mantém o worker idêntico sem mudanças e cria outra revisão se um módulo muda no mesmo caminho', async () => {
    const original = await gerarWorker();
    const primeiraVersao = abrirWorker(original);
    await primeiraVersao.disparar('install');
    expect(await gerarWorker()).toBe(original);

    await writeFile(
      join(diretorio!, 'assets', 'lazy', 'filtros-CDE.js'),
      'nova versão dos filtros',
    );
    const atualizada = abrirWorker(await gerarWorker());
    await atualizada.disparar('install');

    expect(atualizada.precache.map(({ url }) => url)).toEqual(
      primeiraVersao.precache.map(({ url }) => url),
    );
    expect(atualizada.abrirCache.mock.calls[0][0]).not.toBe(
      primeiraVersao.abrirCache.mock.calls[0][0],
    );
  });

  it('mantém a navegação e os módulos da versão ativa enquanto a nova espera', async () => {
    const versaoAnterior = abrirWorker(await gerarWorker());
    await versaoAnterior.disparar('install');
    await writeFile(join(diretorio!, 'index.html'), 'editor atualizado');
    await writeFile(join(diretorio!, 'assets', 'novo-XYZ.js'), 'módulo novo');
    const versaoNova = abrirWorker(await gerarWorker(), versaoAnterior.entradas);
    await versaoNova.disparar('install');

    const navegar = new Request(ORIGEM);
    Object.defineProperty(navegar, 'mode', { value: 'navigate' });
    const abrirFiltros = new Request(`${ORIGEM}/assets/lazy/filtros-CDE.js`);
    versaoAnterior.requisicaoRede.mockResolvedValue(new Response('resposta da rede'));
    expect(await (await versaoAnterior.disparar('fetch', navegar))?.text()).toBe(
      'conteúdo de index.html',
    );
    expect(await (await versaoAnterior.disparar('fetch', abrirFiltros))?.text()).toBe(
      'conteúdo de assets/lazy/filtros-CDE.js',
    );
    expect(versaoAnterior.requisicaoRede).not.toHaveBeenCalled();

    const abrirModuloNovo = new Request(`${ORIGEM}/assets/novo-XYZ.js`);
    expect(await (await versaoAnterior.disparar('fetch', abrirModuloNovo))?.text()).toBe(
      'resposta da rede',
    );
    expect(versaoAnterior.requisicaoRede).toHaveBeenCalledExactlyOnceWith(abrirModuloNovo);

    await versaoNova.disparar('activate');
    expect(await (await versaoNova.disparar('fetch', navegar))?.text()).toBe('editor atualizado');
    expect(await (await versaoNova.disparar('fetch', abrirModuloNovo))?.text()).toBe('módulo novo');
    expect(versaoNova.entradas.has(versaoAnterior.abrirCache.mock.calls[0][0])).toBe(false);
  });

  it('serve do cache um modelo usado sob demanda e deixa pedidos de IA externos fora do worker', async () => {
    const worker = abrirWorker(await gerarWorker());
    worker.requisicaoRede.mockResolvedValueOnce(
      new Response('modelo binário', {
        headers: { 'Content-Type': 'application/octet-stream' },
      }),
    );

    const modelo = new Request(`${ORIGEM}/modelos/lama.onnx`);
    expect(await (await worker.disparar('fetch', modelo))?.text()).toBe('modelo binário');
    expect(await (await worker.disparar('fetch', modelo))?.text()).toBe('modelo binário');

    const api = new Request(`${ORIGEM}/api/ia/nvidia/chat`, { method: 'POST' });
    const navegarApi = new Request(`${ORIGEM}/api/ia/nvidia/chat`);
    Object.defineProperty(navegarApi, 'mode', { value: 'navigate' });
    const abrirAvisos = new Request(`${ORIGEM}/THIRD_PARTY_NOTICES.txt`);
    Object.defineProperty(abrirAvisos, 'mode', { value: 'navigate' });
    const provedor = new Request('https://openrouter.ai/api/v1/models');
    await expect(worker.disparar('fetch', api)).resolves.toBeUndefined();
    await expect(worker.disparar('fetch', navegarApi)).resolves.toBeUndefined();
    await expect(worker.disparar('fetch', abrirAvisos)).resolves.toBeUndefined();
    await expect(worker.disparar('fetch', provedor)).resolves.toBeUndefined();
    expect(worker.requisicaoRede).toHaveBeenCalledOnce();
  });

  it('separa a revisão do modelo da revisão do editor', async () => {
    const anterior = abrirWorker(await gerarWorker());
    await anterior.disparar('install');
    const pedido = new Request(`${ORIGEM}/modelos/lama.onnx`);
    anterior.requisicaoRede.mockResolvedValueOnce(new Response('pesos antigos'));
    expect(await (await anterior.disparar('fetch', pedido))?.text()).toBe('pesos antigos');

    await writeFile(join(diretorio!, 'modelos', 'lama.onnx'), 'pesos atualizados');
    const atualizada = abrirWorker(await gerarWorker(), anterior.entradas);
    await atualizada.disparar('install');
    expect(atualizada.abrirCache.mock.calls[0][0]).toBe(anterior.abrirCache.mock.calls[0][0]);

    atualizada.requisicaoRede.mockResolvedValueOnce(new Response('pesos atualizados'));
    expect(await (await atualizada.disparar('fetch', pedido))?.text()).toBe('pesos atualizados');
    expect(atualizada.requisicaoRede).toHaveBeenCalledExactlyOnceWith(pedido);
    expect(atualizada.abrirCache.mock.calls[1][0]).not.toBe(anterior.abrirCache.mock.calls[1][0]);
  });
});
