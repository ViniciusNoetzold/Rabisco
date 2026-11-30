import type { ComandoForma, ComandoTraco } from '../commands/comandos';
import { areaDaForma, areaDoSegmento, limitarArea, unirAreas } from '../commands/desenho';
import { validarDimensoes } from '../document/dimensoes';
import type { Point } from '../layers/types';

export interface PassoDesenho {
  rotulo: string;
  comando: ComandoForma | ComandoTraco;
}

type Papel = { width: number; height: number };
type FormaDoPlano = 'linha' | 'retangulo' | 'elipse';

const FORMAS: Record<FormaDoPlano, ComandoForma['forma']> = {
  linha: 'line',
  retangulo: 'rectangle',
  elipse: 'ellipse',
};
const LIMITE_PASSOS = 24;
const LIMITE_PONTOS = 64;
const LIMITE_BYTES_HISTORICO = 96 * 1024 * 1024;
const CAMPOS_COMUNS = ['rotulo', 'tipo', 'cor', 'espessura'];

function objetoJson(entrada: unknown): entrada is Record<string, unknown> {
  if (typeof entrada !== 'object' || entrada === null) return false;
  const prototipo = Object.getPrototypeOf(entrada);
  if (prototipo !== Object.prototype && prototipo !== null) return false;
  return Reflect.ownKeys(entrada).every((campo) => {
    const propriedade = Object.getOwnPropertyDescriptor(entrada, campo);
    return typeof campo === 'string' && !!propriedade?.enumerable && 'value' in propriedade;
  });
}

function temCampos(objeto: Record<string, unknown>, campos: string[]): boolean {
  return (
    Object.keys(objeto).length === campos.length && campos.every((c) => Object.hasOwn(objeto, c))
  );
}

function lerListaJson(entrada: unknown, maximo: number): unknown[] | null {
  if (!Array.isArray(entrada) || entrada.length < 1 || entrada.length > maximo) return null;
  if (Reflect.ownKeys(entrada).length !== entrada.length + 1) return null;
  const itens: unknown[] = [];
  for (let i = 0; i < entrada.length; i++) {
    const item = Object.getOwnPropertyDescriptor(entrada, i);
    if (!item?.enumerable || !('value' in item)) return null;
    itens.push(item.value);
  }
  return itens;
}

function inteiroEntre(valor: unknown, minimo: number, maximo: number): valor is number {
  return typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

function lerPonto(entrada: unknown, papel: Papel): Point {
  if (
    !objetoJson(entrada) ||
    !temCampos(entrada, ['x', 'y']) ||
    !inteiroEntre(entrada.x, 0, 1000) ||
    !inteiroEntre(entrada.y, 0, 1000)
  ) {
    throw new Error('use coordenadas x e y inteiras entre 0 e 1000.');
  }
  return {
    x: Math.round((entrada.x * (papel.width - 1)) / 1000),
    y: Math.round((entrada.y * (papel.height - 1)) / 1000),
  };
}

function lerPasso(entrada: unknown, papel: Papel): PassoDesenho {
  if (!objetoJson(entrada)) throw new Error('o passo deve ser um objeto JSON.');
  const { tipo, cor, espessura } = entrada;
  const rotulo = typeof entrada.rotulo === 'string' ? entrada.rotulo.trim() : '';
  if (!/^[\p{L}\p{M}\p{N} ()!?,–—-]{1,60}$/u.test(rotulo)) {
    throw new Error('use um rótulo de 1 a 60 caracteres, sem links.');
  }
  if (typeof cor !== 'string' || !/^#[0-9a-f]{6}$/i.test(cor)) {
    throw new Error('use uma cor no formato #RRGGBB.');
  }
  if (!inteiroEntre(espessura, 1, 32)) throw new Error('use uma espessura inteira de 1 a 32 px.');

  if (tipo === 'traco') {
    if (!temCampos(entrada, [...CAMPOS_COMUNS, 'pontos'])) {
      throw new Error('o traço tem campos ausentes ou não permitidos.');
    }
    const pontos = lerListaJson(entrada.pontos, LIMITE_PONTOS);
    if (!pontos) {
      throw new Error(`use de 1 a ${LIMITE_PONTOS} pontos por traço.`);
    }
    return {
      rotulo,
      comando: {
        tipo: 'TracarPincel',
        ferramenta: 'brush',
        pontos: pontos.map((ponto) => lerPonto(ponto, papel)),
        cor,
        espessura,
      },
    };
  }

  if (tipo !== 'forma') throw new Error('use uma forma ou um traço.');
  if (!temCampos(entrada, [...CAMPOS_COMUNS, 'forma', 'inicio', 'fim', 'preenchida'])) {
    throw new Error('a forma tem campos ausentes ou não permitidos.');
  }
  const { forma, preenchida } = entrada;
  if (forma !== 'linha' && forma !== 'retangulo' && forma !== 'elipse') {
    throw new Error('use linha, retângulo ou elipse.');
  }
  if (typeof preenchida !== 'boolean') throw new Error('indique se a forma é preenchida.');

  const inicio = lerPonto(entrada.inicio, papel);
  const fim = lerPonto(entrada.fim, papel);
  const mesmoX = inicio.x === fim.x;
  const mesmoY = inicio.y === fim.y;
  if (forma === 'linha' ? mesmoX && mesmoY : mesmoX || mesmoY) {
    throw new Error('a forma ocupa menos de um pixel neste papel. Aumente a forma ou o papel.');
  }
  return {
    rotulo,
    comando: {
      tipo: 'DesenharForma',
      forma: FORMAS[forma],
      inicio,
      fim,
      cor,
      espessura,
      preenchida,
      restringir: false,
    },
  };
}

function areaDoPasso(comando: PassoDesenho['comando']) {
  if (comando.tipo === 'DesenharForma') return areaDaForma(comando);
  const [inicio, ...pontos] = comando.pontos;
  let area = areaDoSegmento(inicio, inicio, comando);
  let anterior = inicio;
  for (const ponto of pontos) {
    area = unirAreas(area, areaDoSegmento(anterior, ponto, comando));
    anterior = ponto;
  }
  return area;
}

export function validarPapelPlanoDesenho(papel: Papel, camadasNovas: 1 | 2 = 1): number {
  validarDimensoes(papel.width, papel.height);
  const bytesCamada = papel.width * papel.height * 4 * camadasNovas;
  if (bytesCamada > LIMITE_BYTES_HISTORICO) {
    throw new Error('A camada de desenho excede o limite de 96 MiB do histórico. Diminua o papel.');
  }
  return bytesCamada;
}

/** Valida o plano inteiro antes de entregar qualquer comando ao editor. */
export function validarPlanoDesenho(
  entrada: unknown,
  papel: Papel,
  camadasNovas: 1 | 2 = 1,
): PassoDesenho[] {
  let bytesHistorico = validarPapelPlanoDesenho(papel, camadasNovas);
  if (!objetoJson(entrada) || !temCampos(entrada, ['versao', 'passos']) || entrada.versao !== 1) {
    throw new Error('Use um plano de desenho da versão 1 com os campos versão e passos.');
  }
  const passos = lerListaJson(entrada.passos, LIMITE_PASSOS);
  if (!passos) {
    throw new Error(`O plano precisa ter de 1 a ${LIMITE_PASSOS} passos.`);
  }
  // O histórico guarda a camada nova e uma cópia dos pixels antes e depois de cada passo.
  return passos.map((origem, indice) => {
    try {
      const passo = lerPasso(origem, papel);
      const area = limitarArea(areaDoPasso(passo.comando), papel);
      if (area) bytesHistorico += area.width * area.height * 8;
      if (bytesHistorico > LIMITE_BYTES_HISTORICO) {
        throw new Error(
          'o plano excede 96 MiB de histórico. Reduza o número ou a área dos passos.',
        );
      }
      return passo;
    } catch (erro) {
      if (erro instanceof Error) throw new Error(`Passo ${indice + 1}: ${erro.message}`);
      throw erro;
    }
  });
}

export const PLANO_EXEMPLO = {
  versao: 1,
  passos: [
    {
      rotulo: 'Sol',
      tipo: 'forma',
      forma: 'elipse',
      inicio: { x: 623, y: 264 },
      fim: { x: 710, y: 403 },
      cor: '#F4B942',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Nuvem',
      tipo: 'forma',
      forma: 'elipse',
      inicio: { x: 306, y: 320 },
      fim: { x: 427, y: 382 },
      cor: '#B6D4EC',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Gramado',
      tipo: 'forma',
      forma: 'elipse',
      inicio: { x: 279, y: 654 },
      fim: { x: 721, y: 744 },
      cor: '#93B88F',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Chaminé',
      tipo: 'forma',
      forma: 'retangulo',
      inicio: { x: 545, y: 394 },
      fim: { x: 568, y: 493 },
      cor: '#9A4D45',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Parede',
      tipo: 'forma',
      forma: 'retangulo',
      inicio: { x: 405, y: 487 },
      fim: { x: 595, y: 680 },
      cor: '#F2BD86',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Telhado',
      tipo: 'traco',
      pontos: [
        { x: 384, y: 490 },
        { x: 500, y: 376 },
        { x: 616, y: 490 },
      ],
      cor: '#9A4D45',
      espessura: 16,
    },
    {
      rotulo: 'Beiral',
      tipo: 'forma',
      forma: 'retangulo',
      inicio: { x: 383, y: 485 },
      fim: { x: 617, y: 505 },
      cor: '#9A4D45',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Porta',
      tipo: 'forma',
      forma: 'retangulo',
      inicio: { x: 466, y: 568 },
      fim: { x: 513, y: 680 },
      cor: '#523D58',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Janela',
      tipo: 'forma',
      forma: 'elipse',
      inicio: { x: 530, y: 542 },
      fim: { x: 571, y: 608 },
      cor: '#587C99',
      espessura: 2,
      preenchida: true,
    },
    {
      rotulo: 'Caminho',
      tipo: 'traco',
      pontos: [
        { x: 489, y: 681 },
        { x: 493, y: 703 },
        { x: 510, y: 725 },
      ],
      cor: '#EAD6A9',
      espessura: 10,
    },
  ],
};
