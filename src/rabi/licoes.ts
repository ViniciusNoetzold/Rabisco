import type { ToolId } from '../layers/types';

export interface PassoLicaoRabi {
  readonly titulo: string;
  readonly texto: string;
  readonly ferramenta?: ToolId;
}

export interface LicaoRabi {
  readonly id: string;
  readonly titulo: string;
  readonly resumo: string;
  readonly passos: readonly PassoLicaoRabi[];
  readonly guia: unknown;
}

export interface AjudaRabi extends PassoLicaoRabi {
  readonly id: string;
}

const COR_GUIA = '#506A85';
type Coordenadas = readonly [x: number, y: number];

function ponto([x, y]: Coordenadas) {
  return { x, y };
}

function contorno(
  rotulo: string,
  forma: 'linha' | 'retangulo' | 'elipse',
  inicio: Coordenadas,
  fim: Coordenadas,
  espessura = 3,
) {
  return {
    rotulo,
    tipo: 'forma',
    forma,
    inicio: ponto(inicio),
    fim: ponto(fim),
    cor: COR_GUIA,
    espessura,
    preenchida: false,
  };
}

export const LICOES_RABI: readonly LicaoRabi[] = [
  {
    id: 'formas',
    titulo: 'Casinha de formas',
    resumo: 'Combine retângulos, linhas e elipses para montar uma casa e seu entorno.',
    passos: [
      {
        titulo: 'Trace a parede',
        texto:
          'Use Retângulo do canto de cima à esquerda ao canto de baixo à direita. Pressione Enter para confirmar.',
        ferramenta: 'rectangle',
      },
      {
        titulo: 'Monte o telhado',
        texto:
          'Ligue as duas pontas do beiral ao topo e faça os dois trechos horizontais até a parede. Confirme cada linha com Enter.',
        ferramenta: 'line',
      },
      {
        titulo: 'Abra a porta',
        texto:
          'Faça um retângulo estreito com a base alinhada à da parede. Pressione Enter para confirmar.',
        ferramenta: 'rectangle',
      },
      {
        titulo: 'Desenhe a janela e o sol',
        texto:
          'Use Elipse para desenhar a janela redonda e o sol à direita da casa. Confirme cada elipse com Enter.',
        ferramenta: 'ellipse',
      },
      {
        titulo: 'Confira sua casa',
        texto:
          'Trace o chão com Linha. Depois oculte o guia pelo olho da camada e confira se as pontas do telhado se encontram.',
        ferramenta: 'line',
      },
    ],
    guia: {
      versao: 1,
      passos: [
        contorno('Parede', 'retangulo', [405, 478], [595, 676]),
        contorno('Telhado esquerdo', 'linha', [384, 478], [500, 356]),
        contorno('Telhado direito', 'linha', [500, 356], [616, 478]),
        contorno('Beiral esquerdo', 'linha', [384, 478], [405, 478]),
        contorno('Beiral direito', 'linha', [595, 478], [616, 478]),
        contorno('Porta', 'retangulo', [441, 560], [490, 676]),
        contorno('Janela', 'elipse', [518, 520], [568, 600]),
        contorno('Sol', 'elipse', [627, 289], [697, 401]),
        contorno('Chão esquerdo', 'linha', [284, 676], [405, 676], 2),
        contorno('Chão direito', 'linha', [595, 676], [716, 676], 2),
      ],
    },
  },
  {
    id: 'perspectiva',
    titulo: 'Uma caixa em perspectiva',
    resumo: 'Dê profundidade à caixa fazendo as arestas recuarem em direção a um ponto de fuga.',
    passos: [
      {
        titulo: 'Encontre o ponto de fuga',
        texto:
          'A marca pequena na linha horizontal é o ponto de fuga. Observe como as três diagonais do guia se encontram ali.',
      },
      {
        titulo: 'Desenhe a frente da caixa',
        texto:
          'Contorne o retângulo maior, embaixo à esquerda do ponto de fuga. Pressione Enter para confirmar.',
        ferramenta: 'rectangle',
      },
      {
        titulo: 'Faça três arestas recuarem',
        texto:
          'Comece nos dois cantos de cima e no canto de baixo à direita. Siga as diagonais do guia até as arestas de trás. Confirme cada linha com Enter.',
        ferramenta: 'line',
      },
      {
        titulo: 'Feche as faces visíveis',
        texto:
          'Una as pontas de trás com uma linha horizontal no topo e uma vertical na lateral direita. Confirme cada linha com Enter.',
        ferramenta: 'line',
      },
      {
        titulo: 'Confira a profundidade',
        texto:
          'Oculte o guia pelo olho da camada. Veja se as diagonais apontam para o mesmo lugar e se você consegue distinguir a frente, o topo e a lateral.',
      },
    ],
    guia: {
      versao: 1,
      passos: [
        contorno('Horizonte', 'linha', [287, 350], [713, 350], 2),
        contorno('Ponto de fuga', 'elipse', [653, 339], [667, 361], 2),
        contorno('Frente', 'retangulo', [394, 455], [566, 680]),
        contorno('Profundidade esquerda', 'linha', [394, 455], [660, 350], 2),
        contorno('Profundidade do topo', 'linha', [566, 455], [660, 350], 2),
        contorno('Profundidade da base', 'linha', [566, 680], [660, 350], 2),
        contorno('Topo de trás', 'linha', [479, 421], [596, 421]),
        contorno('Lateral de trás', 'linha', [596, 421], [596, 574]),
      ],
    },
  },
  {
    id: 'luz-sombra',
    titulo: 'Luz e sombra na esfera',
    resumo: 'Use três tons da mesma cor para mostrar o volume da esfera e sua sombra no chão.',
    passos: [
      {
        titulo: 'Marque a forma',
        texto:
          'Observe a seta que vem do alto à esquerda. Contorne a elipse maior para desenhar a esfera e pressione Enter.',
        ferramenta: 'ellipse',
      },
      {
        titulo: 'Pinte o tom médio',
        texto: 'Escolha um tom médio e preencha a esfera. Use o Balde dentro do contorno fechado.',
        ferramenta: 'fill',
      },
      {
        titulo: 'Coloque luz e sombra',
        texto:
          'Use um tom mais claro na parte de cima à esquerda. Escureça o lado de baixo à direita, acompanhando a curva do guia.',
        ferramenta: 'brush',
      },
      {
        titulo: 'Pinte a sombra no chão',
        texto:
          'Faça uma elipse achatada no lado oposto à luz. Escureça a região onde a esfera encosta no chão.',
        ferramenta: 'ellipse',
      },
      {
        titulo: 'Confira a direção da luz',
        texto:
          'Oculte o guia pelo olho da camada. Veja se a parte mais clara aponta para o alto à esquerda e se a sombra no chão cai para o lado oposto.',
      },
    ],
    guia: {
      versao: 1,
      passos: [
        contorno('Esfera', 'elipse', [407, 340], [593, 638]),
        contorno('Sombra no chão', 'elipse', [488, 623], [681, 708]),
        contorno('Direção da luz', 'linha', [322, 300], [414, 394], 2),
        contorno('Ponta da seta de luz', 'linha', [414, 394], [385, 386], 2),
        contorno('Ponta inferior da seta', 'linha', [414, 394], [408, 358], 2),
        {
          rotulo: 'Curva entre luz e sombra',
          tipo: 'traco',
          cor: COR_GUIA,
          espessura: 2,
          pontos: [
            ponto([557, 371]),
            ponto([550, 418]),
            ponto([538, 464]),
            ponto([520, 507]),
            ponto([494, 552]),
            ponto([466, 583]),
            ponto([444, 606]),
          ],
        },
      ],
    },
  },
];

export const AJUDAS_RABI: readonly AjudaRabi[] = [
  {
    id: 'balde',
    titulo: 'Balde e tolerância',
    texto:
      'Clique dentro de uma área fechada. Aumente Tolerância para incluir tons parecidos. Com Amostrar todas as camadas, o Balde usa o que você vê para escolher a área e pinta na camada ativa.',
    ferramenta: 'fill',
  },
  {
    id: 'selecao',
    titulo: 'Seleção',
    texto:
      'Arraste a Seleção retangular sobre a parte que quer editar. Para acompanhar um contorno irregular, use Laço. Na Varinha mágica, Shift acrescenta à seleção e Alt retira.',
    ferramenta: 'select',
  },
  {
    id: 'camadas',
    titulo: 'Camadas',
    texto:
      'No painel Camadas, clique em uma camada para desenhar nela. Use o olho para mudar a visibilidade, o cadeado para bloquear edições e arraste a camada para mudar sua ordem.',
  },
  {
    id: 'estabilizador',
    titulo: 'Estabilizador de traço',
    texto:
      'No cartão Seu traço, aumente Estabilizar para o pincel acompanhar o ponteiro com menos tremor. Experimente um valor baixo primeiro e observe a linha tracejada enquanto desenha.',
    ferramenta: 'brush',
  },
  {
    id: 'simetria',
    titulo: 'Simetria',
    texto:
      'Em Exibir › Simetria, escolha como repetir o traço. O modo radial divide o papel em fatias. Arraste o centro roxo para reposicionar a origem das cópias.',
  },
  {
    id: 'ascii',
    titulo: 'Converter imagem em ASCII',
    texto:
      'Em Início › Filtros, escolha Converter em ASCII. Ajuste Colunas e o conjunto de caracteres na prévia. Use Criar camada de texto para editar os caracteres depois.',
  },
  {
    id: 'formas',
    titulo: 'Formas geométricas',
    texto:
      'Arraste no papel para definir a forma. Use Shift durante o arrasto do Retângulo ou da Elipse para fazer quadrados ou círculos. Enter confirma e Esc descarta a forma pendente.',
    ferramenta: 'rectangle',
  },
  {
    id: 'conta-gotas',
    titulo: 'Reaproveitar uma cor',
    texto:
      'Clique no papel com o Conta-gotas para usar a cor como Cor 1. O botão direito define a Cor 2. Ative Amostrar todas as camadas nos controles do Balde para amostrar a composição.',
    ferramenta: 'eyedropper',
  },
  {
    id: 'pixel-art',
    titulo: 'Desenho pixel a pixel',
    texto:
      'Em Exibir › Pixel art, ligue Modo pixel art e amplie o papel. O Lápis desenha um pixel inteiro por vez. A grade ajuda a enxergar cada célula enquanto você trabalha.',
    ferramenta: 'pencil',
  },
];
