import { useT } from '../i18n';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { teclaDeGiro } from '../canvas/vista';
import { alternarEspelhoDaVista, girarVistaPara } from './components/VistaControles';
import { alternarSimetria } from './components/SimetriaControles';
import { CanvasSurface, type EditorApi } from '../canvas/CanvasSurface';
import type { DadosFormaPropria, FormaPropria } from '../shapes/presets';
// O banco local (Dexie) carrega depois da primeira pintura da janela.
const armazenamentoDeFormas = () => import('../storage/formas');
import { useEditor } from './store';
import type { PixelBuffer, Point } from '../layers/types';
import { imagemDaTransferencia, lerImagemClipboard } from '../io/clipboard';
import { TIPOS_ABRIR, TIPOS_IMAGEM } from '../io/formatosImagem';
import { dimensoesValidas } from '../document/dimensoes';
import { toolRegistry } from '../tools/toolRegistry';
import { CarregandoDiscreto, Icon } from './components/Primitives';
import { initialInfo } from './components/editorUi';
import { EditorChrome, ToolHint } from './components/EditorChrome';
import { Ribbon } from './components/Ribbon';
import { StudioPanel } from './components/StudioPanel';
import { EditorStatus, type CursorStatusApi } from './components/EditorStatus';
import type { EditorDialogKind } from './components/EditorDialogs';
import type { ReferenciaEditorForma } from './components/CustomShapeEditor';
import { useTelaInteira } from './useTelaInteira';
import { nivelSeguinte } from '../canvas/zoom';
import { novoId } from '../document/camadas';
import type { IdFiltro } from '../filtros/registro';
import type { FonteAscii, FonteIALocal } from '../canvas/editorTypes';
import type { ArteAscii } from '../estilos/ascii';
import { FiltroDialog } from './components/FiltroDialog';
import type { OperacaoIALocal } from '../ia-local/worker';
import type { PlanoDesenhoAplicado } from './components/PainelDesenhoAgente';
import { registrarPwaRabisco } from '../pwa/instalacao';

const CustomShapeEditor = lazy(() =>
  import('./components/CustomShapeEditor').then(({ CustomShapeEditor: defaultExport }) => ({
    default: defaultExport,
  })),
);
const ShapeLibrary = lazy(() =>
  import('./components/ShapeLibrary').then(({ ShapeLibrary: defaultExport }) => ({
    default: defaultExport,
  })),
);
const EditorDialogs = lazy(() =>
  import('./components/EditorDialogs').then(({ EditorDialogs: defaultExport }) => ({
    default: defaultExport,
  })),
);
const AsciiDialog = lazy(() =>
  import('./components/AsciiDialog').then(({ AsciiDialog }) => ({ default: AsciiDialog })),
);
const AsciiTextoDialog = lazy(() =>
  import('./components/AsciiTextoDialog').then(({ AsciiTextoDialog }) => ({
    default: AsciiTextoDialog,
  })),
);
const DialogIA = lazy(() =>
  import('./components/DialogIA').then(({ DialogIA }) => ({ default: DialogIA })),
);
const DialogIALocal = lazy(() =>
  import('./components/DialogIALocal').then(({ DialogIALocal }) => ({ default: DialogIALocal })),
);
const PainelDesenhoAgente = lazy(() =>
  import('./components/PainelDesenhoAgente').then(({ PainelDesenhoAgente }) => ({
    default: PainelDesenhoAgente,
  })),
);
const PainelRabi = lazy(() =>
  import('./components/PainelRabi').then(({ PainelRabi }) => ({ default: PainelRabi })),
);

function editandoTexto(alvo: EventTarget | null) {
  return (
    alvo instanceof HTMLElement && (alvo.matches('input,textarea,select') || alvo.isContentEditable)
  );
}

type PainelDeFormas =
  | { tipo: 'gerenciar' }
  | { tipo: 'criar'; referencia: ReferenciaEditorForma | null }
  | { tipo: 'editar'; forma: FormaPropria };

export default function App() {
  const t = useT();
  useEffect(registrarPwaRabisco, []);
  const telaDoApp = useRef<HTMLElement>(null);
  const {
    ativa: telaInteira,
    sair: sairDaTelaInteira,
    alternar: alternarTelaInteira,
  } = useTelaInteira(telaDoApp);
  const editor = useRef<EditorApi>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const arquivoColagem = useRef<HTMLInputElement>(null);
  const [info, setInfo] = useState(initialInfo);
  const papelAtual = useRef(info);
  papelAtual.current = info;
  const cursorStatus = useRef<CursorStatusApi>(null);
  const [tab, setTab] = useState('Início');
  const ferramenta = useEditor((estado) => estado.tool);
  const sidebarAberta = useEditor((estado) => estado.sidebar);
  const [dialog, setDialog] = useState<EditorDialogKind>(null);
  const [painelIA, definirPainelIA] = useState<'fechado' | 'aberto' | 'oculto'>('fechado');
  const [iaOcupada, definirIaOcupada] = useState(false);
  const [painelAssistente, definirPainelAssistente] = useState<'desenho' | 'rabi' | null>(null);
  const painelDesenhoVisivel = painelAssistente === 'desenho' && !telaInteira;
  const painelRabiVisivel = painelAssistente === 'rabi' && !telaInteira;
  const [chaveOpenRouter, definirChaveOpenRouter] = useState('');
  const [chavesExternas, definirChavesExternas] = useState({ nvidia: '', groq: '' });
  const ultimoPlanoDesenho = useRef<PlanoDesenhoAplicado>(null);
  const retornoOpenRouter = useRef<Promise<string | null> | null>(null);
  const retornarAoRabi = useRef(
    new URL(location.href).searchParams.get('rabisco_painel') === 'rabi',
  );
  const [painelIALocal, definirPainelIALocal] = useState<{
    operacao: OperacaoIALocal;
    fonte: FonteIALocal;
  } | null>(null);
  const [filtroDialog, setFiltroDialog] = useState<IdFiltro | 'repetir' | null>(null);
  const [asciiDialog, setAsciiDialog] = useState<
    | { tipo: 'converter'; fonte: FonteAscii }
    | { tipo: 'editar'; id: string; arte: ArteAscii }
    | null
  >(null);
  const fecharAscii = useCallback(() => setAsciiDialog(null), []);
  const fecharFiltro = useCallback(() => setFiltroDialog(null), []);
  const repetirFiltro = useCallback(() => {
    if (editor.current?.temUltimoFiltro()) setFiltroDialog('repetir');
  }, []);
  const [colagemMaior, definirColagemMaior] = useState<PixelBuffer | null>(null);
  const sequenciaColagem = useRef(0);
  const colarNaCamadaAtual = useRef(false);
  const [formas, setFormas] = useState<FormaPropria[]>([]);
  const [painelFormas, setPainelFormas] = useState<PainelDeFormas | null>(null);
  const modalAberto = Boolean(
    dialog || filtroDialog || painelFormas || asciiDialog || painelIALocal || painelIA === 'aberto',
  );
  const corDeFundo = useEditor((estado) => estado.color2);
  const corAtiva = useEditor((estado) =>
    estado.colorTarget === 1 ? estado.color1 : estado.color2,
  );
  const [message, setMessage] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // O movimento do cursor atualiza apenas a barra de status, sem renderizar o ribbon.
  const updateCursor = useCallback(
    (point: Point | null) => cursorStatus.current?.setCursor(point),
    [],
  );
  const mostrarPreviaDoPapel = useCallback(
    (tamanho: { width: number; height: number } | null) =>
      cursorStatus.current?.setPaperPreview(tamanho),
    [],
  );
  const notify = useCallback((text: string) => {
    setMessage(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setMessage(''), 5500);
  }, []);
  useEffect(() => {
    if (!retornoOpenRouter.current && !new URL(location.href).searchParams.has('rabisco_auth')) {
      return;
    }
    // Uma única troca do código também quando o React monta efeitos duas vezes no modo estrito.
    retornoOpenRouter.current ??= import('../agente/autenticacao').then((modulo) =>
      modulo.receberAutenticacaoOpenRouter(),
    );
    let ativo = true;
    void retornoOpenRouter.current.then(
      (chave) => {
        if (!ativo) return;
        retornoOpenRouter.current = null;
        if (chave) {
          definirChaveOpenRouter(chave);
          if (retornarAoRabi.current) setTab('IA');
          definirPainelAssistente(retornarAoRabi.current ? 'rabi' : 'desenho');
        }
      },
      (erro: unknown) => {
        if (!ativo) return;
        retornoOpenRouter.current = null;
        if (retornarAoRabi.current) setTab('IA');
        definirPainelAssistente(retornarAoRabi.current ? 'rabi' : 'desenho');
        notify(erro instanceof Error ? erro.message : 'Conecte novamente ao OpenRouter.');
      },
    );
    return () => {
      ativo = false;
    };
  }, [notify]);
  const run = useCallback(
    (action: () => void | Promise<void> | undefined) => {
      try {
        const result = action();
        if (result)
          void result.catch((error: unknown) =>
            notify(error instanceof Error ? error.message : 'Não foi possível concluir esta ação.'),
          );
      } catch (error) {
        notify(error instanceof Error ? error.message : 'Não foi possível concluir esta ação.');
      }
    },
    [notify],
  );

  const atualizarFormas = useCallback(async () => {
    const atuais = await (await armazenamentoDeFormas()).listarFormas();
    setFormas(atuais);
    useEditor.getState().sincronizarFormaPropria(atuais);
  }, []);
  useEffect(() => run(atualizarFormas), [atualizarFormas, run]);

  const prepararColagem = useCallback(
    async (arquivo: File, verificarCopia = false, novaCamada = false) => {
      const versao = ++sequenciaColagem.current;
      const { abrirImagem } = await import('../io/imagens');
      const { width, height, pixels } = await abrirImagem(arquivo);
      if (versao !== sequenciaColagem.current) return;
      const dados = { width, height, data: pixels };
      if (verificarCopia && (await editor.current?.colarCopiaIgual(dados))) return;
      if (versao !== sequenciaColagem.current) return;
      // Colagens (0.3): a imagem de fora flutua para ser posicionada e, ao confirmar, vira uma
      // camada nova com o nome do arquivo. Ctrl+Shift+V cola na camada atual.
      const nomeCamada = novaCamada
        ? (arquivo.name.replace(/\.[^.]+$/, '').trim() || 'Imagem colada').slice(0, 60)
        : undefined;
      const papel = papelAtual.current;
      if (width > papel.width || height > papel.height) {
        definirColagemMaior(dados);
        setDialog('fit-paste');
      } else editor.current?.colarImagem(dados, false, nomeCamada);
    },
    [],
  );

  const colar = useCallback(async () => {
    const versao = ++sequenciaColagem.current;
    const arquivo = await lerImagemClipboard();
    if (versao !== sequenciaColagem.current) return;
    if (arquivo) await prepararColagem(arquivo, true);
    else await editor.current?.paste();
  }, [prepararColagem]);

  function criarForma() {
    setPainelFormas({ tipo: 'criar', referencia: editor.current?.obterReferenciaForma() ?? null });
  }

  async function salvarFormaDoEditor(dados: DadosFormaPropria) {
    const id = painelFormas?.tipo === 'editar' ? painelFormas.forma.id : undefined;
    await (await armazenamentoDeFormas()).salvarForma(dados, id);
    await atualizarFormas();
    setPainelFormas(id ? { tipo: 'gerenciar' } : null);
    notify('Forma salva na sua biblioteca.');
  }

  useEffect(() => {
    document.title = `${info.name} — Rabisco`;
  }, [info.name]);
  useEffect(() => {
    // Abaixo de 1100 px o painel do ateliê fecha para dar espaço ao papel. Só reage quando a
    // janela cruza o limite, então quem reabrir o painel numa janela estreita é respeitado.
    const estreita = window.matchMedia('(max-width: 1099px)');
    const aplicar = () => useEditor.getState().set({ sidebar: !estreita.matches });
    if (estreita.matches) aplicar();
    estreita.addEventListener('change', aplicar);
    return () => estreita.removeEventListener('change', aplicar);
  }, []);
  useEffect(() => {
    setTab((atual) => (ferramenta === 'text' ? 'Texto' : atual === 'Texto' ? 'Início' : atual));
  }, [ferramenta]);
  useEffect(() => {
    function keys(event: KeyboardEvent) {
      const target = event.target;
      const state = useEditor.getState();
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;
      if (
        (editandoTexto(target) && !(mod && ['s', 'o', 'n', 'p'].includes(key))) ||
        (target instanceof Element && target.closest('[role="menu"]')) ||
        modalAberto ||
        info.saving === 'loading'
      )
        return;
      if (
        mod &&
        !event.shiftKey &&
        !event.altKey &&
        key === 'f' &&
        editor.current?.temUltimoFiltro()
      ) {
        event.preventDefault();
        if (!event.repeat) repetirFiltro();
        return;
      }
      if (mod && key === 'v') {
        // Deixa o navegador entregar os dados pelo evento de colagem antes de tentar o botão.
        const versao = sequenciaColagem.current;
        window.setTimeout(() => {
          if (versao === sequenciaColagem.current) run(colar);
        }, 100);
        return;
      }
      if (editor.current?.tecla(event)) {
        event.preventDefault();
        return;
      }
      if (event.key === 'F11' || (event.key === 'Escape' && telaInteira)) {
        event.preventDefault();
        if (event.key === 'F11') alternarTelaInteira();
        else sairDaTelaInteira();
        return;
      }
      if (mod) {
        // Camadas (0.3). Ctrl+E e Ctrl+W continuam sendo Propriedades e Redimensionar.
        const camadas = info.estrutura.camadas;
        const posicao = camadas.findIndex((camada) => camada.id === info.estrutura.ativa);
        const comCamada: Record<string, () => void> = {
          n: () => editor.current?.novaCamada(),
          c: () => run(() => editor.current?.copiarMesclado()),
          m: () =>
            editor.current?.executarCamada({ tipo: 'MesclarAbaixo', id: info.estrutura.ativa }),
        };
        if (event.shiftKey && key === 'v') colarNaCamadaAtual.current = true;
        if (event.shiftKey && comCamada[key]) {
          event.preventDefault();
          comCamada[key]();
          return;
        }
        if (!event.shiftKey && key === 'j') {
          event.preventDefault();
          editor.current?.executarCamada({
            tipo: 'DuplicarCamada',
            id: info.estrutura.ativa,
            novoId: novoId('camada'),
          });
          return;
        }
        if ((key === '[' || key === ']') && posicao >= 0) {
          event.preventDefault();
          editor.current?.executarCamada({
            tipo: 'MoverCamada',
            id: info.estrutura.ativa,
            posicao: posicao + (key === ']' ? 1 : -1),
          });
          return;
        }
        const actions: Record<string, () => void> = {
          z: () => (event.shiftKey ? editor.current?.redo() : editor.current?.undo()),
          y: () => editor.current?.redo(),
          s: () =>
            event.shiftKey ? setDialog('save-as') : run(() => editor.current?.salvarRabisco()),
          p: () => setDialog('print'),
          o: () => fileInput.current?.click(),
          n: () => setDialog('new'),
          e: () => setDialog('properties'),
          w: () => setDialog('transform'),
          a: () => editor.current?.selectAll(),
          c: () => run(() => editor.current?.copy()),
          t: () => state.setTool('transform'),
          x: () => run(() => editor.current?.copy(true)),
          '0': () => editor.current?.fit(),
          r: () => state.set({ ruler: !state.ruler }),
          // Ctrl+G agrupa camadas (0.3); a grade passou para Ctrl+'.
          g: () => editor.current?.agruparAtiva(),
          "'": () => state.set({ grid: !state.grid }),
          pageup: () => state.set({ zoom: nivelSeguinte(state.zoom, 1) }),
          pagedown: () => state.set({ zoom: nivelSeguinte(state.zoom, -1) }),
          '+': () => state.set({ zoom: nivelSeguinte(state.zoom, 1) }),
          '=': () => state.set({ zoom: nivelSeguinte(state.zoom, 1) }),
          '-': () => state.set({ zoom: nivelSeguinte(state.zoom, -1) }),
        };
        if (actions[key]) {
          event.preventDefault();
          actions[key]();
        }
        return;
      }
      if (key === 'delete' || key === 'backspace') {
        event.preventDefault();
        editor.current?.deleteSelection();
      }
      if (key === 'r' && event.shiftKey && !event.altKey) {
        // Shift+R: régua de desenho (R sozinho continua sendo o retângulo).
        event.preventDefault();
        const ligada = editor.current?.alternarRegua();
        notify(
          ligada
            ? 'Régua de desenho: comece o traço perto da borda para ele sair reto.'
            : 'Régua de desenho guardada.',
        );
        return;
      }
      if (key === 's' && event.shiftKey && !event.altKey) {
        // Shift+S: liga/desliga a simetria (S sozinho continua sendo a seleção).
        event.preventDefault();
        notify(alternarSimetria());
        return;
      }
      if (key === 'r' && !event.altKey && !event.shiftKey) {
        // R segurada + arrastar gira a vista; o retângulo é escolhido ao soltar o R.
        event.preventDefault();
        return;
      }
      if (!event.altKey && ['4', '5', '6'].includes(key)) {
        // Como no Krita: 4 e 6 giram a vista de 15 em 15°, 5 volta a 0°.
        event.preventDefault();
        notify(girarVistaPara(key === '5' ? 0 : state.rotacaoVista + (key === '4' ? -15 : 15)));
        return;
      }
      if (key === 'h' && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        notify(alternarEspelhoDaVista());
        return;
      }
      if (key === 'a' && !event.altKey) {
        event.preventDefault();
        state.setPincel('spray');
        return;
      }
      const ferramenta = Object.values(toolRegistry).find(
        ({ atalho }) => atalho?.toLowerCase() === key,
      );
      if (ferramenta) {
        event.preventDefault();
        state.setTool(ferramenta.id);
      }
      if (key === 'x') state.swapColors();
      if (event.altKey && (key === '[' || key === ']')) {
        // Alt+[ / Alt+]: estabilizador em passos de 10.
        event.preventDefault();
        const valor = Math.max(0, Math.min(100, state.estabilizar + (key === ']' ? 10 : -10)));
        state.set({ estabilizar: valor });
        notify(valor ? `Estabilizar: ${valor}` : 'Estabilizador desligado');
        return;
      }
      if (['[', ']', '-', '+', '='].includes(key)) {
        event.preventDefault();
        const passo = key === '[' || key === '-' ? -1 : 1;
        if (state.tool === 'eraser')
          state.set({ espessuraBorracha: state.espessuraBorracha + passo });
        else state.set({ size: state.size + passo });
      }
    }
    function receberColagem(evento: ClipboardEvent) {
      if (editandoTexto(evento.target) || modalAberto || info.saving === 'loading') return;
      sequenciaColagem.current++;
      const arquivo = imagemDaTransferencia(evento.clipboardData);
      evento.preventDefault();
      // Ctrl+V: imagem de fora entra numa camada nova. Ctrl+Shift+V: na camada atual.
      const naAtual = colarNaCamadaAtual.current;
      colarNaCamadaAtual.current = false;
      if (arquivo) run(() => prepararColagem(arquivo, true, !naAtual));
      else run(() => editor.current?.paste());
    }
    function teclaSolta(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'r' || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.shiftKey || editandoTexto(event.target) || modalAberto) return;
      // Soltou o R sem girar a vista: é o atalho do retângulo.
      if (teclaDeGiro.girou) teclaDeGiro.girou = false;
      else useEditor.getState().setTool('rectangle');
    }
    window.addEventListener('keydown', keys);
    window.addEventListener('keyup', teclaSolta);
    window.addEventListener('paste', receberColagem);
    return () => {
      window.removeEventListener('keyup', teclaSolta);
      window.removeEventListener('keydown', keys);
      window.removeEventListener('paste', receberColagem);
    };
  }, [
    modalAberto,
    info.saving,
    info.estrutura,
    run,
    telaInteira,
    alternarTelaInteira,
    sairDaTelaInteira,
    colar,
    prepararColagem,
    repetirFiltro,
  ]);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const openFile = () => fileInput.current?.click();

  return (
    <main
      ref={telaDoApp}
      className="app-shell"
      data-tela-inteira={telaInteira ? '' : undefined}
      onDragOver={(evento) => {
        if (!evento.dataTransfer.types.includes('Files')) return;
        evento.preventDefault();
        evento.dataTransfer.dropEffect = modalAberto ? 'none' : 'copy';
      }}
      onDrop={(evento) => {
        if (evento.dataTransfer.types.includes('Files')) evento.preventDefault();
        if (modalAberto || info.saving === 'loading') return;
        // Várias imagens soltas de uma vez: uma camada para cada, na ordem em que vieram.
        const arquivos = Array.from(evento.dataTransfer.files).filter((item) =>
          item.type.startsWith('image/'),
        );
        if (arquivos.length > 1)
          run(async () => {
            // Várias de uma vez: cada uma direto numa camada própria, centralizada.
            const { abrirImagem } = await import('../io/imagens');
            for (const item of arquivos) {
              const { width, height, pixels } = await abrirImagem(item);
              const nome = item.name.replace(/\.[^.]+$/, '').trim() || 'Imagem';
              editor.current?.importarComoCamada(
                { width, height, data: pixels },
                nome.slice(0, 60),
              );
            }
          });
        else {
          const arquivo = imagemDaTransferencia(evento.dataTransfer);
          if (arquivo) run(() => prepararColagem(arquivo, false, true));
        }
      }}
    >
      <EditorChrome
        info={info}
        editor={editor}
        tab={tab}
        onTab={setTab}
        onDialog={setDialog}
        onOpen={openFile}
        run={run}
      />
      <Ribbon
        tab={tab}
        editor={editor}
        info={info}
        galeriaFormas={{
          formasProprias: formas,
          criarForma,
          gerenciarFormas: () => setPainelFormas({ tipo: 'gerenciar' }),
        }}
        onOpen={openFile}
        onPropriedades={() => setDialog('properties')}
        onTransformar={() => setDialog('transform')}
        onEditarCores={() => setDialog('colors')}
        onFiltro={setFiltroDialog}
        onRepetirFiltro={repetirFiltro}
        onAbrirIA={() => definirPainelIA('aberto')}
        onAbrirIALocal={(operacao) =>
          run(() => {
            const fonte = editor.current?.obterFonteIALocal();
            if (fonte) definirPainelIALocal({ fonte, operacao });
            else notify('Termine a edição atual antes de abrir a IA local.');
          })
        }
        iaOcupada={iaOcupada}
        idPainelDesenho={painelDesenhoVisivel ? 'painel-desenhe' : undefined}
        onAlternarDesenho={() =>
          definirPainelAssistente((atual) => (atual === 'desenho' ? null : 'desenho'))
        }
        idPainelRabi={painelRabiVisivel ? 'painel-rabi' : undefined}
        onAlternarRabi={() =>
          definirPainelAssistente((atual) => (atual === 'rabi' ? null : 'rabi'))
        }
        onConverterAscii={() =>
          run(() => {
            const fonte = editor.current?.obterFonteAscii();
            if (fonte) setAsciiDialog({ tipo: 'converter', fonte });
          })
        }
        onColar={() => run(colar)}
        onColarDe={() => arquivoColagem.current?.click()}
        alternarTelaInteira={alternarTelaInteira}
        run={run}
      />

      <div
        className="workbench"
        data-painel-desenho={painelDesenhoVisivel ? '' : undefined}
        data-painel-rabi={painelRabiVisivel ? '' : undefined}
      >
        <div className="document-area">
          <div className="document-toolbar">
            <span>
              <Icon name="picture" />
              <strong>{info.name}</strong>
            </span>
            <span className={`autosave ${info.saving === 'error' ? 'save-error' : ''}`}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m3 8 3 3 7-7" />
              </svg>
              {t(
                {
                  loading: 'Recuperando…',
                  saving: 'Salvando…',
                  saved: 'Salvo neste dispositivo',
                  error: 'Salve uma cópia em PNG',
                }[info.saving],
              )}
            </span>
            <button
              type="button"
              className="abrir-atelie"
              aria-pressed={sidebarAberta}
              title={t('Painel do ateliê: traço, camadas e histórico')}
              onClick={() => useEditor.getState().set({ sidebar: !sidebarAberta })}
            >
              <Icon name="document-copy" />
              <span>{t('Camadas')}</span>
            </button>
          </div>
          <CanvasSurface
            ref={editor}
            onChange={setInfo}
            onMessage={notify}
            onCursor={updateCursor}
            onPreviewSize={mostrarPreviaDoPapel}
            revisaoMiniatura={info}
            telaInteira={telaInteira}
          />
          <ToolHint />
        </div>
        <StudioPanel
          info={info}
          editor={editor}
          onHelp={() => setDialog('help')}
          onEditarAscii={(id) => {
            const camada = info.estrutura.camadas.find((item) => item.id === id);
            if (camada?.ascii) setAsciiDialog({ tipo: 'editar', id, arte: camada.ascii.arte });
          }}
        />
        {painelDesenhoVisivel && (
          <Suspense fallback={<CarregandoDiscreto />}>
            <PainelDesenhoAgente
              id="painel-desenhe"
              editor={editor}
              info={info}
              chaves={{ openrouter: chaveOpenRouter, ...chavesExternas }}
              definirChave={(provedor, chave) => {
                if (provedor === 'openrouter') definirChaveOpenRouter(chave);
                else definirChavesExternas((atuais) => ({ ...atuais, [provedor]: chave }));
              }}
              ultimoPlano={ultimoPlanoDesenho}
              modalAberto={modalAberto}
              fechar={() => definirPainelAssistente(null)}
            />
          </Suspense>
        )}
        {painelRabiVisivel && (
          <Suspense fallback={<CarregandoDiscreto />}>
            <PainelRabi
              id="painel-rabi"
              editor={editor}
              info={info}
              chave={chaveOpenRouter}
              definirChave={definirChaveOpenRouter}
              modalAberto={modalAberto}
              iniciarEmPerguntar={retornarAoRabi.current}
              fechar={() => {
                retornarAoRabi.current = false;
                definirPainelAssistente(null);
              }}
            />
          </Suspense>
        )}
      </div>
      <EditorStatus ref={cursorStatus} info={info} editor={editor} />
      <input
        ref={fileInput}
        className="visually-hidden"
        type="file"
        accept={TIPOS_ABRIR}
        aria-label={t("Abrir arquivo de imagem")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) run(() => editor.current?.open(file));
          event.target.value = '';
        }}
      />
      <input
        ref={arquivoColagem}
        className="visually-hidden"
        type="file"
        accept={TIPOS_IMAGEM}
        aria-label={t("Colar de arquivo")}
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          if (arquivo) run(() => prepararColagem(arquivo));
          evento.target.value = '';
        }}
      />
      {message && (
        <div role="status" className="toast">
          <Icon name="information" />
          <span>{t(message)}</span>
          <button aria-label={t("Dispensar mensagem")} onClick={() => setMessage('')}>
            ×
          </button>
        </div>
      )}
      {filtroDialog && (
        <FiltroDialog
          key={filtroDialog}
          acao={filtroDialog}
          editor={editor}
          fechar={fecharFiltro}
          run={run}
        />
      )}
      {painelIA !== 'fechado' && (
        <Suspense fallback={<CarregandoDiscreto />}>
          <DialogIA
            aberto={painelIA === 'aberto'}
            editor={editor}
            chaveNvidia={chavesExternas.nvidia}
            definirChaveNvidia={(chave) =>
              definirChavesExternas((atuais) => ({ ...atuais, nvidia: chave }))
            }
            fechar={() => definirPainelIA('oculto')}
            avisar={notify}
            definirOcupada={definirIaOcupada}
          />
        </Suspense>
      )}
      <Suspense fallback={<CarregandoDiscreto />}>
        {painelIALocal && (
          <DialogIALocal
            editor={editor}
            fonte={painelIALocal.fonte}
            operacao={painelIALocal.operacao}
            fechar={() => definirPainelIALocal(null)}
          />
        )}
        {asciiDialog?.tipo === 'converter' && (
          <AsciiDialog
            origem={asciiDialog.fonte.pixels}
            fechar={fecharAscii}
            run={run}
            aplicar={(arte, rasterizar) =>
              run(() => {
                editor.current?.criarCamadaAscii(asciiDialog.fonte, arte, rasterizar);
              })
            }
            copiar={async (arte) => (await import('../estilos/arquivoAscii')).copiarArteAscii(arte)}
            exportar={async (arte, formato) =>
              (await import('../estilos/arquivoAscii')).exportarArteAscii(arte, formato)
            }
          />
        )}
        {asciiDialog?.tipo === 'editar' && (
          <AsciiTextoDialog
            arte={asciiDialog.arte}
            aplicar={(arte) =>
              run(() => {
                editor.current?.executarCamada({
                  tipo: 'EditarCamadaAscii',
                  id: asciiDialog.id,
                  arte,
                });
              })
            }
            fechar={fecharAscii}
          />
        )}
        {dialog && (
          <EditorDialogs
            dialog={dialog}
            info={info}
            corDeFundo={corDeFundo}
            corAtiva={corAtiva}
            ajustarColagem={
              colagemMaior
                ? {
                    largura: colagemMaior.width,
                    altura: colagemMaior.height,
                    podeAumentar: dimensoesValidas(
                      Math.max(colagemMaior.width, info.width),
                      Math.max(colagemMaior.height, info.height),
                    ),
                  }
                : null
            }
            onClose={() => {
              setDialog(null);
              definirColagemMaior(null);
            }}
            onNew={(name, width, height) => editor.current?.newDocument(name, width, height)}
            onPropriedades={(largura, altura, fundo, dpi) =>
              editor.current?.redimensionarPapel(largura, altura, fundo, dpi)
            }
            onTransformar={(opcoes) => editor.current?.transformarImagem(opcoes)}
            onSalvarComo={async (opcoes) => {
              await editor.current?.salvarComo(opcoes);
            }}
            onImprimir={async (opcoes) => {
              await editor.current?.imprimir(opcoes);
            }}
            onAplicarCor={(cor) => useEditor.getState().setColor(cor)}
            onColagem={(aumentar) => {
              if (colagemMaior) run(() => editor.current?.colarImagem(colagemMaior, aumentar));
            }}
          />
        )}
        {painelFormas?.tipo === 'gerenciar' && (
          <ShapeLibrary
            formas={formas}
            editar={(forma) => setPainelFormas({ tipo: 'editar', forma })}
            atualizar={atualizarFormas}
            fechar={() => setPainelFormas(null)}
          />
        )}
        {(painelFormas?.tipo === 'criar' || painelFormas?.tipo === 'editar') && (
          <CustomShapeEditor
            editar={painelFormas.tipo === 'editar' ? painelFormas.forma : null}
            referencia={painelFormas.tipo === 'criar' ? painelFormas.referencia : null}
            aoSalvar={salvarFormaDoEditor}
            fechar={() =>
              setPainelFormas(painelFormas.tipo === 'editar' ? { tipo: 'gerenciar' } : null)
            }
          />
        )}
      </Suspense>
    </main>
  );
}
