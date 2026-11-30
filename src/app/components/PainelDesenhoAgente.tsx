import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { PLANO_EXEMPLO } from '../../agente/plano';
import type { EditorApi, SessaoDesenhoAgente } from '../../canvas/editorTypes';
import { Icon } from './Primitives';
import './painel-desenho.css';

const INTERVALO_ENTRE_ETAPAS = 420;
const ROTULOS_EXEMPLO = PLANO_EXEMPLO.passos.map(({ rotulo }) => rotulo);
const MENSAGENS = {
  executando: 'Desenhando…',
  pausada: 'Desenho pausado.',
  cancelada: 'Demonstração cancelada. As etapas já feitas ficam no papel.',
  interrompida: 'A edição atual mudou. Inicie de novo para desenhar no papel atual.',
  concluida: 'Desenho concluído. Use Desfazer para voltar uma etapa.',
};

interface Execucao {
  sessao: SessaoDesenhoAgente;
  feitas: number;
  estado: keyof typeof MENSAGENS;
}

interface Props {
  id: string;
  editor: RefObject<EditorApi | null>;
  modalAberto: boolean;
  fechar(): void;
}

export function PainelDesenhoAgente({ id, editor, modalAberto, fechar }: Props) {
  const idTitulo = useId();
  const painel = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const [execucao, definirExecucao] = useState<Execucao | null>(null);
  const [erro, definirErro] = useState('');
  const feitas = execucao?.feitas ?? 0;
  const rotulos = execucao?.sessao.rotulos ?? ROTULOS_EXEMPLO;
  const rodando = execucao?.estado === 'executando';
  const pausada = execucao?.estado === 'pausada';
  const proxima = rodando || pausada ? feitas : -1;

  useLayoutEffect(() => {
    const origem = document.activeElement;
    const regiao = painel.current;
    titulo.current?.focus();
    return () => {
      if (origem instanceof HTMLElement && regiao?.contains(document.activeElement)) origem.focus();
    };
  }, []);

  useLayoutEffect(() => {
    if (!execucao || execucao.estado !== 'executando') return;
    if (modalAberto) {
      definirExecucao({ ...execucao, estado: 'pausada' });
      return;
    }

    const espera = window.setTimeout(() => {
      try {
        if (!execucao.sessao.executarProximo()) {
          definirExecucao({ ...execucao, estado: 'interrompida' });
          return;
        }
        const feitas = execucao.feitas + 1;
        const estado = feitas >= execucao.sessao.rotulos.length ? 'concluida' : 'executando';
        definirExecucao({ ...execucao, feitas, estado });
      } catch (falha) {
        definirExecucao({ ...execucao, estado: 'interrompida' });
        definirErro(
          falha instanceof Error ? falha.message : 'Não foi possível desenhar esta etapa.',
        );
      }
    }, INTERVALO_ENTRE_ETAPAS);

    return () => window.clearTimeout(espera);
  }, [execucao, modalAberto]);

  useLayoutEffect(() => {
    if (proxima < 0) return;
    lista.current?.children[proxima]?.scrollIntoView({ block: 'nearest' });
  }, [proxima]);

  function iniciar() {
    definirErro('');
    try {
      const sessao = editor.current?.iniciarDesenhoAgente(PLANO_EXEMPLO);
      if (!sessao) throw new Error('Termine a edição atual antes de iniciar.');
      definirExecucao({ sessao, feitas: 0, estado: 'executando' });
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Não foi possível iniciar o desenho.');
    }
  }

  return (
    <section ref={painel} id={id} className="painel-desenho" aria-labelledby={idTitulo}>
      <header className="painel-desenho-cabecalho">
        <h2 id={idTitulo} ref={titulo} tabIndex={-1}>
          <Icon name="pencil" />
          Desenhe pra mim
        </h2>
        <button type="button" aria-label="Fechar Desenhe pra mim" onClick={fechar}>
          ×
        </button>
      </header>

      <div className="painel-desenho-resumo">
        <div>
          <strong>Casinha com sol</strong>
          <span>Demonstração local</span>
        </div>
        <progress aria-label="Progresso do desenho" value={feitas} max={rotulos.length} />
        <span>
          {feitas} de {rotulos.length} etapas
        </span>
      </div>

      <ol ref={lista} aria-label="Etapas do desenho" className="painel-desenho-etapas">
        {rotulos.map((rotulo, indice) => (
          <li
            key={`${indice}-${rotulo}`}
            aria-current={indice === proxima ? 'step' : undefined}
            data-feita={indice < feitas ? '' : undefined}
          >
            {rotulo}
            {indice < feitas && <span className="visually-hidden"> (concluída)</span>}
          </li>
        ))}
      </ol>

      <footer className="painel-desenho-rodape">
        <p role="status">
          {erro || (execucao ? MENSAGENS[execucao.estado] : 'O desenho ganha uma camada própria.')}
        </p>
        <div className="painel-desenho-acoes">
          {execucao && (rodando || pausada) ? (
            <>
              <button
                type="button"
                onClick={() =>
                  definirExecucao({ ...execucao, estado: rodando ? 'pausada' : 'executando' })
                }
              >
                {rodando ? 'Pausar' : 'Continuar'}
              </button>
              <button
                type="button"
                onClick={() => definirExecucao({ ...execucao, estado: 'cancelada' })}
              >
                Cancelar
              </button>
            </>
          ) : (
            <button type="button" onClick={iniciar}>
              {execucao ? 'Iniciar de novo' : 'Iniciar demonstração'}
            </button>
          )}
        </div>
      </footer>
    </section>
  );
}
