import { useId, useLayoutEffect, useRef, useState, type FormEvent, type RefObject } from 'react';
import { iniciarAutenticacaoOpenRouter } from '../../agente/autenticacao';
import {
  gerarPlanoDesenho,
  LIMITE_DESCRICAO_DESENHO,
  MODELO_DESENHO,
  MODELOS_DESENHO,
} from '../../agente/openrouter';
import { PLANO_EXEMPLO, validarPlanoDesenho } from '../../agente/plano';
import { MODELOS_EXTERNOS_DESENHO, type ProvedorDesenho } from '../../agente/provedores';
import type { DocumentInfo, EditorApi, SessaoDesenhoAgente } from '../../canvas/editorTypes';
import { Icon } from './Primitives';
import './painel-desenho.css';
import { t, useIdioma } from '../../i18n';

const INTERVALO_ENTRE_ETAPAS = 420;
const LIMITE_TEMPO_GERACAO = 60_000;
const ORIGEM_ALTERADA = 'O papel mudou. Gere outra sequência para o papel atual.';
const NOMES_PROVEDORES = { openrouter: 'OpenRouter', nvidia: 'NVIDIA', groq: 'Groq' };
const MODELOS_POR_PROVEDOR: Record<ProvedorDesenho, Readonly<Record<string, string>>> = {
  openrouter: MODELOS_DESENHO,
  ...MODELOS_EXTERNOS_DESENHO,
};
const LINKS_DE_CHAVE = {
  nvidia: 'https://build.nvidia.com/nvidia/nemotron-3.5-bolt-e4b',
  groq: 'https://console.groq.com/keys',
};
const MENSAGENS = {
  executando: 'Desenhando…',
  pausada: 'Desenho pausado.',
  cancelada: 'Desenho cancelado. As etapas já feitas ficam no papel.',
  interrompida: 'A edição atual mudou. Inicie de novo para desenhar no papel atual.',
  concluida: 'Desenho concluído. Use Desfazer para voltar uma etapa.',
};

interface Origem {
  editor: EditorApi;
  contexto: string;
  revisao: number;
  width: number;
  height: number;
}

interface Previa {
  origem: Origem;
  plano: unknown;
  anteriores: readonly unknown[];
  rotulos: string[];
}

export interface PlanoDesenhoAplicado {
  editor: EditorApi;
  contexto: string;
  revisao: number;
  camada: string;
  planos: readonly unknown[];
}

interface Execucao {
  origem: Origem;
  sessao: SessaoDesenhoAgente;
  planos: readonly unknown[];
  demo: boolean;
  feitas: number;
  estado: keyof typeof MENSAGENS;
}

interface Pedido {
  origem: Origem;
  cancelamento: AbortController;
}

interface Props {
  id: string;
  editor: RefObject<EditorApi | null>;
  info: DocumentInfo;
  chaves: Readonly<Record<ProvedorDesenho, string>>;
  definirChave(provedor: ProvedorDesenho, chave: string): void;
  ultimoPlano: RefObject<PlanoDesenhoAplicado | null>;
  modalAberto: boolean;
  fechar(): void;
}

function origemValida(origem: Origem, atual: EditorApi | null): boolean {
  return (
    atual === origem.editor &&
    atual.contextoIA() === origem.contexto &&
    atual.revisaoAtual() === origem.revisao
  );
}

export function PainelDesenhoAgente({
  id,
  editor,
  info,
  chaves,
  definirChave,
  ultimoPlano,
  modalAberto,
  fechar,
}: Props) {
  useIdioma();
  const idTitulo = useId();
  const idFormulario = useId();
  const idEnvio = useId();
  const painel = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const proximaSecao = useRef<HTMLHeadingElement>(null);
  const pedido = useRef<Pedido | null>(null);
  const [descricao, definirDescricao] = useState('');
  const [provedor, definirProvedor] = useState<ProvedorDesenho>('openrouter');
  const [modelosEscolhidos, definirModelos] = useState<Partial<Record<ProvedorDesenho, string>>>(
    {},
  );
  const [complementar, definirComplementar] = useState(false);
  const [autenticando, definirAutenticando] = useState(false);
  const [estadoGeracao, definirEstadoGeracao] = useState<'ociosa' | 'gerando' | 'cancelada'>(
    'ociosa',
  );
  const [previa, definirPrevia] = useState<Previa | null>(null);
  const [execucao, definirExecucao] = useState<Execucao | null>(null);
  const [erro, definirErro] = useState('');
  const feitas = execucao?.feitas ?? 0;
  const rotulos = execucao?.sessao.rotulos ?? previa?.rotulos ?? [];
  const rodando = execucao?.estado === 'executando';
  const pausada = execucao?.estado === 'pausada';
  const proxima = rodando || pausada ? feitas : -1;
  const gerando = estadoGeracao === 'gerando';
  const opcoesModelo = MODELOS_POR_PROVEDOR[provedor];
  const modelo = modelosEscolhidos[provedor] ?? Object.keys(opcoesModelo)[0];
  const chave = chaves[provedor];
  const nomeProvedor = NOMES_PROVEDORES[provedor];
  const gratuito = provedor === 'openrouter' && modelo === MODELO_DESENHO;
  const destinatario = {
    openrouter: gratuito
      ? t('O OpenRouter e o provedor escolhido por ele recebem')
      : t('O OpenRouter e o Google Gemini recebem'),
    nvidia: t('A NVIDIA recebe'),
    groq: t('A Groq recebe'),
  }[provedor];
  const condicaoDeUso = {
    openrouter: gratuito
      ? t('A geração é gratuita e está sujeita aos limites do OpenRouter.')
      : t('A geração pode usar seus créditos do OpenRouter.'),
    nvidia: t(
      'Sua chave e o pedido passam pela Cloudflare para a NVIDIA. O uso segue os limites da sua conta na NVIDIA.',
    ),
    groq: t('O plano gratuito da Groq tem limites de uso.'),
  }[provedor];
  const fase = execucao ? 'execucao' : previa ? 'previa' : 'descricao';
  const anterior = ultimoPlano.current;
  const podeComplementar =
    !!anterior &&
    anterior.editor === editor.current &&
    anterior.contexto === editor.current.contextoIA() &&
    anterior.revisao === info.revisao &&
    info.estrutura.camadas.some(({ id }) => id === anterior.camada);

  useLayoutEffect(() => {
    const origem = document.activeElement;
    const regiao = painel.current;
    titulo.current?.focus();
    return () => {
      if (origem instanceof HTMLElement && regiao?.contains(document.activeElement)) origem.focus();
    };
  }, []);

  useLayoutEffect(() => {
    return () => {
      pedido.current?.cancelamento.abort();
      pedido.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (pedido.current && !origemValida(pedido.current.origem, editor.current)) {
      pedido.current.cancelamento.abort();
      pedido.current = null;
      definirEstadoGeracao('ociosa');
      definirErro(ORIGEM_ALTERADA);
    }
    if (previa && !origemValida(previa.origem, editor.current)) {
      definirPrevia(null);
      definirErro(ORIGEM_ALTERADA);
    }
  }, [editor, info.revisao, previa]);

  useLayoutEffect(() => {
    corpo.current?.scrollTo(0, 0);
    (proximaSecao.current ?? titulo.current)?.focus({ preventScroll: true });
  }, [fase]);

  useLayoutEffect(() => {
    if (!execucao || execucao.estado !== 'executando') return;
    if (modalAberto) {
      definirExecucao({ ...execucao, estado: 'pausada' });
      return;
    }

    const espera = window.setTimeout(() => {
      try {
        if (editor.current !== execucao.origem.editor || !execucao.sessao.executarProximo()) {
          definirExecucao({ ...execucao, estado: 'interrompida' });
          return;
        }
        const feitas = execucao.feitas + 1;
        const concluiu = feitas === execucao.sessao.rotulos.length;
        if (concluiu) {
          ultimoPlano.current = {
            editor: execucao.origem.editor,
            contexto: execucao.origem.contexto,
            revisao: execucao.origem.editor.revisaoAtual(),
            camada: execucao.sessao.camada,
            planos: execucao.planos,
          };
        }
        definirExecucao({ ...execucao, feitas, estado: concluiu ? 'concluida' : 'executando' });
      } catch (falha) {
        definirExecucao({ ...execucao, estado: 'interrompida' });
        definirErro(
          falha instanceof Error ? falha.message : t('Não foi possível desenhar esta etapa.'),
        );
      }
    }, INTERVALO_ENTRE_ETAPAS);

    return () => window.clearTimeout(espera);
  }, [editor, execucao, modalAberto, ultimoPlano]);

  useLayoutEffect(() => {
    if (proxima < 0) return;
    lista.current?.children[proxima]?.scrollIntoView({ block: 'nearest' });
  }, [proxima]);

  function capturarOrigem(): Origem {
    const atual = editor.current;
    if (!atual || info.saving === 'loading' || atual.revisaoAtual() !== info.revisao) {
      throw new Error('Aguarde o papel ficar pronto e tente novamente.');
    }
    return {
      editor: atual,
      contexto: atual.contextoIA(),
      revisao: info.revisao,
      width: info.width,
      height: info.height,
    };
  }

  function cancelarPedido() {
    pedido.current?.cancelamento.abort();
    pedido.current = null;
    definirEstadoGeracao('cancelada');
  }

  function voltar(proximaComplementar?: boolean) {
    definirPrevia(null);
    definirExecucao(null);
    definirErro('');
    if (proximaComplementar !== undefined) {
      if (proximaComplementar) definirDescricao('');
      definirComplementar(proximaComplementar);
    }
  }

  async function conectar() {
    if (provedor !== 'openrouter' || info.saving !== 'saved') return;
    definirErro('');
    definirAutenticando(true);
    try {
      await iniciarAutenticacaoOpenRouter();
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : t('Conecte novamente ao OpenRouter.'));
      definirAutenticando(false);
    }
  }

  async function gerar(evento: FormEvent) {
    evento.preventDefault();
    if (
      pedido.current ||
      execucao ||
      previa ||
      modalAberto ||
      autenticando ||
      !chave.trim() ||
      !descricao.trim()
    ) {
      return;
    }
    definirErro('');
    let emAndamento: Pedido | null = null;
    try {
      const origem = capturarOrigem();
      if (complementar && anterior && !podeComplementar) {
        definirComplementar(false);
        throw new Error('O desenho mudou. Gere uma nova sequência.');
      }
      const anteriores = complementar && podeComplementar ? anterior.planos : undefined;
      emAndamento = { cancelamento: new AbortController(), origem };
      pedido.current = emAndamento;
      definirEstadoGeracao('gerando');
      const plano = await gerarPlanoDesenho(
        {
          chave: chave.trim(),
          descricao: descricao.trim(),
          largura: origem.width,
          altura: origem.height,
          anterior: anteriores,
          provedor,
          modelo,
        },
        AbortSignal.any([
          emAndamento.cancelamento.signal,
          AbortSignal.timeout(LIMITE_TEMPO_GERACAO),
        ]),
      );
      if (pedido.current !== emAndamento) return;
      if (!origemValida(origem, editor.current)) throw new Error(ORIGEM_ALTERADA);
      const passos = validarPlanoDesenho(plano, origem);
      definirPrevia({
        origem,
        plano,
        anteriores: anteriores ?? [],
        rotulos: passos.map(({ rotulo }) => rotulo),
      });
    } catch (falha) {
      if (pedido.current !== emAndamento) return;
      definirErro(
        falha instanceof Error ? falha.message : t('Não foi possível gerar a sequência.'),
      );
    } finally {
      if (pedido.current === emAndamento) {
        pedido.current = null;
        definirEstadoGeracao('ociosa');
      }
    }
  }

  function iniciar(demo: boolean) {
    definirErro('');
    definirEstadoGeracao('ociosa');
    try {
      const origem = demo ? capturarOrigem() : previa?.origem;
      const plano = demo ? PLANO_EXEMPLO : previa?.plano;
      if (!origem || !origemValida(origem, editor.current)) {
        definirPrevia(null);
        throw new Error(ORIGEM_ALTERADA);
      }
      const sessao = origem.editor.iniciarDesenhoAgente(plano);
      if (!sessao) throw new Error('Termine a edição atual antes de iniciar.');
      const planos = demo ? [plano] : [...(previa?.anteriores ?? []), plano];
      definirPrevia(null);
      definirExecucao({ origem, planos, sessao, demo, feitas: 0, estado: 'executando' });
    } catch (falha) {
      definirErro(
        falha instanceof Error ? falha.message : t('Não foi possível iniciar o desenho.'),
      );
    }
  }

  const aviso =
    erro ||
    (execucao
      ? t(MENSAGENS[execucao.estado])
      : {
          ociosa: '',
          gerando: t('Gerando sequência…'),
          cancelada: t('Geração cancelada.'),
        }[estadoGeracao]);

  return (
    <section ref={painel} id={id} className="painel-desenho" aria-labelledby={idTitulo}>
      <header className="painel-desenho-cabecalho">
        <h2 id={idTitulo} ref={titulo} tabIndex={-1}>
          <Icon name="pencil" />
          {t('Desenhe pra mim')}
        </h2>
        <button type="button" aria-label={t('Fechar Desenhe pra mim')} onClick={fechar}>
          ×
        </button>
      </header>

      <div className="painel-desenho-corpo" ref={corpo}>
        {fase === 'descricao' ? (
          <form id={idFormulario} className="painel-desenho-formulario" onSubmit={gerar}>
            <p className="painel-desenho-envio" id={idEnvio}>
              {destinatario} {t('a descrição, as dimensões do papel e as instruções de desenho.')}{' '}
              {complementar &&
                podeComplementar &&
                `${t('O envio inclui as sequências anteriores do desenho.')} `}
              {condicaoDeUso}
              {gratuito && (
                <small>
                  <a
                    href="https://openrouter.ai/docs/guides/routing/model-variants/free"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t('Como funciona a opção gratuita')}
                  </a>
                </small>
              )}
            </p>
            <fieldset disabled={gerando || autenticando}>
              <label>
                {t('Provedor')}
                <select
                  value={provedor}
                  onChange={(evento) => {
                    definirProvedor(evento.target.value as ProvedorDesenho);
                    definirErro('');
                    definirEstadoGeracao('ociosa');
                  }}
                >
                  {Object.entries(NOMES_PROVEDORES).map(([id, nome]) => (
                    <option key={id} value={id}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t('Modelo')}
                <select
                  value={modelo}
                  onChange={(evento) => {
                    const modelo = evento.target.value;
                    definirModelos((atuais) => ({ ...atuais, [provedor]: modelo }));
                  }}
                >
                  {Object.entries(opcoesModelo).map(([id, nome]) => (
                    <option key={id} value={id}>
                      {nome}
                    </option>
                  ))}
                </select>
              </label>
              {podeComplementar && (
                <label>
                  {t('Sequência')}
                  <select
                    value={complementar ? 'complementar' : 'nova'}
                    onChange={(evento) =>
                      definirComplementar(evento.target.value === 'complementar')
                    }
                  >
                    <option value="nova">{t('Nova sequência')}</option>
                    <option value="complementar">{t('Complementar sequência anterior')}</option>
                  </select>
                </label>
              )}
              <label>
                {complementar && podeComplementar
                  ? t('O que você quer acrescentar?')
                  : t('Descreva o desenho')}
                <textarea
                  rows={3}
                  value={descricao}
                  maxLength={LIMITE_DESCRICAO_DESENHO}
                  placeholder={
                    complementar && podeComplementar
                      ? t('Um caminho até a porta')
                      : t('Uma casinha com um jardim')
                  }
                  onChange={(evento) => definirDescricao(evento.target.value)}
                  required
                />
              </label>
              <div className="painel-desenho-credencial">
                <label>
                  Chave {nomeProvedor}
                  <input
                    type="password"
                    value={chave}
                    onChange={(evento) => definirChave(provedor, evento.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                {chave && (
                  <button type="button" onClick={() => definirChave(provedor, '')}>
                    {t('Remover chave')}
                  </button>
                )}
                {!chave && provedor === 'openrouter' && (
                  <button type="button" onClick={conectar} disabled={info.saving !== 'saved'}>
                    {autenticando ? t('Conectando…') : t('Conectar ao OpenRouter')}
                  </button>
                )}
                {!chave && provedor !== 'openrouter' && (
                  <a href={LINKS_DE_CHAVE[provedor]} target="_blank" rel="noreferrer">
                    Obter chave {nomeProvedor}
                  </a>
                )}
                <small>{t('A chave fica na memória desta aba.')}</small>
                {!chave && provedor === 'openrouter' && (
                  <small>
                    {info.saving === 'error'
                      ? t(
                          'A recuperação local está indisponível. Use uma chave para conectar sem sair do editor.',
                        )
                      : info.saving === 'saved'
                        ? t('A autorização reabre o editor com o desenho da recuperação local.')
                        : t('Aguarde o desenho ser salvo para autorizar pelo OpenRouter.')}
                  </small>
                )}
              </div>
            </fieldset>
          </form>
        ) : (
          <>
            <div className="painel-desenho-resumo">
              <h3 ref={proximaSecao} tabIndex={-1}>
                {execucao?.demo
                  ? t('Casinha com sol')
                  : fase === 'previa'
                    ? t('Sequência proposta')
                    : t('Sequência de desenho')}
              </h3>
              {execucao ? (
                <>
                  <progress
                    aria-label={t('Progresso do desenho')}
                    value={feitas}
                    max={rotulos.length}
                  />
                  <span>{t('{feitas} de {total} etapas', { feitas, total: rotulos.length })}</span>
                </>
              ) : (
                <p>
                  {rotulos.length === 1
                    ? t('1 etapa. O desenho ganha uma camada própria.')
                    : t('{total} etapas. O desenho ganha uma camada própria.', {
                        total: rotulos.length,
                      })}
                </p>
              )}
            </div>
            <ol ref={lista} aria-label={t('Etapas do desenho')} className="painel-desenho-etapas">
              {rotulos.map((rotulo, indice) => (
                <li
                  key={`${indice}-${rotulo}`}
                  aria-current={indice === proxima ? 'step' : undefined}
                  data-feita={indice < feitas ? '' : undefined}
                >
                  {rotulo}
                  {indice < feitas && <span className="visually-hidden"> {t('(concluída)')}</span>}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      <footer className="painel-desenho-rodape">
        <p role="status" data-erro={erro ? '' : undefined}>
          {aviso && t(aviso)}
        </p>
        <div className="painel-desenho-acoes">
          {fase === 'descricao' &&
            (gerando ? (
              <button
                type="button"
                onClick={(evento) => {
                  evento.preventDefault();
                  cancelarPedido();
                }}
              >
                {t('Cancelar geração')}
              </button>
            ) : (
              <>
                <button
                  type="submit"
                  form={idFormulario}
                  aria-describedby={idEnvio}
                  disabled={modalAberto || autenticando || !descricao.trim() || !chave.trim()}
                >
                  {t('Enviar e gerar sequência')}
                </button>
                <button
                  type="button"
                  disabled={modalAberto || autenticando}
                  onClick={() => iniciar(true)}
                >
                  {t('Iniciar demonstração')}
                </button>
              </>
            ))}
          {previa && (
            <>
              <button type="button" onClick={() => iniciar(false)} disabled={modalAberto}>
                {t('Aplicar sequência')}
              </button>
              <button type="button" onClick={() => voltar()}>
                {t('Voltar à descrição')}
              </button>
            </>
          )}
          {execucao && (rodando || pausada) && (
            <>
              <button
                type="button"
                disabled={modalAberto}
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
                {t('Cancelar')}
              </button>
            </>
          )}
          {execucao && !rodando && !pausada && (
            <>
              {execucao.demo && (
                <button type="button" disabled={modalAberto} onClick={() => iniciar(true)}>
                  {t('Iniciar de novo')}
                </button>
              )}
              <button type="button" onClick={() => voltar(false)}>
                {t('Voltar à descrição')}
              </button>
              {execucao.estado === 'concluida' && podeComplementar && (
                <button type="button" onClick={() => voltar(true)}>
                  {t('Complementar desenho')}
                </button>
              )}
            </>
          )}
        </div>
      </footer>
    </section>
  );
}
