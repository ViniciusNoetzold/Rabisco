import { useInstalacaoRabisco } from '../../pwa/instalacao';
import type { RunAction } from './Primitives';
import './botao-instalar-rabisco.css';

export function BotaoInstalarRabisco({ run }: { run: RunAction }) {
  const { disponivel, instalando, instalar } = useInstalacaoRabisco();
  if (!disponivel) return null;

  return (
    <button
      type="button"
      className="botao-instalar-rabisco"
      aria-label="Instalar Rabisco"
      disabled={instalando}
      onClick={() => run(instalar)}
    >
      Instalar<span> Rabisco</span>
    </button>
  );
}
