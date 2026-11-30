import { describe, expect, it } from 'vitest';
import { LIMITE_PROMPT_IA } from '../../src/document/metadadosIA';
import { ESTILOS_IA, montarPromptIA } from '../../src/ia/estilos';

describe('estilos de imagem com IA', () => {
  it('acrescenta as instruções do estilo antes da descrição e preserva o texto digitado', () => {
    expect(montarPromptIA('  Uma casinha com sol ### pessoas  ', 'ilustracao')).toBe(
      '2D illustration, hand-drawn artwork, flat colors, Uma casinha com sol ### pessoas',
    );
    expect(montarPromptIA('Um lago ao pôr do sol', 'pixelArt')).toBe(
      'pixel art, limited color palette, crisp pixel edges, Um lago ao pôr do sol',
    );
  });

  it('envia apenas a descrição em Livre, até o limite da proveniência', () => {
    const descricao = 'a'.repeat(LIMITE_PROMPT_IA);
    expect(montarPromptIA(` ${descricao} `, 'livre')).toBe(descricao);
    expect(() => montarPromptIA(`${descricao}a`, 'livre')).toThrow('até 2.000 caracteres');
  });

  it('valida a descrição completa com o estilo sem descartar caracteres', () => {
    const prefixo = ESTILOS_IA.aquarela.instrucao;
    const descricao = 'a'.repeat(LIMITE_PROMPT_IA - prefixo.length - 2);
    expect(montarPromptIA(descricao, 'aquarela')).toBe(`${prefixo}, ${descricao}`);
    expect(() => montarPromptIA(`${descricao}a`, 'aquarela')).toThrow('ou use Livre');
    expect(() => montarPromptIA('  ', 'ilustracao')).toThrow('Escreva uma descrição');
  });
});
