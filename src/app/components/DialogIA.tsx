import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { EditorApi } from '../../canvas/editorTypes';
import { LIMITE_PROMPT_IA, type MetadadosIA } from '../../document/metadadosIA';
import { ESTILOS_IA, montarPromptIA, type EstiloIA } from '../../ia/estilos';
import { processarPedidoIA, type AndamentoIA } from '../../ia/fila';
import { CHAVE_ANONIMA_HORDE, criarClienteHorde, type PedidoHorde } from '../../ia/horde';
import { gerarImagemNvidia } from '../../ia/nvidia';
import type { PixelBuffer } from '../../layers/types';
import './ia-dialog.css';
import { t, useIdioma } from '../../i18n';

const CHAVE_LOCAL = 'rabisco.ia.horde.chave';
const TAMANHOS = {
  quadrado: [512, 512],
  paisagem: [512, 384],
  retrato: [384, 512],
} as const;
const ROTULOS = {
  enviando: 'Enviando ao AI Horde…',
  esperando: 'Na fila do AI Horde…',
  processando: 'Gerando a imagem…',
  recebendo: 'Recebendo a imagem…',
};
const ROTULOS_PEDIDO = {
  preparando: 'Preparando o pedido…',
  cancelando: 'Cancelando o pedido…',
  nvidia: 'Gerando a imagem na NVIDIA…',
};
const CANCELAMENTO_NVIDIA =
  'Acompanhamento encerrado. A NVIDIA pode continuar processando o pedido.';
type ProvedorImagem = 'horde' | 'nvidia';

function lerChave(): string {
  try {
    return localStorage.getItem(CHAVE_LOCAL) ?? '';
  } catch {
    return '';
  }
}

async function codificarFonte(canvas: HTMLCanvasElement): Promise<string> {
  const imagem = await new Promise<Blob | null>((resolver) =>
    canvas.toBlob(resolver, 'image/webp', 0.9),
  );
  if (!imagem || imagem.type !== 'image/webp')
    throw new Error('Este navegador não conseguiu preparar uma imagem WebP para o AI Horde.');
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(String(leitor.result).split(',')[1]);
    leitor.onerror = () => rejeitar(new Error('Não foi possível preparar a imagem de referência.'));
    leitor.readAsDataURL(imagem);
  });
}

function mensagemDeErro(erro: unknown, provedor: ProvedorImagem = 'horde'): string {
  if (erro instanceof TypeError) {
    return provedor === 'nvidia'
      ? t('Não foi possível conectar à NVIDIA. Confira a conexão.')
      : t('Não foi possível conectar ao AI Horde. Confira a conexão.');
  }
  if (erro instanceof DOMException && erro.name === 'TimeoutError') {
    return provedor === 'nvidia'
      ? t('A NVIDIA demorou para responder. Tente novamente.')
      : t('O AI Horde demorou para responder. Tente de novo quando a conexão estiver estável.');
  }
  return erro instanceof Error ? erro.message : t('Não foi possível concluir o pedido.');
}

interface Props {
  aberto: boolean;
  editor: RefObject<EditorApi | null>;
  chaveNvidia: string;
  definirChaveNvidia(chave: string): void;
  fechar(): void;
  avisar(mensagem: string): void;
  definirOcupada(ocupada: boolean): void;
}

interface ImagemPronta {
  editor: EditorApi;
  contexto: string;
  pixels: PixelBuffer;
  imagem: Blob;
  origem: MetadadosIA;
}

export function DialogIA({
  aberto,
  editor,
  chaveNvidia,
  definirChaveNvidia,
  fechar,
  avisar,
  definirOcupada,
}: Props) {
  useIdioma();
  const titulo = useId();
  const ajudaEstilo = useId();
  const janela = useRef<HTMLDialogElement>(null);
  const previa = useRef<HTMLImageElement>(null);
  const pedidoAtual = useRef<AbortController | null>(null);
  const testeAtual = useRef<AbortController | null>(null);
  const [descricao, definirDescricao] = useState('');
  const [provedor, definirProvedor] = useState<ProvedorImagem>('horde');
  const [operacaoHorde, definirOperacaoHorde] = useState<MetadadosIA['operacao']>('gerar');
  const [estilos, definirEstilos] = useState<Record<MetadadosIA['operacao'], EstiloIA>>({
    gerar: 'ilustracao',
    editar: 'livre',
  });
  const [tamanho, definirTamanho] = useState<keyof typeof TAMANHOS>('quadrado');
  const [forca, definirForca] = useState(55);
  const [semente, definirSemente] = useState('');
  const [chave, definirChave] = useState(lerChave);
  const [guardar, definirGuardar] = useState(() => Boolean(chave));
  const [testando, definirTestando] = useState(false);
  const [mensagemChave, definirMensagemChave] = useState('');
  const [andamento, definirAndamento] = useState<AndamentoIA | keyof typeof ROTULOS_PEDIDO | null>(
    null,
  );
  const [mensagem, definirMensagem] = useState('');
  const [imagemPronta, definirImagemPronta] = useState<ImagemPronta | null>(null);
  const ocupado = andamento !== null;
  const nvidia = provedor === 'nvidia';
  const operacao = nvidia ? 'gerar' : operacaoHorde;
  const anonimo = !chave.trim() || chave.trim() === CHAVE_ANONIMA_HORDE;

  useLayoutEffect(() => {
    const dialogo = janela.current;
    if (!aberto || !dialogo) return;
    dialogo.showModal();
    return () => dialogo.close();
  }, [aberto]);

  useLayoutEffect(() => {
    const elemento = previa.current;
    if (!aberto || !elemento || !imagemPronta) return;
    const url = URL.createObjectURL(imagemPronta.imagem);
    elemento.src = url;
    return () => {
      elemento.removeAttribute('src');
      URL.revokeObjectURL(url);
    };
  }, [aberto, imagemPronta]);

  useEffect(
    () => () => {
      pedidoAtual.current?.abort();
      testeAtual.current?.abort();
    },
    [],
  );

  function atualizarChave(valor: string, lembrar: boolean) {
    definirChave(valor);
    definirGuardar(lembrar);
    definirMensagemChave('');
    try {
      if (lembrar && valor.trim()) localStorage.setItem(CHAVE_LOCAL, valor.trim());
      else localStorage.removeItem(CHAVE_LOCAL);
    } catch {
      definirGuardar(false);
      definirMensagemChave('O navegador deixou a chave disponível só nesta sessão.');
    }
  }

  async function testarChave() {
    if (!chave.trim() || testeAtual.current) return;
    const controle = new AbortController();
    testeAtual.current = controle;
    definirTestando(true);
    definirMensagemChave('Conferindo a chave no AI Horde…');
    try {
      const { usuario, kudos } = await criarClienteHorde(chave).testarChave(
        AbortSignal.any([controle.signal, AbortSignal.timeout(20_000)]),
      );
      const saldo = kudos === undefined ? '' : ` Saldo de ${kudos.toLocaleString('pt-BR')} kudos.`;
      definirMensagemChave(`Chave válida para ${usuario}.${saldo}`);
    } catch (erro) {
      if (!controle.signal.aborted) definirMensagemChave(mensagemDeErro(erro));
    } finally {
      testeAtual.current = null;
      definirTestando(false);
    }
  }

  async function enviar() {
    const destino = editor.current;
    if (
      !destino ||
      !descricao.trim() ||
      pedidoAtual.current ||
      imagemPronta ||
      (nvidia && !chaveNvidia.trim())
    )
      return;
    const controle = new AbortController();
    pedidoAtual.current = controle;
    definirOcupada(true);
    definirMensagem('');
    definirAndamento('preparando');
    try {
      const prompt = montarPromptIA(descricao, estilos[operacao]);
      const contexto = destino.contextoIA();
      let resultado: { imagem: Blob; modelo?: string; semente?: number };
      if (nvidia) {
        definirAndamento('nvidia');
        resultado = await gerarImagemNvidia(
          { prompt, chave: chaveNvidia, aspecto: '1:1' },
          AbortSignal.any([controle.signal, AbortSignal.timeout(90_000)]),
        );
      } else {
        const [width, height] = TAMANHOS[tamanho];
        const pedido: PedidoHorde = {
          prompt,
          width,
          height,
          seed: semente ? String(Number(semente)) : undefined,
        };
        if (operacao === 'editar') {
          const fonte = destino.prepararFonteIA(512);
          if (!fonte) throw new Error('Não foi possível preparar o papel ou a seleção.');
          pedido.source = { base64: await codificarFonte(fonte), denoising: forca / 100 };
        }
        const conclusao = await processarPedidoIA(
          criarClienteHorde(chave),
          pedido,
          controle.signal,
          definirAndamento,
        );
        if (conclusao.tipo === 'cancelado') {
          definirMensagem(
            conclusao.confirmado
              ? t('Pedido cancelado.')
              : t('Acompanhamento encerrado. O AI Horde pode continuar processando o pedido.'),
          );
          return;
        }
        const { imagem, modelo, seed } = conclusao.resultado;
        const sementeGerada = seed ? Number(seed) : NaN;
        resultado = {
          imagem,
          modelo,
          semente: Number.isSafeInteger(sementeGerada) ? sementeGerada : undefined,
        };
      }
      const { abrirImagem } = await import('../../io/imagens');
      const {
        width: largura,
        height: altura,
        pixels,
      } = await abrirImagem(
        new File([resultado.imagem], nvidia ? 'imagem-ia.jpg' : 'imagem-ia.webp', {
          type: resultado.imagem.type,
        }),
      );
      controle.signal.throwIfAborted();
      if (editor.current !== destino || destino.contextoIA() !== contexto) {
        const aviso = 'O desenho mudou desde o envio. A imagem do pedido ficou fora dele.';
        definirMensagem(aviso);
        avisar(aviso);
        return;
      }
      definirImagemPronta({
        editor: destino,
        contexto,
        pixels: { width: largura, height: altura, data: pixels },
        imagem: resultado.imagem,
        origem: {
          provedor: nvidia ? 'NVIDIA' : t('AI Horde'),
          prompt,
          semente: resultado.semente,
          modelo: resultado.modelo,
          operacao,
        },
      });
      definirMensagem('Imagem pronta para inserir.');
      if (!janela.current?.open) avisar('A imagem está pronta. Abra a aba IA para inserir.');
    } catch (erro) {
      if (pedidoAtual.current === controle) {
        definirMensagem(
          controle.signal.aborted ? t('Pedido cancelado.') : mensagemDeErro(erro, provedor),
        );
      }
    } finally {
      if (pedidoAtual.current === controle) {
        pedidoAtual.current = null;
        definirAndamento(null);
        definirOcupada(false);
      }
    }
  }

  function inserir() {
    if (!imagemPronta) return;
    const { editor: destino, contexto, pixels, origem } = imagemPronta;
    if (editor.current !== destino || destino.contextoIA() !== contexto) {
      definirImagemPronta(null);
      definirMensagem('O desenho mudou desde o envio. A imagem do pedido ficou fora dele.');
      return;
    }
    try {
      if (!destino.adicionarImagemIA(pixels, origem, contexto)) {
        definirMensagem('Termine a edição atual e tente inserir a imagem de novo.');
        return;
      }
      definirImagemPronta(null);
      definirMensagem('Imagem adicionada em uma nova camada.');
    } catch (erro) {
      definirMensagem(mensagemDeErro(erro, provedor));
    }
  }

  function cancelar() {
    const controle = pedidoAtual.current;
    if (!controle) return;
    controle.abort();
    if (nvidia) {
      pedidoAtual.current = null;
      definirAndamento(null);
      definirOcupada(false);
      definirMensagem(CANCELAMENTO_NVIDIA);
    } else {
      definirAndamento('cancelando');
    }
  }

  if (!aberto) return null;

  return (
    <dialog
      ref={janela}
      className="window glass app-dialog dialog-ia"
      aria-labelledby={titulo}
      onKeyDown={(evento) => evento.stopPropagation()}
      onCancel={(evento) => {
        evento.preventDefault();
        fechar();
      }}
    >
      <div className="title-bar">
        <div className="title-bar-text" id={titulo}>
          Gerar ou transformar com IA
        </div>
        <button
          type="button"
          className="dialog-close"
          aria-label={t('Fechar janela')}
          onClick={fechar}
        >
          ×
        </button>
      </div>
      <form
        className="window-body dialog-body corpo-ia"
        onSubmit={(evento) => {
          evento.preventDefault();
          void enviar();
        }}
      >
        <fieldset className="campos-ia" disabled={ocupado || Boolean(imagemPronta)}>
          <label>
            {t('Provedor')}
            <select
              value={provedor}
              disabled={testando}
              onChange={(evento) => {
                definirProvedor(evento.target.value as ProvedorImagem);
                definirMensagem('');
              }}
            >
              <option value="horde">{t('AI Horde')}</option>
              <option value="nvidia">NVIDIA</option>
            </select>
          </label>
          <label>
            {t('Modo')}
            <select
              value={operacao}
              disabled={nvidia}
              onChange={(evento) =>
                definirOperacaoHorde(evento.target.value as MetadadosIA['operacao'])
              }
            >
              <option value="gerar">{t('Gerar do texto')}</option>
              {!nvidia && <option value="editar">{t('Transformar desenho')}</option>}
            </select>
          </label>
          <label className="largura-ia">
            {t('Tamanho da imagem')}
            {nvidia ? (
              <input readOnly value="Quadrado · 1.024 × 1.024 px (1:1)" />
            ) : (
              <select
                value={tamanho}
                onChange={(evento) => definirTamanho(evento.target.value as keyof typeof TAMANHOS)}
              >
                <option value="quadrado">{t('Quadrado · 512 × 512')}</option>
                <option value="paisagem">{t('Paisagem · 512 × 384')}</option>
                <option value="retrato">{t('Retrato · 384 × 512')}</option>
              </select>
            )}
          </label>
          <label className="largura-ia">
            {t('Descrição')}
            <textarea
              value={descricao}
              onChange={(evento) => definirDescricao(evento.target.value)}
              rows={3}
              maxLength={LIMITE_PROMPT_IA}
              required
            />
          </label>
          <label>
            {t('Estilo')}
            <select
              value={estilos[operacao]}
              aria-describedby={ajudaEstilo}
              onChange={(evento) => {
                const estilo = evento.target.value as EstiloIA;
                definirEstilos((atuais) => ({ ...atuais, [operacao]: estilo }));
              }}
            >
              {Object.entries(ESTILOS_IA).map(([id, { rotulo }]) => (
                <option key={id} value={id}>
                  {rotulo}
                </option>
              ))}
            </select>
          </label>
          {operacao === 'editar' && (
            <label>
              {t('Força da transformação')}
              <input
                type="range"
                min={10}
                max={90}
                value={forca}
                aria-valuetext={`${forca}%`}
                onChange={(evento) => definirForca(Number(evento.target.value))}
              />
            </label>
          )}
          {!nvidia && (
            <label>
              {t('Semente (opcional)')}
              <input
                type="number"
                min={0}
                max={4294967295}
                step={1}
                value={semente}
                onChange={(evento) => definirSemente(evento.target.value)}
              />
            </label>
          )}
          <p className="largura-ia" id={ajudaEstilo}>
            {t(
              'O estilo acrescenta instruções à descrição enviada. Em Livre, vale só o que você escreveu.',
            )}
          </p>
        </fieldset>
        {nvidia ? (
          <div className="config-ia">
            <fieldset disabled={ocupado || Boolean(imagemPronta)}>
              <label>
                Chave NVIDIA
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={chaveNvidia}
                  onChange={(evento) => definirChaveNvidia(evento.target.value)}
                />
              </label>
              {chaveNvidia && (
                <button type="button" onClick={() => definirChaveNvidia('')}>
                  {t('Remover chave')}
                </button>
              )}
            </fieldset>
            <p>
              A chave fica na memória desta aba.{' '}
              <a
                href="https://build.nvidia.com/black-forest-labs/flux_1-schnell"
                target="_blank"
                rel="noreferrer"
              >
                Obter chave na NVIDIA
              </a>
            </p>
          </div>
        ) : (
          <details className="config-ia">
            <summary>{t('Configurar AI Horde')}</summary>
            <fieldset disabled={testando || ocupado || Boolean(imagemPronta)}>
              <label>
                {t('Chave de API (opcional)')}
                <input
                  type="password"
                  autoComplete="off"
                  value={chave}
                  onChange={(evento) => atualizarChave(evento.target.value, guardar)}
                />
              </label>
              <label className="guardar-chave-ia">
                <input
                  type="checkbox"
                  checked={guardar}
                  onChange={(evento) => atualizarChave(chave, evento.target.checked)}
                />
                {t('Guardar a chave neste navegador')}
              </label>
              <button type="button" onClick={() => void testarChave()} disabled={!chave.trim()}>
                {t('Testar chave')}
              </button>
            </fieldset>
            <p>
              <a href="https://aihorde.net/register" target="_blank" rel="noreferrer">
                {t('Obter uma chave no AI Horde')}
              </a>
            </p>
            {mensagemChave && <p role="status">{t(mensagemChave)}</p>}
          </details>
        )}
        <p className="envio-ia">
          {nvidia ? (
            t(
              'FLUX.1 Schnell gera uma imagem a partir da descrição e do estilo. Sua chave e o pedido passam pela Cloudflare para a NVIDIA. O uso segue os limites da sua conta na NVIDIA.',
            )
          ) : (
            <>
              {operacao === 'editar'
                ? t('Envia a descrição e uma cópia da seleção ou do papel visível ao AI Horde.')
                : t('Envia a descrição e as opções ao AI Horde.')}{' '}
              {t('O serviço usa computadores voluntários.')}
              {anonimo && ` ${t('A fila sem conta tem menor prioridade.')}`}
              {anonimo &&
                operacao === 'gerar' &&
                ` ${t('O provedor compartilha a imagem e a descrição das gerações anônimas por texto.')}`}{' '}
              <a href="https://aihorde.net/terms/" target="_blank" rel="noreferrer">
                {t('Termos do AI Horde')}
              </a>
            </>
          )}
        </p>
        {(andamento || mensagem) && (
          <div className="andamento-ia" role="status">
            {typeof andamento === 'string'
              ? t(ROTULOS_PEDIDO[andamento])
              : andamento
                ? t(ROTULOS[andamento.fase])
                : t(mensagem)}
            {typeof andamento === 'object' && andamento && (
              <>
                {andamento.posicao !== undefined &&
                  ` ${t('Posição aproximada {posicao}.', { posicao: andamento.posicao })}`}
                {andamento.segundos !== undefined &&
                  andamento.segundos > 0 &&
                  ` ${t('Estimativa de {segundos} segundos.', { segundos: Math.ceil(andamento.segundos) })}`}
                {andamento.semComputador && ` ${t('Aguardando um computador compatível.')}`}
                {andamento.avisos?.map((aviso) => <div key={aviso}>{t(aviso)}</div>)}
              </>
            )}
          </div>
        )}
        {imagemPronta && (
          <img
            ref={previa}
            alt={
              imagemPronta.origem.provedor === 'NVIDIA'
                ? t('Prévia do resultado da NVIDIA')
                : t('Prévia do resultado do AI Horde')
            }
            style={{ display: 'block', maxWidth: '100%', maxHeight: 160, margin: '0 auto' }}
          />
        )}
        <div className="dialog-actions">
          <button type="button" onClick={fechar}>
            {ocupado ? t('Continuar desenhando') : t('Fechar')}
          </button>
          {imagemPronta ? (
            <>
              <button
                type="button"
                onClick={() => {
                  definirImagemPronta(null);
                  definirMensagem('Imagem descartada.');
                }}
              >
                {t('Descartar imagem')}
              </button>
              <button type="button" className="primary-button" onClick={inserir}>
                {t('Inserir em nova camada')}
              </button>
            </>
          ) : ocupado ? (
            <button
              type="button"
              disabled={andamento === 'cancelando'}
              onClick={(evento) => {
                evento.preventDefault();
                cancelar();
              }}
            >
              {t('Cancelar pedido')}
            </button>
          ) : (
            <button
              type="submit"
              className="primary-button"
              disabled={!descricao.trim() || testando || (nvidia && !chaveNvidia.trim())}
            >
              {nvidia ? t('Enviar à NVIDIA') : t('Enviar ao AI Horde')}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
