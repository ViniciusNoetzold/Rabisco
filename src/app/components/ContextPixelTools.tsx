import { useT } from '../../i18n';
import { useEditor } from '../store';
import { StrokeThickness } from './StrokeThickness';
import './pixel-tools.css';

function ControleTolerancia({ borracha = false }: { borracha?: boolean }) {
  const t = useT();
  const valor = useEditor((estado) => estado[borracha ? 'toleranciaBorracha' : 'toleranciaBalde']);
  const set = useEditor((estado) => estado.set);

  return (
    <label className="pixel-tools-tolerance">
      <span>{t('Tolerância')}</span>
      <output>{valor}%</output>
      <input
        type="range"
        min={0}
        max={100}
        value={valor}
        aria-label={borracha ? t('Tolerância da borracha de cor') : t('Tolerância do balde')}
        aria-valuetext={`${valor}%`}
        title={borracha ? t('Tolerância da borracha de cor (botão direito)') : undefined}
        onChange={(evento) =>
          set({
            [borracha ? 'toleranciaBorracha' : 'toleranciaBalde']: Number(
              evento.currentTarget.value,
            ),
          })
        }
      />
    </label>
  );
}

export function ControlesDeBorracha() {
  return (
    <div className="pixel-tool-options pixel-eraser-options">
      <StrokeThickness borracha />
      <ControleTolerancia borracha />
    </div>
  );
}

export function ControlesDeBalde() {
  const t = useT();
  const preenchimentoGlobal = useEditor((estado) => estado.preenchimentoGlobal);
  const amostrarTudo = useEditor((estado) => estado.amostrarTudo);
  const set = useEditor((estado) => estado.set);

  return (
    <div className="pixel-tool-options">
      <ControleTolerancia />
      <label className="pixel-tools-global">
        <input
          type="checkbox"
          checked={preenchimentoGlobal}
          onChange={(evento) => set({ preenchimentoGlobal: evento.currentTarget.checked })}
        />
        {t('Preencher cor em toda a imagem')}
      </label>
      <label
        className="pixel-tools-global"
        title={t('Decide a área pelo que se vê; pinta só na camada ativa')}
      >
        <input
          type="checkbox"
          checked={amostrarTudo}
          onChange={(evento) => set({ amostrarTudo: evento.currentTarget.checked })}
        />
        {t('Amostrar todas as camadas')}
      </label>
    </div>
  );
}

/** Alterna entre o balde (F) e o gradiente (G), que dividem o mesmo grupo do ribbon. */
function TrocarBaldeGradiente() {
  const t = useT();
  const ferramenta = useEditor((estado) => estado.tool);
  const setTool = useEditor((estado) => estado.setTool);
  return (
    <div className="balde-gradiente" role="group" aria-label={t('Balde ou gradiente')}>
      {(
        [
          ['fill', 'Balde (F)'],
          ['gradient', 'Gradiente (G)'],
        ] as const
      ).map(([id, nome]) => (
        <button
          key={id}
          type="button"
          aria-pressed={ferramenta === id}
          className={ferramenta === id ? 'selected' : ''}
          onClick={() => setTool(id)}
        >
          {t(nome)}
        </button>
      ))}
    </div>
  );
}

/** Opções da varinha mágica: a tolerância e "toda a imagem" são as mesmas do balde. */
export function ControlesDeVarinha() {
  const t = useT();
  const global = useEditor((estado) => estado.preenchimentoGlobal);
  const set = useEditor((estado) => estado.set);
  return (
    <div className="pixel-tool-options">
      <ControleTolerancia />
      <label className="pixel-tools-global">
        <input
          type="checkbox"
          checked={global}
          onChange={(evento) => set({ preenchimentoGlobal: evento.currentTarget.checked })}
        />
        {t('Mesma cor em toda a imagem')}
      </label>
      <span className="varinha-dica">{t('Shift soma · Alt subtrai')}</span>
    </div>
  );
}

/** Opções do gradiente: linear ou radial, e até transparente. */
export function ControlesDeGradiente() {
  const t = useT();
  const forma = useEditor((estado) => estado.formaGradiente);
  const transparente = useEditor((estado) => estado.gradienteTransparente);
  const set = useEditor((estado) => estado.set);
  return (
    <div className="pixel-tool-options">
      <label className="gradiente-forma">
        <span>{t('Forma')}</span>
        <select
          aria-label={t('Forma do gradiente')}
          value={forma}
          onChange={(evento) =>
            set({ formaGradiente: evento.currentTarget.value as 'linear' | 'radial' })
          }
        >
          <option value="linear">{t('Linear')}</option>
          <option value="radial">{t('Radial')}</option>
        </select>
      </label>
      <label className="pixel-tools-global" title={t('A Cor 1 vai sumindo, sem usar a Cor 2')}>
        <input
          type="checkbox"
          checked={transparente}
          onChange={(evento) => set({ gradienteTransparente: evento.currentTarget.checked })}
        />
        {t('Até transparente')}
      </label>
      <TrocarBaldeGradiente />
    </div>
  );
}
