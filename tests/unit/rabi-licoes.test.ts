import { describe, expect, it } from 'vitest';
import { validarPlanoDesenho } from '../../src/agente/plano';
import { AJUDAS_RABI, LICOES_RABI } from '../../src/rabi/licoes';
import { toolRegistry } from '../../src/tools/toolRegistry';

describe('lições locais do Tutor Rabi', () => {
  it.each(LICOES_RABI)('valida o guia de $titulo no papel comum e em 4000 × 4000', ({ guia }) => {
    for (const papel of [
      { width: 1024, height: 640 },
      { width: 4000, height: 4000 },
    ]) {
      const passos = validarPlanoDesenho(JSON.parse(JSON.stringify(guia)), papel);
      expect(passos.length).toBeGreaterThan(0);
      expect(passos.length).toBeLessThanOrEqual(12);
      expect(passos.every(({ comando }) => comando.cor === '#506A85')).toBe(true);
    }
  });

  it('conta as camadas de guia e prática antes de aplicar a lição', () => {
    const licao = LICOES_RABI.find(({ id }) => id === 'luz-sombra');
    expect(validarPlanoDesenho(licao?.guia, { width: 3000, height: 3000 }, 2)).toHaveLength(6);
    expect(() => validarPlanoDesenho(licao?.guia, { width: 4000, height: 3000 }, 2)).toThrow(
      /Passo 1.*96 MiB/,
    );
    expect(() => validarPlanoDesenho(licao?.guia, { width: 4000, height: 4000 }, 2)).toThrow(
      /camada.*96 MiB/,
    );
  });

  it('propõe três exercícios distintos com ferramentas existentes', () => {
    expect(LICOES_RABI.map(({ id }) => id)).toEqual(['formas', 'perspectiva', 'luz-sombra']);
    for (const { resumo, passos } of LICOES_RABI) {
      expect(resumo.trim()).not.toBe('');
      expect(new Set(passos.map(({ titulo }) => titulo)).size).toBe(passos.length);
      for (const { texto, ferramenta } of passos) {
        expect(texto.trim()).not.toBe('');
        if (ferramenta) expect(toolRegistry[ferramenta].id).toBe(ferramenta);
      }
    }
  });

  it('alinha as três diagonais da caixa ao mesmo ponto de fuga', () => {
    const perspectiva = LICOES_RABI.find(({ id }) => id === 'perspectiva');
    const passos = validarPlanoDesenho(perspectiva?.guia, { width: 1001, height: 1001 });
    const diagonais = passos.filter(({ rotulo }) => rotulo.startsWith('Profundidade'));
    expect(diagonais).toHaveLength(3);
    for (const { comando } of diagonais) {
      expect(comando).toMatchObject({ forma: 'line', fim: { x: 660, y: 350 } });
    }
  });

  it('oferece dicas locais com identificadores únicos e ferramentas do editor', () => {
    const ids = AJUDAS_RABI.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining(['balde', 'selecao', 'camadas', 'estabilizador', 'simetria', 'ascii']),
    );
    for (const { ferramenta } of AJUDAS_RABI) {
      if (ferramenta) expect(toolRegistry[ferramenta].id).toBe(ferramenta);
    }
  });
});
