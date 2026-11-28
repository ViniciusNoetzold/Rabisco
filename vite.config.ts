import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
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
