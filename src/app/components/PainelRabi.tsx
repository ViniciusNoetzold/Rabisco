import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { iniciarAutenticacaoOpenRouter } from '../../agente/autenticacao';
import { MODELO_DESENHO, MODELOS_DESENHO, type ModeloDesenho } from '../../agente/openrouter';
import type { DocumentInfo, EditorApi } from '../../canvas/editorTypes';
import type { ToolId } from '../../layers/types';
import {
  LIMITE_BYTES_IMAGEM_RABI,
  LIMITE_HISTORICO_RABI,
  LIMITE_PERGUNTA_RABI,
  LIMITE_TROCAS_RABI,
  pedirDicasRabi,
  type ConselhoRabi,
} from '../../rabi/cliente';
import { AJUDAS_RABI, LICOES_RABI } from '../../rabi/licoes';
import { toolRegistry } from '../../tools/toolRegistry';
import { useEditor } from '../store';
import { Icon } from './Primitives';
import './rabi.css';
import { t, useIdioma } from '../../i18n';

const ABAS = ['Lições', 'Perguntar', 'Ferramentas'] as const;
type AbaRabi = (typeof ABAS)[number];

interface Props {
  id: string;
  editor: RefObject<EditorApi | null>;
  info: DocumentInfo;
  chave: string;
  definirChave(chave: string): void;
  modalAberto: boolean;
  iniciarEmPerguntar: boolean;
  fechar(): void;
}

interface OrigemRabi {
  editor: EditorApi;
  contexto: string;
  revisao: number;
}

interface PreviaRabi {
  origem: OrigemRabi;
  imagem: string;
  largura: number;
  altura: number;
}

type TrocaRabi = ConselhoRabi & { pergunta: string; origem: OrigemRabi };

function mesmaOrigem(origem: OrigemRabi, atual: EditorApi | null) {
  return (
    origem.editor === atual &&
    atual.contextoIA() === origem.contexto &&
    atual.revisaoAtual() === origem.revisao
  );
}

function erroRabi(falha: unknown, mensagem: string) {
  return falha instanceof Error ? falha.message : mensagem;
}

function BotaoFerramenta({ ferramenta }: { ferramenta: ToolId }) {
  const { nome, icone } = toolRegistry[ferramenta];
  return (
    <button
      type="button"
      className="rabi-ferramenta"
      onClick={() => useEditor.getState().setTool(ferramenta)}
    >
      <Icon name={icone} />
      {t('Usar {ferramenta}', { ferramenta: t(nome) })}
    </button>
  );
}

function LicoesRabi({ aplicarGuia }: { aplicarGuia(guia: unknown): void }) {
  const [licao, definirLicao] = useState(LICOES_RABI[0]);
  const [indice, definirIndice] = useState(0);
  const [feitas, definirFeitas] = useState<Record<string, boolean>>({});
  const passo = licao.passos[indice];
  const idPasso = licao.id + '-' + indice;
  const totalFeitas = licao.passos.filter((_, i) => feitas[licao.id + '-' + i]).length;

  return (
    <div className="rabi-licao">
      <label>
        {t('Lição')}
        <select
          value={licao.id}
          onChange={(evento) => {
            const escolhida = LICOES_RABI.find(({ id }) => id === evento.target.value);
            if (!escolhida) return;
            definirLicao(escolhida);
            definirIndice(0);
          }}
        >
          {LICOES_RABI.map(({ id, titulo }) => (
            <option key={id} value={id}>
              {t(titulo)}
            </option>
          ))}
        </select>
      </label>
      <p>{t(licao.resumo)}</p>
      <button type="button" className="rabi-destaque" onClick={() => aplicarGuia(licao.guia)}>
        {t('Traçar por cima')}
      </button>
      <article className="rabi-etapa">
        <div className="rabi-etapa-contagem">
          <span>
            {t('Etapa {atual} de {total}', { atual: indice + 1, total: licao.passos.length })}
          </span>
          <span>{totalFeitas} concluídas</span>
        </div>
        <h3>{t(passo.titulo)}</h3>
        <p>{t(passo.texto)}</p>
        {passo.ferramenta && <BotaoFerramenta ferramenta={passo.ferramenta} />}
        <label className="rabi-feita">
          <input
            type="checkbox"
            checked={Boolean(feitas[idPasso])}
            onChange={(evento) => {
              const checked = evento.target.checked;
              definirFeitas((atuais) => ({ ...atuais, [idPasso]: checked }));
            }}
          />
          {t('Etapa concluída')}
        </label>
      </article>
      <div className="rabi-acoes">
        <button type="button" disabled={indice === 0} onClick={() => definirIndice(indice - 1)}>
          {t('Etapa anterior')}
        </button>
        <button
          type="button"
          disabled={indice === licao.passos.length - 1}
          onClick={() => definirIndice(indice + 1)}
        >
          {t('Próxima etapa')}
        </button>
      </div>
    </div>
  );
}

function FerramentasRabi() {
  return (
    <div className="rabi-ferramentas">
      {AJUDAS_RABI.map((ajuda) => (
        <details key={ajuda.id}>
          <summary>{t(ajuda.titulo)}</summary>
          <p>{t(ajuda.texto)}</p>
          {ajuda.ferramenta && <BotaoFerramenta ferramenta={ajuda.ferramenta} />}
        </details>
      ))}
    </div>
  );
}

function historicoRecente(conversa: readonly TrocaRabi[]) {
  const historico: { pergunta: string; resposta: string }[] = [];
  let tamanho = 0;
  for (const { pergunta, resposta } of conversa.slice(-LIMITE_TROCAS_RABI).reverse()) {
    tamanho += pergunta.length + resposta.length;
    if (tamanho > LIMITE_HISTORICO_RABI) break;
    historico.unshift({ pergunta, resposta });
  }
  return historico;
}

function prepararPrevia(tela: HTMLCanvasElement) {
  const original = tela.toDataURL('image/png');
  // O cliente aceita até 500 KiB de PNG antes de base64.
  const limite = Math.floor(LIMITE_BYTES_IMAGEM_RABI / 3) * 4;
  if (original.length - 'data:image/png;base64,'.length <= limite) {
    return { imagem: original, largura: tela.width, altura: tela.height };
  }
  const menor = document.createElement('canvas');
  const escala = 288 / Math.max(tela.width, tela.height);
  menor.width = Math.max(1, Math.round(tela.width * escala));
  menor.height = Math.max(1, Math.round(tela.height * escala));
  menor.getContext('2d')!.drawImage(tela, 0, 0, menor.width, menor.height);
  return { imagem: menor.toDataURL('image/png'), largura: menor.width, altura: menor.height };
}

interface ChatProps {
  editor: Props['editor'];
  info: DocumentInfo;
  chave: string;
  definirChave: Props['definirChave'];
  modalAberto: boolean;
  aplicarGuia(guia: unknown, origem: OrigemRabi): void;
}

function ChatRabi({ editor, info, chave, definirChave, modalAberto, aplicarGuia }: ChatProps) {
  const idEnvio = useId();
  const fimDaConversa = useRef<HTMLElement>(null);
  const [pergunta, definirPergunta] = useState('');
  const [modelo, definirModelo] = useState<ModeloDesenho>(MODELO_DESENHO);
  const [conversa, definirConversa] = useState<TrocaRabi[]>([]);
  const [previa, definirPrevia] = useState<PreviaRabi | null>(null);
  const [mensagem, definirMensagem] = useState('');
  const [pendente, definirPendente] = useState(false);
  const [conectando, definirConectando] = useState(false);
  const papelAnterior = useRef<Pick<OrigemRabi, 'editor' | 'contexto'> | null>(null);
  const pedido = useRef<{ controle: AbortController; origem: OrigemRabi } | null>(null);

  useLayoutEffect(
    () => () => {
      pedido.current?.controle.abort();
      pedido.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    const atual = editor.current;
    const anterior = papelAnterior.current;
    const contexto = atual?.contextoIA();
    if (atual && contexto) papelAnterior.current = { editor: atual, contexto };
    if (anterior && (atual !== anterior.editor || contexto !== anterior.contexto)) {
      pedido.current?.controle.abort();
      pedido.current = null;
      definirPendente(false);
      definirConversa([]);
      definirPergunta('');
      definirPrevia(null);
      definirMensagem('Conversa reiniciada para o novo papel.');
      return;
    }
    if (pedido.current && !mesmaOrigem(pedido.current.origem, atual)) {
      pedido.current.controle.abort();
      pedido.current = null;
      definirPendente(false);
      definirMensagem('O papel mudou. Envie a pergunta de novo.');
    }
    if (previa && !mesmaOrigem(previa.origem, atual)) {
      definirPrevia(null);
      definirMensagem('O papel mudou. Capture uma nova prévia para enviar a imagem.');
    }
  }, [editor, info.revisao, previa]);

  useLayoutEffect(() => {
    if (conversa.length) fimDaConversa.current?.scrollIntoView({ block: 'nearest' });
  }, [conversa.length]);

  async function conectar() {
    if (conectando || info.saving !== 'saved') return;
    definirConectando(true);
    definirMensagem('');
    try {
      await iniciarAutenticacaoOpenRouter('rabi');
    } catch (falha) {
      definirMensagem(erroRabi(falha, 'Não foi possível conectar ao OpenRouter.'));
      definirConectando(false);
    }
  }

  function olharPapel() {
    if (pendente || modalAberto) return;
    definirMensagem('');
    try {
      const atual = editor.current;
      const fonte = atual?.capturarPapelRabi();
      if (!atual || !fonte) throw new Error('Termine a edição atual antes de capturar a prévia.');
      definirPrevia({
        origem: { editor: atual, contexto: fonte.contexto, revisao: fonte.revisao },
        ...prepararPrevia(fonte.tela),
      });
    } catch (falha) {
      definirMensagem(erroRabi(falha, 'Não foi possível preparar a prévia do papel.'));
    }
  }

  async function enviar(incluirImagem: boolean) {
    const texto = pergunta.trim();
    const atual = editor.current;
    if (!texto || !chave.trim() || !atual || pedido.current || modalAberto || conectando) return;
    if (info.saving === 'loading' || info.revisao !== atual.revisaoAtual()) {
      definirMensagem('Aguarde o papel ficar pronto e envie a pergunta de novo.');
      return;
    }
    if (incluirImagem && (!previa || !mesmaOrigem(previa.origem, atual))) {
      definirPrevia(null);
      definirMensagem('O papel mudou. Capture uma nova prévia para enviar a imagem.');
      return;
    }
    const origem = { editor: atual, contexto: atual.contextoIA(), revisao: atual.revisaoAtual() };
    const requisicao = { origem, controle: new AbortController() };
    const anterior = papelAnterior.current;
    const historico =
      anterior?.editor === atual && anterior.contexto === origem.contexto
        ? historicoRecente(conversa)
        : [];
    pedido.current = requisicao;
    definirMensagem('');
    definirPendente(true);
    try {
      const conselho = await pedirDicasRabi(
        {
          pergunta: texto,
          chave,
          modelo,
          largura: info.width,
          altura: info.height,
          historico,
          imagem: incluirImagem ? previa?.imagem : undefined,
        },
        AbortSignal.any([requisicao.controle.signal, AbortSignal.timeout(60_000)]),
      );
      if (pedido.current !== requisicao) return;
      if (!mesmaOrigem(origem, editor.current)) {
        definirMensagem('O papel mudou. Envie a pergunta de novo.');
        return;
      }
      definirConversa((anterior) => [...anterior, { ...conselho, pergunta: texto, origem }]);
      definirPergunta('');
      definirPrevia(null);
    } catch (falha) {
      if (pedido.current === requisicao) {
        definirMensagem(erroRabi(falha, 'Não foi possível receber uma resposta do Rabi.'));
      }
    } finally {
      if (pedido.current === requisicao) {
        pedido.current = null;
        definirPendente(false);
      }
    }
  }

  return (
    <div className="rabi-chat">
      <div className="rabi-conversa">
        {conversa.map((troca, indice) => (
          <article key={indice} ref={indice === conversa.length - 1 ? fimDaConversa : undefined}>
            <p className="rabi-pergunta">
              <strong>{t('Você')}</strong>
              {troca.pergunta}
            </p>
            <p>
              <strong>{t('Rabi')}</strong>
              {troca.resposta}
            </p>
            {troca.dicas.length > 0 && (
              <ul>
                {troca.dicas.map((dica, i) => (
                  <li key={i}>{dica}</li>
                ))}
              </ul>
            )}
            {troca.guia && mesmaOrigem(troca.origem, editor.current) ? (
              <button
                type="button"
                className="rabi-destaque"
                onClick={() => aplicarGuia(troca.guia, troca.origem)}
              >
                {t('Adicionar guia')}
              </button>
            ) : troca.guia && indice === conversa.length - 1 ? (
              <small>
                {t('Esta guia se refere ao papel anterior à edição. Peça outra se precisar.')}
              </small>
            ) : null}
          </article>
        ))}
      </div>
      <form
        onSubmit={(evento) => {
          evento.preventDefault();
          if (!previa) void enviar(false);
        }}
        className="rabi-formulario"
      >
        <fieldset disabled={pendente || conectando || modalAberto}>
          <label>
            {t('Pergunta para o Rabi')}
            <textarea
              rows={3}
              value={pergunta}
              maxLength={LIMITE_PERGUNTA_RABI}
              onChange={(evento) => definirPergunta(evento.target.value)}
              required
            />
          </label>
          <label>
            {t('Modelo')}
            <select
              value={modelo}
              onChange={(evento) => definirModelo(evento.target.value as ModeloDesenho)}
            >
              {Object.entries(MODELOS_DESENHO).map(([id, rotulo]) => (
                <option key={id} value={id}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Chave OpenRouter')}
            <input
              type="password"
              value={chave}
              autoComplete="off"
              spellCheck={false}
              onChange={(evento) => definirChave(evento.target.value)}
            />
          </label>
          <div className="rabi-acoes">
            {chave ? (
              <button type="button" onClick={() => definirChave('')}>
                {t('Remover chave')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void conectar()}
                disabled={info.saving !== 'saved'}
              >
                {conectando ? t('Conectando…') : t('Conectar ao OpenRouter')}
              </button>
            )}
          </div>
          <small>
            {t(
              'A chave fica na memória desta aba e autoriza o pedido no OpenRouter. Conectar recarrega o editor.',
            )}
          </small>
          {previa ? (
            <figure className="rabi-previa">
              <img
                src={previa.imagem}
                alt={t('Prévia do papel para enviar com a pergunta')}
                width={previa.largura}
                height={previa.altura}
              />
              <figcaption>
                Prévia do papel inteiro, {previa.largura} × {previa.altura} px.
                <button type="button" onClick={() => definirPrevia(null)}>
                  {t('Remover imagem')}
                </button>
              </figcaption>
            </figure>
          ) : (
            <button type="button" className="rabi-ferramenta" onClick={olharPapel}>
              <Icon name="picture" />
              {t('Olhar meu desenho')}
            </button>
          )}
        </fieldset>
        <p className="rabi-aviso-envio" id={idEnvio}>
          {t('Envia a pergunta e o tamanho do papel ao OpenRouter e')}{' '}
          {modelo === MODELO_DESENHO
            ? t('ao provedor escolhido para o modelo gratuito.')
            : t('ao Google Gemini.')}
          {conversa.length > 0 && ` ${t('Inclui as mensagens recentes desta conversa.')}`}
          {previa && ` ${t('Inclui a imagem acima.')}`}
          {modelo !== MODELO_DESENHO && ` ${t('O pedido pode usar créditos.')}`}
        </p>
        <div className="rabi-acoes">
          {pendente ? (
            <button
              type="button"
              onClick={(evento) => {
                // A troca do botão de cancelar pelo de enviar acontece no mesmo clique.
                evento.preventDefault();
                pedido.current?.controle.abort();
                pedido.current = null;
                definirPendente(false);
                definirMensagem('Pergunta cancelada.');
              }}
            >
              {t('Cancelar pergunta')}
            </button>
          ) : (
            <button
              type={previa ? 'button' : 'submit'}
              onClick={previa ? () => void enviar(true) : undefined}
              className="rabi-destaque"
              aria-describedby={idEnvio}
              disabled={!chave.trim() || !pergunta.trim() || modalAberto || conectando}
            >
              {previa ? t('Enviar pergunta e imagem') : t('Enviar pergunta')}
            </button>
          )}
        </div>
        <p className="rabi-chat-mensagem" role="status">
          {pendente ? t('Rabi está preparando as dicas…') : mensagem}
        </p>
      </form>
    </div>
  );
}

export function PainelRabi({
  id,
  editor,
  info,
  chave,
  definirChave,
  modalAberto,
  iniciarEmPerguntar,
  fechar,
}: Props) {
  useIdioma();
  const idTitulo = useId();
  const regiao = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const botoes = useRef<(HTMLButtonElement | null)[]>([]);
  const [aba, definirAba] = useState<AbaRabi>(iniciarEmPerguntar ? 'Perguntar' : 'Lições');
  const [mensagem, definirMensagem] = useState('');

  useLayoutEffect(() => {
    const origem = document.activeElement;
    const painel = regiao.current;
    titulo.current?.focus();
    return () => {
      if (origem instanceof HTMLElement && painel?.contains(document.activeElement)) origem.focus();
    };
  }, []);

  function mostrarAba(indice: number, focar = false) {
    definirAba(ABAS[indice]);
    definirMensagem('');
    corpo.current?.scrollTo(0, 0);
    if (focar) botoes.current[indice]?.focus();
  }

  function aplicarGuia(guia: unknown, origem?: OrigemRabi) {
    try {
      const atual = editor.current;
      if (origem && !mesmaOrigem(origem, atual)) {
        definirMensagem('O papel mudou. Peça uma nova guia.');
        return;
      }
      if (!atual?.aplicarGuiaRabi(guia, origem)) {
        definirMensagem('Termine a edição atual antes de adicionar uma guia.');
        return;
      }
      definirMensagem('Guia adicionada. Desenhe na camada de prática acima dela.');
    } catch (falha) {
      definirMensagem(erroRabi(falha, 'Não foi possível adicionar a guia.'));
    }
  }

  return (
    <section ref={regiao} id={id} className="painel-rabi" aria-labelledby={idTitulo}>
      <header className="rabi-cabecalho">
        <h2 id={idTitulo} ref={titulo} tabIndex={-1}>
          <Icon name="information" /> Tutor Rabi
        </h2>
        <button type="button" aria-label={t('Fechar Tutor Rabi')} onClick={fechar}>
          ×
        </button>
      </header>
      <div className="rabi-abas" role="tablist" aria-label={t('Tutor Rabi')}>
        {ABAS.map((rotulo, i) => (
          <button
            key={rotulo}
            id={id + '-aba-' + i}
            type="button"
            role="tab"
            aria-selected={rotulo === aba}
            aria-controls={id + '-conteudo-' + i}
            tabIndex={rotulo === aba ? 0 : -1}
            ref={(botao) => {
              botoes.current[i] = botao;
            }}
            onClick={() => mostrarAba(i)}
            onKeyDown={(evento) => {
              const ultimo = ABAS.length - 1;
              const destinos = {
                ArrowLeft: i > 0 ? i - 1 : ultimo,
                ArrowRight: i < ultimo ? i + 1 : 0,
                Home: 0,
                End: ultimo,
              };
              if (!Object.hasOwn(destinos, evento.key)) return;
              evento.preventDefault();
              evento.stopPropagation();
              mostrarAba(destinos[evento.key as keyof typeof destinos], true);
            }}
          >
            {t(rotulo)}
          </button>
        ))}
      </div>
      <div ref={corpo} className="rabi-corpo">
        {ABAS.map((rotulo, i) => (
          <div
            key={rotulo}
            id={id + '-conteudo-' + i}
            role="tabpanel"
            aria-labelledby={id + '-aba-' + i}
            hidden={rotulo !== aba}
          >
            {i === 0 ? (
              <LicoesRabi aplicarGuia={aplicarGuia} />
            ) : i === 1 ? (
              <ChatRabi
                editor={editor}
                info={info}
                chave={chave}
                definirChave={definirChave}
                modalAberto={modalAberto}
                aplicarGuia={aplicarGuia}
              />
            ) : (
              <FerramentasRabi />
            )}
          </div>
        ))}
      </div>
      <p className="rabi-mensagem" role="status">
        {mensagem && t(mensagem)}
      </p>
    </section>
  );
}
