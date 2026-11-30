import type { Idioma, Parametros, Traducoes } from './tipos';

export function traduzir(mensagem: string, idioma: Idioma, catalogo: Traducoes, parametros?: Parametros): string {
  const par = Object.prototype.hasOwnProperty.call(catalogo, mensagem) ? catalogo[mensagem] : undefined;
  const texto = idioma === 'pt-BR' || !par ? mensagem : par[idioma === 'en' ? 0 : 1];
  return texto.replace(/\{(\w+)\}/g, (original, chave: string) =>
    parametros && Object.prototype.hasOwnProperty.call(parametros, chave) ? String(parametros[chave]) : original,
  );
}
