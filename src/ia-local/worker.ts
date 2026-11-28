import type { SelecaoGeometrica } from '../document/selecao';
import type { PixelBuffer, Point } from '../layers/types';

export type OperacaoIALocal = 'fundo' | 'objeto' | 'ampliar' | 'selecao';

export const OPERACOES_IA_LOCAL: Record<OperacaoIALocal, string> = {
  fundo: 'Remover fundo',
  selecao: 'Seleção inteligente',
  objeto: 'Apagar objeto',
  ampliar: 'Ampliar 3×',
};

type Opcoes = {
  operacao: OperacaoIALocal;
  ponto?: Point;
  selecao: SelecaoGeometrica | null;
};

export type PedidoIALocal = Opcoes & { imagem: ImageBitmap };
export type ResultadoIALocal =
  | { tipo: 'imagem'; pixels: PixelBuffer }
  | { tipo: 'mascara'; mascara: Uint8Array };
export type RespostaIALocal =
  | ResultadoIALocal
  | { tipo: 'andamento'; mensagem: string }
  | { tipo: 'erro'; mensagem: string };

export async function processarIALocal(
  fonte: HTMLCanvasElement,
  opcoes: Opcoes,
  sinal: AbortSignal,
  mostrarAndamento: (mensagem: string) => void,
): Promise<ResultadoIALocal> {
  sinal.throwIfAborted();
  if (typeof Worker !== 'function' || typeof createImageBitmap !== 'function')
    throw new Error('Este navegador não oferece os recursos para executar a IA local.');
  const imagem = await createImageBitmap(fonte);
  let tarefa: Worker;
  try {
    sinal.throwIfAborted();
    tarefa = new Worker(new URL('./iaLocal.worker.ts', import.meta.url), { type: 'module' });
  } catch (erro) {
    imagem.close();
    throw erro;
  }

  return new Promise((resolver, rejeitar) => {
    function limpar() {
      sinal.removeEventListener('abort', cancelar);
      tarefa.terminate();
    }
    function cancelar() {
      limpar();
      rejeitar(sinal.reason);
    }
    sinal.addEventListener('abort', cancelar, { once: true });
    tarefa.onmessage = ({ data }: MessageEvent<RespostaIALocal>) => {
      if (data.tipo === 'andamento') {
        mostrarAndamento(data.mensagem);
        return;
      }
      limpar();
      if (data.tipo === 'erro') rejeitar(new Error(data.mensagem));
      else resolver(data);
    };
    tarefa.onerror = (evento) => {
      limpar();
      evento.preventDefault();
      rejeitar(new Error('Não foi possível iniciar o processamento local neste navegador.'));
    };
    try {
      const pedido: PedidoIALocal = { ...opcoes, imagem };
      tarefa.postMessage(pedido, [imagem]);
    } catch (erro) {
      imagem.close();
      limpar();
      rejeitar(erro);
    }
  });
}
