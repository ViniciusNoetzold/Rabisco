import type { Idioma } from './tipos';

const CHAVE_IDIOMA = 'rabisco-idioma';
const ouvintes = new Set<() => void>();

export function idiomaValido(valor: unknown): valor is Idioma {
  return valor === 'pt-BR' || valor === 'en' || valor === 'es';
}

function lerIdioma(): Idioma {
  try {
    const salvo = typeof localStorage === 'undefined' ? null : localStorage.getItem(CHAVE_IDIOMA);
    return idiomaValido(salvo) ? salvo : 'pt-BR';
  } catch {
    return 'pt-BR';
  }
}

let idioma = lerIdioma();

export const obterIdioma = () => idioma;
export function ouvirIdioma(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); };
}

export function definirIdioma(valor: Idioma) {
  if (!idiomaValido(valor)) return;
  if (typeof document !== 'undefined') document.documentElement.lang = valor;
  if (idioma === valor) return;
  idioma = valor;
  try { localStorage.setItem(CHAVE_IDIOMA, valor); } catch { /* Preferência funciona sem armazenamento. */ }
  ouvintes.forEach((ouvinte) => ouvinte());
}

if (typeof document !== 'undefined') document.documentElement.lang = idioma;
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (evento) => {
    if (evento.key !== CHAVE_IDIOMA && evento.key !== null) return;
    definirIdioma(lerIdioma());
  });
}
