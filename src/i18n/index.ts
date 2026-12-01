import { useSyncExternalStore } from 'react';
import { obterIdioma, ouvirIdioma } from './idioma';
import { traduzir } from './traducao';
import type { Idioma, Parametros, Traducoes } from './tipos';

export { definirIdioma, obterIdioma } from './idioma';
export type { Idioma, Traducoes } from './tipos';

// O português é o texto-fonte: o catálogo de inglês e espanhol só é baixado quando outro
// idioma está em uso, para não pesar no primeiro carregamento.
let catalogo: Traducoes = {};
let carregado = false;
let carregando: Promise<void> | null = null;
const ouvintes = new Set<() => void>();

function carregarCatalogo(): Promise<void> {
  carregando ??= import('./catalogo').then(
    (modulo) => {
      catalogo = modulo.catalogo;
      carregado = true;
      ouvintes.forEach((ouvinte) => ouvinte());
    },
    (erro: unknown) => {
      // Sem rede e sem cache, a interface segue em português; uma nova troca tenta de novo.
      carregando = null;
      console.warn('Rabisco: catálogo de idiomas indisponível.', erro);
    },
  );
  return carregando;
}

/** Garante as traduções do idioma salvo antes de desenhar a interface. */
export function prepararIdioma(): Promise<void> {
  return obterIdioma() === 'pt-BR' || carregado ? Promise.resolve() : carregarCatalogo();
}

ouvirIdioma(() => {
  if (obterIdioma() !== 'pt-BR' && !carregado) void carregarCatalogo();
});

function ouvir(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const parar = ouvirIdioma(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
    parar();
  };
}

const versao = () => `${obterIdioma()}:${carregado ? 1 : 0}`;

export function t(mensagem: string, parametros?: Parametros) {
  return traduzir(mensagem, obterIdioma(), catalogo, parametros);
}

export function useIdioma(): Idioma {
  useSyncExternalStore(ouvir, versao, () => 'pt-BR:0');
  return obterIdioma();
}

export function useT() {
  useIdioma();
  return t;
}

export function formatarNumero(valor: number, opcoes?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(obterIdioma(), opcoes).format(valor);
}
