import { acessibilidade } from './acessibilidade';
import { faixa } from './faixa';
import { nucleo } from './nucleo';
import { paineis } from './paineis';
import type { Traducoes } from './tipos';

/** Traduções para inglês e espanhol. Carregado só quando a pessoa escolhe outro idioma. */
export const catalogo: Traducoes = { ...nucleo, ...faixa, ...acessibilidade, ...paineis };
