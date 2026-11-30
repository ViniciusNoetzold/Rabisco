import { useSyncExternalStore } from 'react';
import { obterIdioma, ouvirIdioma } from './idioma';
import { traduzir } from './traducao';
import { nucleo } from './nucleo';
import { faixa } from './faixa';
import { acessibilidade } from './acessibilidade';
import { paineis } from './paineis';
import type { Parametros } from './tipos';

const catalogo = { ...nucleo, ...faixa, ...acessibilidade, ...paineis };
export { definirIdioma, obterIdioma } from './idioma';
export type { Idioma, Traducoes } from './tipos';

export function t(mensagem: string, parametros?: Parametros) {
  return traduzir(mensagem, obterIdioma(), catalogo, parametros);
}

export function useIdioma() {
  return useSyncExternalStore(ouvirIdioma, obterIdioma, () => 'pt-BR' as const);
}

export function useT() {
  useIdioma();
  return t;
}

export function formatarNumero(valor: number, opcoes?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat(obterIdioma(), opcoes).format(valor);
}
