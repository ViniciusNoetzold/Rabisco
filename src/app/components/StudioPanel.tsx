import type { RefObject } from 'react';
import type { DocumentInfo, EditorApi } from '../../canvas/CanvasSurface';
import { ESPESSURA_MAXIMA, useEditor } from '../store';
import { BrushStrokeSample } from './BrushStrokeSample';
import { Icon } from './Primitives';
import { CamadasPainel } from './CamadasPainel';
import { pontosDaCurva, type CurvaPressao } from '../../brushes/pressao';
import { formatarNumero, useT } from '../../i18n';

interface StudioPanelProps {
  info: DocumentInfo;
  editor: RefObject<EditorApi | null>;
  onHelp(): void;
  onEditarAscii(id: string): void;
}

export function StudioPanel({ info, editor, onHelp, onEditarAscii }: StudioPanelProps) {
  const state = useEditor();
  const t = useT();
  if (!state.sidebar) return null;
  return (
    <>
      <button
        type="button"
        className="studio-panel-fundo"
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => state.set({ sidebar: false })}
      />
      <aside
        className="studio-panel"
        aria-label={t('Painel do ateliê')}
        onKeyDown={(evento) => {
          // No celular o painel é uma gaveta sobre o papel: Esc fecha e devolve o espaço.
          if (evento.key !== 'Escape' || !matchMedia('(max-width: 780px)').matches) return;
          evento.stopPropagation();
          state.set({ sidebar: false });
          document.querySelector<HTMLElement>('.abrir-atelie')?.focus();
        }}
      >
        <div className="panel-heading">
          <span>{t('Meu ateliê')}</span>
          <button
            aria-label={t('Fechar painel do ateliê')}
            title={t('Fechar painel')}
            onClick={() => state.set({ sidebar: false })}
          >
            ×
          </button>
        </div>
        <section className="stroke-card">
          <div className="section-heading">
            {t('Seu traço')} <span>{state.tool === 'pencil' ? 1 : state.size} px</span>
          </div>
          <div className="stroke-preview">
            {state.tool === 'brush' ? (
              <BrushStrokeSample
                tipo={state.pincel}
                cor={state.color1}
                espessura={Math.min(state.size, 26)}
                largura={190}
                altura={65}
                pontosPorMarca={{ baixa: 4, media: 8, alta: 13 }[state.densidadeSpray]}
                rotulo={t('Prévia do traço')}
              />
            ) : (
              <svg viewBox="0 0 190 65" aria-label={t('Prévia do traço')}>
                <path
                  d="M12 46C35 49 37 12 61 20S87 60 111 36s35-29 65-12"
                  fill="none"
                  stroke={state.tool === 'eraser' ? '#b7c4d1' : state.color1}
                  strokeWidth={state.tool === 'pencil' ? 1 : Math.min(state.size, 22)}
                  strokeLinecap="round"
                />
              </svg>
            )}
          </div>
          <label className="thickness-range">
            <span>{t('Fino')}</span>
            <input
              type="range"
              min="1"
              max={ESPESSURA_MAXIMA}
              value={state.size}
              aria-label={t('Ajustar espessura')}
              onChange={(event) => state.set({ size: Number(event.target.value) })}
            />
            <span>{t('Grosso')}</span>
          </label>
          <div
            className="estabilizador-controles"
            role="group"
            aria-label={t('Estabilizador de traço')}
          >
            <label
              title={t(
                'Segura o tremor da mão: o pincel segue o ponteiro como se puxado por uma corda (Alt+[ / Alt+])',
              )}
            >
              <span>{t('Estabilizar')}</span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={state.estabilizar}
                aria-label={t('Estabilizar traço')}
                aria-valuetext={state.estabilizar ? `${state.estabilizar}` : t('desligado')}
                onChange={(event) => state.set({ estabilizar: Number(event.target.value) })}
              />
              <span className="estabilizador-valor" aria-hidden="true">
                {state.estabilizar || t('não')}
              </span>
            </label>
            <label title={t('Amortece ainda mais cada passo do pincel (curvas mais redondas)')}>
              <span>{t('Suavizar')}</span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={state.suavizar}
                disabled={!state.estabilizar}
                aria-label={t('Suavizar traço')}
                onChange={(event) => state.set({ suavizar: Number(event.target.value) })}
              />
              <span className="estabilizador-valor" aria-hidden="true">
                {state.suavizar}%
              </span>
            </label>
            <label className="estabilizador-alcancar">
              <input
                type="checkbox"
                checked={state.alcancarFim}
                disabled={!state.estabilizar}
                onChange={(event) => state.set({ alcancarFim: event.target.checked })}
              />
              {t('Terminar onde a mão parou')}
            </label>
          </div>
          <div className="pressao-controles" role="group" aria-label={t('Pressão dos pincéis')}>
            <label title={t('Como a força da caneta vira espessura e opacidade dos pincéis')}>
              <span>{t('Caneta')}</span>
              <select
                aria-label={t('Curva de pressão da caneta')}
                value={state.curvaPressao}
                onChange={(event) =>
                  state.set({ curvaPressao: event.target.value as CurvaPressao })
                }
              >
                <option value="suave">{t('Suave (toque leve já pinta)')}</option>
                <option value="linear">{t('Linear')}</option>
                <option value="firme">{t('Firme (aperte para engrossar)')}</option>
              </select>
              <svg className="curva-previa" viewBox="0 0 1 1" aria-hidden="true">
                <path d="M0 1 L1 0" className="curva-referencia" />
                <polyline
                  points={pontosDaCurva(state.curvaPressao)
                    .map(({ x, y }) => `${x},${1 - y}`)
                    .join(' ')}
                />
              </svg>
            </label>
            <label
              className="pressao-velocidade"
              title={t('No mouse e no toque: rápido afina, devagar engrossa')}
            >
              <input
                type="checkbox"
                checked={state.pressaoVelocidade}
                onChange={(event) => state.set({ pressaoVelocidade: event.target.checked })}
              />
              {t('Simular pressão pela velocidade')}
            </label>
            <label title={t('Pontas finas no começo e no fim de cada pincelada')}>
              <span>{t('Afinar pontas')}</span>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={state.afinar}
                aria-label={t('Afinar pontas')}
                onChange={(event) => state.set({ afinar: Number(event.target.value) })}
              />
              <span className="estabilizador-valor" aria-hidden="true">
                {state.afinar}%
              </span>
            </label>
          </div>
          <div className="pressao-controles" role="group" aria-label={t('Formas inteligentes')}>
            <label
              className="pressao-velocidade"
              title={t(
                'Termine um traço de lápis ou pincel e segure parado: ele vira linha, círculo, retângulo, triângulo, seta ou polígono',
              )}
            >
              <input
                type="checkbox"
                checked={state.formasInteligentes}
                onChange={(event) => state.set({ formasInteligentes: event.target.checked })}
              />
              {t('Formas inteligentes (segure no fim)')}
            </label>
            <label title={t('Quanto tempo segurar parado no fim do traço')}>
              <span>{t('Esperar')}</span>
              <input
                type="range"
                min="300"
                max="1500"
                step="100"
                value={state.esperaFormaInteligente}
                disabled={!state.formasInteligentes}
                aria-label={t('Tempo para virar forma')}
                onChange={(event) =>
                  state.set({ esperaFormaInteligente: Number(event.target.value) })
                }
              />
              <span className="estabilizador-valor" aria-hidden="true">
                {formatarNumero(state.esperaFormaInteligente / 1000)} s
              </span>
            </label>
          </div>
          <div className="current-color">
            <span style={{ background: state.color1 }} />
            <span>
              {t('Cor principal')} <strong>{state.color1.toUpperCase()}</strong>
            </span>
            <button
              onClick={state.swapColors}
              title={t('Trocar cores')}
              aria-label={t('Trocar cor principal e secundária')}
            >
              <Icon name="arrow-switch" />
            </button>
          </div>
        </section>
        <CamadasPainel info={info} editor={editor} onEditarAscii={onEditarAscii} />
        <section className="history-panel">
          <div className="section-heading">
            <span>
              <Icon name="clock-history" />
              {t('Histórico')}
            </span>
            <span>{info.history.length}</span>
          </div>
          <div className="history-list" aria-live="polite">
            <div
              className={`history-item initial-history ${!info.history.length ? 'current' : ''}`}
            >
              <Icon name="document" />
              <span>{t('Papel em branco')}</span>
            </div>
            {info.history.slice(-12).map((entry, index, entries) => (
              <div
                key={`${index}-${entry.label}`}
                className={`history-item ${index === entries.length - 1 ? 'current' : ''}`}
              >
                <Icon
                  name={
                    entry.label.includes('Borracha')
                      ? 'eraser'
                      : entry.label.includes('PNG')
                        ? 'folder-open'
                        : 'paint-brush'
                  }
                />
                <span>{t(entry.label)}</span>
                {index === entries.length - 1 && <span className="history-current-dot" />}
              </div>
            ))}
          </div>
          <div className="history-controls">
            <button disabled={!info.canUndo} onClick={() => editor.current?.undo()}>
              <Icon name="arrow-curve-180-left" />
              {t('Desfazer')}
            </button>
            <button disabled={!info.canRedo} onClick={() => editor.current?.redo()}>
              <Icon name="arrow-curve" />
              {t('Refazer')}
            </button>
          </div>
        </section>
        <div className="atelier-note">
          <svg viewBox="0 0 70 60" aria-hidden="true">
            <path
              d="M15 37c2-19 24-27 36-12 11 14-6 29-21 22-16-8-4-27 8-18"
              fill="none"
              stroke="#83acb9"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="m12 12 4 4m40 25 5 1M46 6l-1 6"
              stroke="#d4ac50"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <strong>{t('Começa com um rabisco.')}</strong>
          <p>
            {t('Não precisa ficar perfeito.')}
            <br />
            {t('Só precisa ser seu.')}
          </p>
          <button onClick={onHelp}>{t('Conheça os atalhos')}</button>
        </div>
        <div className="local-note">
          <span>⌂</span> {t('Seu desenho fica com você.')}
        </div>
      </aside>
    </>
  );
}
