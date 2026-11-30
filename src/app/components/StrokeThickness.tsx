import { useT } from '../../i18n';
import { useState } from 'react';
import { Icon } from './Primitives';
import type { DensidadeSpray } from '../../brushes/catalogo';
import { ESPESSURA_MAXIMA, useEditor } from '../store';
import './brush-controls.css';

const ESPESSURAS_PREDEFINIDAS = [1, 3, 5, 8] as const;
const ESPESSURAS_BORRACHA = [4, 8, 16, 32] as const;
const TAMANHOS_SPRAY = [
  { nome: 'pequeno', valor: 16 },
  { nome: 'médio', valor: 32 },
  { nome: 'grande', valor: 64 },
] as const;

export function StrokeThickness({ borracha = false }: { borracha?: boolean }) {
  const t = useT();
  const espessura = useEditor((estado) => (borracha ? estado.espessuraBorracha : estado.size));
  const set = useEditor((estado) => estado.set);
  const [rascunho, setRascunho] = useState<string | null>(null);
  const tamanhos = borracha ? ESPESSURAS_BORRACHA : ESPESSURAS_PREDEFINIDAS;
  const atualizar = (tamanho: number) =>
    set(borracha ? { espessuraBorracha: tamanho } : { size: tamanho });

  return (
    <div className="stroke-thickness">
      <div
        className="stroke-size-presets"
        role="group"
        aria-label={borracha ? t('Espessuras da borracha') : t('Espessuras clássicas')}
      >
        {tamanhos.map((tamanho) => (
          <button
            key={tamanho}
            type="button"
            className={espessura === tamanho ? 'selected' : ''}
            title={`${tamanho} px`}
            aria-label={t(
              borracha ? 'Borracha de {tamanho} px' : 'Usar espessura de {tamanho} px',
              { tamanho },
            )}
            aria-pressed={espessura === tamanho}
            onClick={() => atualizar(tamanho)}
          >
            <span
              style={{ height: borracha ? Math.min(14, tamanho / 2) : tamanho }}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
      <div className="stroke-size-linha">
        <label className="stroke-size-field">
          <input
            type="number"
            min={1}
            max={ESPESSURA_MAXIMA}
            step={1}
            inputMode="numeric"
            aria-label={borracha ? t('Espessura da borracha') : t('Espessura do traço')}
            value={rascunho ?? espessura}
            onFocus={(evento) => evento.currentTarget.select()}
            onChange={(evento) => {
              const valor = evento.currentTarget.value;
              const numero = Number(valor);
              setRascunho(valor);
              if (Number.isInteger(numero) && numero >= 1 && numero <= ESPESSURA_MAXIMA) {
                atualizar(numero);
              }
            }}
            onBlur={() => {
              if (rascunho) atualizar(Number(rascunho));
              setRascunho(null);
            }}
            onKeyDown={(evento) => {
              if (evento.key === 'Enter') evento.currentTarget.blur();
            }}
          />
          <span aria-hidden="true">px</span>
        </label>
        {!borracha && <AlternarFormasInteligentes />}
      </div>
    </div>
  );
}

/** No lápis e no pincel: liga e desliga as formas inteligentes direto no ribbon. */
function AlternarFormasInteligentes() {
  const t = useT();
  const ferramenta = useEditor((estado) => estado.tool);
  const ligadas = useEditor((estado) => estado.formasInteligentes);
  const set = useEditor((estado) => estado.set);
  if (ferramenta !== 'pencil' && ferramenta !== 'brush') return null;
  return (
    <button
      type="button"
      className={`formas-inteligentes-botao ${ligadas ? 'selected' : ''}`}
      aria-pressed={ligadas}
      aria-label={t('Formas inteligentes')}
      title={t('Formas inteligentes: termine o traço e segure parado para virar forma certinha')}
      onClick={() => set({ formasInteligentes: !ligadas })}
    >
      <Icon name="layer-shape" />
    </button>
  );
}

export function SprayControls() {
  const t = useT();
  const espessura = useEditor((estado) => estado.size);
  const densidade = useEditor((estado) => estado.densidadeSpray);
  const gotas = useEditor((estado) => estado.gotasSpray);
  const set = useEditor((estado) => estado.set);

  return (
    <div className="spray-controls">
      <div className="spray-size-presets" role="group" aria-label={t('Tamanhos do spray')}>
        {TAMANHOS_SPRAY.map(({ nome, valor }) => (
          <button
            type="button"
            key={valor}
            className={espessura === valor ? 'selected' : ''}
            title={t('Spray {nome} ({valor} px)', { nome: t(nome), valor })}
            aria-label={t('Spray {nome} ({valor} px)', { nome: t(nome), valor })}
            aria-pressed={espessura === valor}
            onClick={() => set({ size: valor })}
          >
            {t(nome).charAt(0).toUpperCase()}
          </button>
        ))}
      </div>
      <label className="spray-density">
        {t('Densidade')}
        <select
          aria-label={t('Densidade do spray')}
          value={densidade}
          onChange={(evento) => set({ densidadeSpray: evento.target.value as DensidadeSpray })}
        >
          <option value="baixa">{t('Baixa')}</option>
          <option value="media">{t('Média')}</option>
          <option value="alta">{t('Alta')}</option>
        </select>
      </label>
      <label className="spray-density">
        {t('Gotas')}
        <select
          aria-label={t('Gotas do spray')}
          title={t('Finas: 1 px, como no paint clássico. Médias: 2 px.')}
          value={gotas}
          onChange={(evento) => set({ gotasSpray: evento.target.value === '2' ? 2 : 1 })}
        >
          <option value="1">{t('Finas')}</option>
          <option value="2">{t('Médias')}</option>
        </select>
      </label>
    </div>
  );
}

/** Força do dedo (borrar), ao lado da galeria de pincéis. */
export function DedoControles() {
  const t = useT();
  const forca = useEditor((estado) => estado.forcaDedo);
  const set = useEditor((estado) => estado.set);
  return (
    <label className="dedo-controles" title={t('Quanto o dedo arrasta a cor')}>
      <span>{t('Força')}</span>
      <input
        type="range"
        min="5"
        max="100"
        step="5"
        value={forca}
        aria-label={t('Força do dedo')}
        onChange={(evento) => set({ forcaDedo: Number(evento.currentTarget.value) })}
      />
      <span aria-hidden="true">{forca}%</span>
    </label>
  );
}
