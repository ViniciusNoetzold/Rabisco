import { describe, expect, it } from 'vitest';
import { PLANO_EXEMPLO, validarPlanoDesenho } from '../../src/agente/plano';

const PAPEL = { width: 1024, height: 640 };
const RETANGULO = {
  rotulo: 'Retângulo',
  tipo: 'forma',
  forma: 'retangulo',
  inicio: { x: 0, y: 0 },
  fim: { x: 1000, y: 1000 },
  cor: '#123AbC',
  espessura: 2,
  preenchida: true,
};
const TRACO = {
  rotulo: 'Pincelada',
  tipo: 'traco',
  pontos: [{ x: 500, y: 250 }],
  cor: '#123AbC',
  espessura: 12,
};

function plano(...passos: unknown[]) {
  return { versao: 1, passos };
}

describe('Desenhe pra mim – plano de desenho', () => {
  it('traduz e dimensiona as dez etapas da casinha no papel do editor', () => {
    const entrada = JSON.parse(JSON.stringify(PLANO_EXEMPLO));
    const passos = validarPlanoDesenho(entrada, PAPEL);

    expect(passos.map((passo) => passo.rotulo)).toEqual(
      PLANO_EXEMPLO.passos.map((passo) => passo.rotulo),
    );
    expect(passos).toHaveLength(10);
    expect(passos[0].comando).toEqual({
      tipo: 'DesenharForma',
      forma: 'ellipse',
      inicio: { x: 637, y: 169 },
      fim: { x: 726, y: 258 },
      cor: '#F4B942',
      espessura: 2,
      preenchida: true,
      restringir: false,
    });
    expect(passos[5].comando).toMatchObject({
      tipo: 'TracarPincel',
      ferramenta: 'brush',
      espessura: 16,
    });
    expect(entrada).toEqual(PLANO_EXEMPLO);
  });

  it('mapeia os limites normalizados para pixels do papel e permite ponto de pincel', () => {
    const passos = validarPlanoDesenho(plano(RETANGULO, TRACO), PAPEL);

    expect(passos[0].comando).toMatchObject({ inicio: { x: 0, y: 0 }, fim: { x: 1023, y: 639 } });
    expect(passos[1].comando).toEqual({
      tipo: 'TracarPincel',
      ferramenta: 'brush',
      pontos: [{ x: 512, y: 160 }],
      cor: '#123AbC',
      espessura: 12,
    });
  });

  it('permite linha horizontal e rejeita formas que colapsam ao arredondar', () => {
    const fim = { x: 1000, y: 0 };
    const papel = { width: 10, height: 1 };
    expect(
      validarPlanoDesenho(plano({ ...RETANGULO, forma: 'linha', fim }), papel)[0].comando,
    ).toMatchObject({ forma: 'line', fim: { x: 9, y: 0 } });
    expect(() => validarPlanoDesenho(plano({ ...RETANGULO, fim }), papel)).toThrow(
      /menos de um pixel/,
    );
    expect(() => validarPlanoDesenho(plano({ ...RETANGULO, forma: 'elipse' }), papel)).toThrow(
      /menos de um pixel/,
    );
    expect(() =>
      validarPlanoDesenho(plano({ ...RETANGULO, forma: 'linha' }), { width: 1, height: 1 }),
    ).toThrow(/menos de um pixel/);
  });

  it.each([
    [{ ...RETANGULO, id: 'camada-1' }, /não permitidos/],
    [{ ...RETANGULO, tipo: 'ColarImagem' }, /forma ou um traço/],
    [{ ...RETANGULO, forma: 'poligono' }, /linha, retângulo ou elipse/],
    [{ ...RETANGULO, inicio: { x: 0, y: 0, pressure: 1 } }, /coordenadas/],
    [{ ...RETANGULO, inicio: { x: 1001, y: 0 } }, /coordenadas/],
    [{ ...RETANGULO, inicio: { x: 9.9, y: 0 } }, /coordenadas/],
    [{ ...RETANGULO, cor: '#abc' }, /#RRGGBB/],
    [{ ...RETANGULO, espessura: 32.1 }, /1 a 32/],
    [{ ...RETANGULO, preenchida: 'sim' }, /preenchida/],
    [{ ...TRACO, rotulo: 'https://example.com' }, /sem links/],
    [{ ...TRACO, rotulo: 'www.example.com' }, /sem links/],
    [{ ...TRACO, rotulo: ' ' }, /rótulo/],
    [{ ...TRACO, simetria: true }, /não permitidos/],
    [{ ...TRACO, pontos: [] }, /1 a 64 pontos/],
    [{ ...TRACO, pontos: Array(65).fill({ x: 0, y: 0 }) }, /1 a 64 pontos/],
  ])('rejeita passo fora do contrato %#', (passo, mensagem) => {
    expect(() => validarPlanoDesenho(plano(TRACO, passo), PAPEL)).toThrow(/Passo 2/);
    expect(() => validarPlanoDesenho(plano(TRACO, passo), PAPEL)).toThrow(mensagem);
  });

  it('limita quantidade de passos e exige um envelope da versão 1', () => {
    const passos = Array(24).fill(TRACO);
    expect(validarPlanoDesenho(plano(...passos), PAPEL)).toHaveLength(24);
    expect(() => validarPlanoDesenho(plano(...passos, TRACO), PAPEL)).toThrow(/1 a 24 passos/);
    expect(() => validarPlanoDesenho(plano(), PAPEL)).toThrow(/1 a 24 passos/);
    expect(() => validarPlanoDesenho({ versao: 2, passos }, PAPEL)).toThrow(/versão 1/);
    expect(() =>
      validarPlanoDesenho({ versao: 1, passos, origem: 'https://example.com' }, PAPEL),
    ).toThrow(/versão 1/);
  });

  it('aceita 64 pontos e rejeita listas com lacunas ou propriedades fora do JSON', () => {
    const pontos = Array(64).fill(TRACO.pontos[0]);
    expect(validarPlanoDesenho(plano({ ...TRACO, pontos }), PAPEL)[0].comando).toMatchObject({
      pontos: Array(64).fill({ x: 512, y: 160 }),
    });
    expect(() => validarPlanoDesenho(plano({ ...TRACO, pontos: Array(64) }), PAPEL)).toThrow(
      /1 a 64 pontos/,
    );
    let iterou = false;
    const passos = Object.assign([TRACO], {
      [Symbol.iterator]() {
        iterou = true;
        return [TRACO][Symbol.iterator]();
      },
    });
    expect(() => validarPlanoDesenho({ versao: 1, passos }, PAPEL)).toThrow(/1 a 24 passos/);
    expect(iterou).toBe(false);
  });

  it('contabiliza a nova camada e os pixels anteriores e posteriores de cada passo', () => {
    const papel = { width: 4000, height: 4000 };
    expect(validarPlanoDesenho(PLANO_EXEMPLO, papel)).toHaveLength(10);
    expect(() => validarPlanoDesenho(plano(TRACO), { width: 8192, height: 4096 })).toThrow(
      /camada.*96 MiB/,
    );

    const meioPapel = { ...RETANGULO, fim: { x: 500, y: 500 } };
    expect(validarPlanoDesenho(plano(meioPapel), papel)).toHaveLength(1);
    expect(() => validarPlanoDesenho(plano(meioPapel, meioPapel), papel)).toThrow(
      /Passo 2.*96 MiB/,
    );

    const tracoAtravessado = { ...TRACO, pontos: [RETANGULO.inicio, RETANGULO.fim] };
    expect(() => validarPlanoDesenho(plano(tracoAtravessado), papel)).toThrow(/Passo 1.*96 MiB/);
  });
});
