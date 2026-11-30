import { useT } from '../../i18n';
import { useInstalacaoRabisco } from '../../pwa/instalacao';
import type { RunAction } from './Primitives';
import './botao-instalar-rabisco.css';

export function BotaoInstalarRabisco({ run }: { run: RunAction }) {
  const t = useT();
  const { disponivel, instalando, instalar } = useInstalacaoRabisco();
  if (!disponivel) return null;

  return (
    <button
      type="button"
      className="botao-instalar-rabisco"
      aria-label={t('Instalar Rabisco')}
      disabled={instalando}
      onClick={() => run(instalar)}
    >
      {t('Instalar')}
      <span> Rabisco</span>
    </button>
  );
}
