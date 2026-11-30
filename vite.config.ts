import { defineConfig } from 'vitest/config';
import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { atenderProxyIA } from './scripts/proxy-ia.mjs';
import { gerarPwa } from './scripts/pwa.mjs';

function conectarProxyIA(servidor: ViteDevServer | PreviewServer) {
  servidor.middlewares.use(async (pedido, resposta, proximo) => {
    if (!pedido.url?.startsWith('/api/ia/nvidia/')) return proximo();
    const controle = new AbortController();
    pedido.on('aborted', () => controle.abort());
    resposta.on('close', () => {
      if (!resposta.writableEnded) controle.abort();
    });
    try {
      const partes: Buffer[] = [];
      let tamanho = 0;
      for await (const parte of pedido) {
        const bytes = Buffer.from(parte);
        tamanho += bytes.length;
        if (tamanho > 128 * 1024) {
          resposta.writeHead(413, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
          });
          resposta.end(JSON.stringify({ erro: 'O pedido excedeu o limite de tamanho.' }));
          return;
        }
        partes.push(bytes);
      }
      const headers = new Headers();
      for (const [nome, valor] of Object.entries(pedido.headers)) {
        if (valor !== undefined) headers.set(nome, Array.isArray(valor) ? valor.join(', ') : valor);
      }
      const origem = 'http://' + (pedido.headers.host ?? 'localhost');
      const requisicao = new Request(new URL(pedido.url, origem), {
        method: pedido.method,
        headers,
        body: pedido.method === 'POST' ? Buffer.concat(partes) : undefined,
        signal: controle.signal,
      });
      const resultado = await atenderProxyIA(requisicao);
      if (!resultado) {
        resposta.writeHead(404);
        resposta.end();
        return;
      }
      resposta.writeHead(resultado.status, Object.fromEntries(resultado.headers.entries()));
      resposta.end(Buffer.from(await resultado.arrayBuffer()));
    } catch {
      if (!resposta.headersSent) {
        resposta.writeHead(502, {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        });
      }
      resposta.end(JSON.stringify({ erro: 'Não foi possível concluir a conexão com a NVIDIA.' }));
    }
  });
}

function proxyIA(): Plugin {
  return {
    name: 'rabisco-proxy-ia',
    configureServer: conectarProxyIA,
    configurePreviewServer: conectarProxyIA,
  };
}

function pwaRabisco(): Plugin {
  return {
    name: 'rabisco-pwa',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) throw new Error('O build do Rabisco precisa de um diretório para gerar o PWA.');
      await gerarPwa(dir);
    },
  };
}

export default defineConfig({
  plugins: [react(), proxyIA(), pwaRabisco()],
  build: {
    rollupOptions: {
      output: {
        // React muda pouco entre versões do Rabisco: arquivo próprio, guardado em cache.
        manualChunks(caminho) {
          if (/node_modules[\/](react|react-dom|scheduler)[\/]/.test(caminho)) return 'react';
        },
      },
    },
  },
  // O Dexie e o runtime de IA carregam sob demanda. Otimizar no início evita uma recarga
  // da página quando o servidor de desenvolvimento encontra seus primeiros imports.
  optimizeDeps: { include: ['dexie', 'onnxruntime-web/wasm'] },
  // Traces contêm HTML: ignorá-los evita recarregar o app durante os testes E2E.
  server: { watch: { ignored: ['**/output/**', '**/test-results/**', '**/playwright-report/**'] } },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
