import { describe, expect, it } from 'vitest';
import { traduzir } from '../../src/i18n/traducao';
import { idiomaValido } from '../../src/i18n/idioma';
import type { Traducoes } from '../../src/i18n/tipos';

const catalogo: Traducoes = {
  'Camada {nome}': ['Layer {nome}', 'Capa {nome}'],
  'Use {quantidade} cores': ['Use {quantidade} colors', 'Usa {quantidade} colores'],
};

describe('idiomas da interface', () => {
  it('preserva português e substitui nomes sem interpretar HTML ou placeholders do nome', () => {
    expect(traduzir('Camada {nome}', 'pt-BR', catalogo, { nome: '<Casa>{nome}' })).toBe(
      'Camada <Casa>{nome}',
    );
    expect(traduzir('Camada {nome}', 'en', catalogo, { nome: '<Casa>{nome}' })).toBe(
      'Layer <Casa>{nome}',
    );
    expect(traduzir('Camada {nome}', 'es', catalogo, { nome: 'Meu rabisco' })).toBe(
      'Capa Meu rabisco',
    );
    expect(traduzir('Use {quantidade} cores', 'en', catalogo, { quantidade: 0 })).toBe(
      'Use 0 colors',
    );
  });

  it('mantém mensagens desconhecidas e parâmetros ausentes, incluindo nomes do protótipo', () => {
    expect(traduzir('Serviço indisponível', 'en', catalogo)).toBe('Serviço indisponível');
    expect(traduzir('Camada {nome}', 'en', catalogo)).toBe('Layer {nome}');
    expect(traduzir('constructor', 'en', catalogo)).toBe('constructor');
    expect(traduzir('__proto__', 'es', catalogo)).toBe('__proto__');
  });

  it('aceita apenas os idiomas implementados', () => {
    expect(['pt-BR', 'en', 'es'].every(idiomaValido)).toBe(true);
    expect(['pt', 'en-US', '<script>', '', null, 1].some(idiomaValido)).toBe(false);
  });
});

describe('catálogo de idiomas', () => {
  it('traduz todo texto literal passado para t() na interface', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const { nucleo } = await import('../../src/i18n/nucleo');
    const { faixa } = await import('../../src/i18n/faixa');
    const { acessibilidade } = await import('../../src/i18n/acessibilidade');
    const { paineis } = await import('../../src/i18n/paineis');
    const catalogo = { ...nucleo, ...faixa, ...acessibilidade, ...paineis };
    // Siglas, unidades e nomes próprios iguais em todos os idiomas.
    const invariantes = new Set([
      'RGB',
      'px',
      'px.',
      'bytes',
      'CC BY 3.0',
      '— Rabisco',
      'AI Horde',
      'Rabi',
    ]);
    const faltando: string[] = [];
    const visitar = (pasta: string) => {
      for (const entrada of readdirSync(pasta, { withFileTypes: true })) {
        const caminho = join(pasta, entrada.name);
        if (entrada.isDirectory()) {
          if (entrada.name !== 'i18n') visitar(caminho);
        } else if (/\.tsx?$/.test(entrada.name)) {
          const codigo = readFileSync(caminho, 'utf8');
          for (const [, , texto] of codigo.matchAll(/\bt\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
            const chave = texto.replace(/\\(['"\\])/g, '$1');
            if (!invariantes.has(chave) && !Object.hasOwn(catalogo, chave))
              faltando.push(`${caminho}: ${chave}`);
          }
        }
      }
    };
    visitar('src');
    expect(faltando).toEqual([]);
    for (const [chave, [ingles, espanhol]] of Object.entries(catalogo)) {
      const marcadores = (texto: string) =>
        [...texto.matchAll(/\{\w+\}/g)]
          .map(([m]) => m)
          .sort()
          .join();
      expect(marcadores(ingles), chave).toBe(marcadores(chave));
      expect(marcadores(espanhol), chave).toBe(marcadores(chave));
    }
  }, 30_000);
});
