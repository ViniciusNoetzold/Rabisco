export type Idioma = 'pt-BR' | 'en' | 'es';
export type Parametros = Record<string, string | number>;
export type Traducoes = Record<string, readonly [ingles: string, espanhol: string]>;
