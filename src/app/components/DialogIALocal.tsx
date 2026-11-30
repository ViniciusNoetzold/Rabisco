import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { EditorApi, FonteIALocal } from '../../canvas/editorTypes';
import { dimensoesValidas } from '../../document/dimensoes';
import { comoImageData } from '../../document/model';
import {
  OPERACOES_IA_LOCAL,
  processarIALocal,
  type OperacaoIALocal,
  type ResultadoIALocal,
} from '../../ia-local/worker';
import type { Point } from '../../layers/types';
import './ia-local-dialog.css';
import { t, useIdioma } from '../../i18n';

const INSTRUCOES: Record<OperacaoIALocal, string> = {
  fundo:
    'A prévia mostra o fundo transparente. Ao aplicar, a nova camada aparece e as originais ficam ocultas.',
  selecao:
    'Clique no objeto para selecioná-lo. Pelo teclado, use as setas e confirme o ponto com Enter.',
  objeto:
    'O preenchimento usa a seleção atual e o desenho ao redor. A nova camada conserva a imagem fora da seleção.',
  ampliar:
    'O modelo triplica a largura e a altura. Ao aplicar, o papel ganha o novo tamanho e recebe uma nova camada.',
};

interface Props {
  editor: RefObject<EditorApi | null>;
  fonte: FonteIALocal;
  operacao: OperacaoIALocal;
  fechar(): void;
}

export function DialogIALocal({ editor, fonte, operacao, fechar }: Props) {
  useIdioma();
  const titulo = useId();
  const janela = useRef<HTMLDialogElement>(null);
  const previa = useRef<HTMLCanvasElement>(null);
  const processo = useRef<AbortController | null>(null);
  const [andamento, definirAndamento] = useState('');
  const [mensagem, definirMensagem] = useState('');
  const [resultado, definirResultado] = useState<ResultadoIALocal | null>(null);
  const { width: largura, height: altura } = fonte.tela;
  const [ponto, definirPonto] = useState<Point | null>(null);
  const escala = Math.min(1, 570 / largura, 360 / altura);
  const larguraDaPrevia = Math.max(1, Math.round(largura * escala));
  const alturaDaPrevia = Math.max(1, Math.round(altura * escala));
  const limite = operacao === 'ampliar' && !dimensoesValidas(largura * 3, altura * 3);
  const faltaSelecao = operacao === 'objeto' && !fonte.selecao;
  const processando = Boolean(andamento);

  useLayoutEffect(() => {
    const dialogo = janela.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);

  useEffect(() => () => processo.current?.abort(), []);

  useEffect(() => {
    const tela = previa.current;
    const grafico = tela?.getContext('2d', { willReadFrequently: operacao === 'selecao' });
    if (!tela || !grafico) return;
    let ativa = true;
    grafico.clearRect(0, 0, tela.width, tela.height);
    if (resultado?.tipo === 'imagem') {
      void createImageBitmap(comoImageData(resultado.pixels), {
        resizeWidth: tela.width,
        resizeHeight: tela.height,
        resizeQuality: 'high',
      }).then(
        (imagem) => {
          if (ativa) grafico.drawImage(imagem, 0, 0);
          imagem.close();
        },
        () => {
          if (ativa)
            definirMensagem('O resultado está pronto. O navegador não conseguiu mostrar a prévia.');
        },
      );
    } else {
      grafico.drawImage(fonte.tela, 0, 0, tela.width, tela.height);
      if (resultado?.tipo === 'mascara') {
        const recorte = grafico.getImageData(0, 0, tela.width, tela.height);
        for (let y = 0; y < tela.height; y++) {
          const linha =
            Math.min(altura - 1, Math.floor(((y + 0.5) * altura) / tela.height)) * largura;
          for (let x = 0; x < tela.width; x++) {
            const coluna = Math.min(largura - 1, Math.floor(((x + 0.5) * largura) / tela.width));
            if (!resultado.mascara[linha + coluna]) continue;
            const i = 4 * (y * tela.width + x);
            recorte.data[i] = recorte.data[i] * 0.58 + 14;
            recorte.data[i + 1] = recorte.data[i + 1] * 0.58 + 64;
            recorte.data[i + 2] = recorte.data[i + 2] * 0.58 + 101;
            recorte.data[i + 3] = Math.max(recorte.data[i + 3], 150);
          }
        }
        grafico.putImageData(recorte, 0, 0);
      }
      if (ponto) {
        grafico.beginPath();
        grafico.arc(
          ((ponto.x + 0.5) * tela.width) / largura,
          ((ponto.y + 0.5) * tela.height) / altura,
          4,
          0,
          Math.PI * 2,
        );
        grafico.lineWidth = 3;
        grafico.strokeStyle = '#15364d';
        grafico.stroke();
        grafico.lineWidth = 1.5;
        grafico.strokeStyle = '#fff';
        grafico.stroke();
      }
    }
    return () => {
      ativa = false;
    };
  }, [resultado, fonte, ponto, largura, altura, operacao]);

  async function calcular(posicao?: Point) {
    if (processo.current || limite || faltaSelecao) return;
    const controle = new AbortController();
    processo.current = controle;
    definirResultado(null);
    definirMensagem('');
    definirAndamento('Preparando o papel…');
    try {
      const retorno = await processarIALocal(
        fonte.tela,
        { operacao, ponto: posicao, selecao: fonte.selecao },
        controle.signal,
        definirAndamento,
      );
      definirResultado(retorno);
      definirMensagem('Prévia pronta.');
    } catch (erro) {
      definirMensagem(
        controle.signal.aborted
          ? t('Processamento cancelado.')
          : erro instanceof Error
            ? erro.message
            : t('Não foi possível processar o desenho.'),
      );
    } finally {
      processo.current = null;
      definirAndamento('');
    }
  }

  function aplicar() {
    if (!resultado) return;
    try {
      const api = editor.current;
      const aplicado =
        resultado.tipo === 'mascara'
          ? api?.aplicarSelecaoIALocal(fonte, resultado.mascara)
          : operacao !== 'selecao' && api?.aplicarImagemIALocal(fonte, resultado.pixels, operacao);
      if (aplicado) fechar();
      else
        definirMensagem(
          resultado.tipo === 'mascara'
            ? t('Não foi possível selecionar este ponto. Tente clicar em outra parte do objeto.')
            : t(
                'Não foi possível aplicar a imagem. Reabra a ferramenta para trabalhar com o papel atual.',
              ),
        );
    } catch (erro) {
      definirMensagem(
        erro instanceof Error ? erro.message : t('Não foi possível aplicar o resultado.'),
      );
    }
  }

  return (
    <dialog
      ref={janela}
      className="window glass app-dialog dialog-ia-local"
      aria-labelledby={titulo}
      onKeyDown={(evento) => evento.stopPropagation()}
      onCancel={(evento) => {
        evento.preventDefault();
        fechar();
      }}
    >
      <div className="title-bar">
        <div className="title-bar-text" id={titulo}>
          {OPERACOES_IA_LOCAL[operacao]}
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
      <div className="window-body dialog-body corpo-ia-local">
        <p>{t(INSTRUCOES[operacao])}</p>
        <div className="quadro-ia-local">
          <canvas
            ref={previa}
            aria-label={t('Prévia do papel')}
            className={operacao === 'selecao' ? 'escolher-ponto-ia' : undefined}
            role={operacao === 'selecao' ? 'button' : 'img'}
            tabIndex={operacao === 'selecao' ? 0 : undefined}
            width={larguraDaPrevia}
            height={alturaDaPrevia}
            onClick={(evento) => {
              if (operacao !== 'selecao' || processando) return;
              const caixa = evento.currentTarget.getBoundingClientRect();
              const posicao = {
                x: Math.max(
                  0,
                  Math.min(
                    largura - 1,
                    Math.floor(((evento.clientX - caixa.left) * largura) / caixa.width),
                  ),
                ),
                y: Math.max(
                  0,
                  Math.min(
                    altura - 1,
                    Math.floor(((evento.clientY - caixa.top) * altura) / caixa.height),
                  ),
                ),
              };
              definirPonto(posicao);
              void calcular(posicao);
            }}
            onKeyDown={(evento) => {
              if (operacao !== 'selecao' || processando) return;
              const atual = ponto ?? { x: Math.floor(largura / 2), y: Math.floor(altura / 2) };
              if (evento.key === 'Enter' || evento.key === ' ') {
                evento.preventDefault();
                definirPonto(atual);
                void calcular(atual);
                return;
              }
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(evento.key)) return;
              evento.preventDefault();
              const passo = evento.shiftKey ? 1 : Math.max(1, Math.round(6 / escala));
              const dx =
                evento.key === 'ArrowLeft' ? -passo : evento.key === 'ArrowRight' ? passo : 0;
              const dy = evento.key === 'ArrowUp' ? -passo : evento.key === 'ArrowDown' ? passo : 0;
              definirPonto({
                x: Math.max(0, Math.min(largura - 1, atual.x + dx)),
                y: Math.max(0, Math.min(altura - 1, atual.y + dy)),
              });
            }}
          />
        </div>
        <div className="status-ia-local" role="status">
          {limite
            ? t('A ampliação 3× ultrapassa o limite de 8.192 px por lado ou 40 milhões de pixels.')
            : faltaSelecao
              ? t('Selecione o objeto no papel e reabra a ferramenta.')
              : t(andamento || mensagem)}
        </div>
        <div className="dialog-actions">
          <button type="button" onClick={fechar}>
            {t('Fechar')}
          </button>
          {processando ? (
            <button type="button" onClick={() => processo.current?.abort()}>
              {t('Cancelar processamento')}
            </button>
          ) : resultado ? (
            <button type="button" className="primary-button" onClick={aplicar}>
              {resultado.tipo === 'mascara' ? t('Aplicar seleção') : t('Aplicar em nova camada')}
            </button>
          ) : operacao !== 'selecao' ? (
            <button
              type="button"
              className="primary-button"
              disabled={limite || faltaSelecao}
              onClick={() => void calcular()}
            >
              {t('Processar no aparelho')}
            </button>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
