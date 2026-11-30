import { definirIdioma, useIdioma, useT } from './index';
import type { Idioma } from './tipos';

export function SeletorIdioma() {
  const idioma = useIdioma();
  const t = useT();
  return (
    <label className="idioma-interface">
      {t('Idioma')}
      <select aria-label={t('Idioma')} value={idioma} onChange={(evento) => definirIdioma(evento.target.value as Idioma)}>
        <option value="pt-BR" lang="pt-BR">Português (Brasil)</option>
        <option value="en" lang="en">English</option>
        <option value="es" lang="es">Español</option>
      </select>
    </label>
  );
}
