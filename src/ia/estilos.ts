import { LIMITE_PROMPT_IA } from '../document/metadadosIA';

export const ESTILOS_IA = {
  ilustracao: {
    rotulo: 'Ilustração',
    instrucao: '2D illustration, hand-drawn artwork, flat colors',
  },
  lapis: {
    rotulo: 'Desenho a lápis',
    instrucao: 'graphite pencil drawing, soft shading, paper texture',
  },
  aquarela: {
    rotulo: 'Aquarela',
    instrucao: 'watercolor painting, translucent washes, textured paper',
  },
  pixelArt: {
    rotulo: 'Pixel art',
    instrucao: 'pixel art, limited color palette, crisp pixel edges',
  },
  fotografia: { rotulo: 'Fotografia', instrucao: 'photograph, natural light, realistic details' },
  livre: { rotulo: 'Livre (texto original)', instrucao: '' },
} as const;

export type EstiloIA = keyof typeof ESTILOS_IA;

export function montarPromptIA(descricao: string, estilo: EstiloIA): string {
  const texto = descricao.trim();
  if (!texto) throw new Error('Escreva uma descrição para a imagem.');
  const { instrucao } = ESTILOS_IA[estilo];
  const prompt = instrucao ? `${instrucao}, ${texto}` : texto;
  if (prompt.length > LIMITE_PROMPT_IA) {
    const limite = LIMITE_PROMPT_IA.toLocaleString('pt-BR');
    throw new Error(
      instrucao
        ? `A descrição com o estilo passa de ${limite} caracteres. Encurte a descrição ou use Livre.`
        : `Use uma descrição de até ${limite} caracteres.`,
    );
  }
  return prompt;
}
