import { planoDeDistribuicao, type EixoDistribuicao } from '../document/distribuir';
import { validarPlanoDesenho } from '../agente/plano';
import { useEditor } from '../app/store';
import { caixaGirada } from './vista';
import { clienteNoPapel } from './vistaAtual';
import { reguaPadrao, SEM_GUIAS } from '../document/guias';
import {
  type Comando,
  type ComandoAplicarFiltro,
  type ComandoGuia,
  type OpcoesTransformacao,
  type OrientacaoImagem,
} from '../commands/comandos';
import { serializarImagem, type ComandoCamada } from '../commands/comandos';
import { limitarArea } from '../commands/desenho';
import { redimensionarEInclinar } from '../document/transformacoes';
import { Executador, type PreparoFiltro } from '../commands/executador';
import { exportacaoComAjusteAchatado } from '../document/ajustes';
import { alvoDaChave, chaveDoAlvo, novoId } from '../document/camadas';
import {
  areaDaPreviaFiltro,
  comporDocumento,
  type PreviaAjuste,
  type PreviaComposicao,
} from '../document/compositor';
import { dimensoesValidas } from '../document/dimensoes';
import { metadadosIASeguros, type MetadadosIA } from '../document/metadadosIA';
import type { DocumentoComCamadas, FormatoCamadas } from '../io/camadas';
import { comoImageData, RabiscoDocument } from '../document/model';
import { caminhoDaSelecao, selecaoDaMascara } from '../document/selecao';
import { luminancia } from '../filtros/cores';
import { coberturaDaSelecao } from '../filtros/cobertura';
import type { ArteAscii } from '../estilos/ascii';
import type { IdFiltro, ParametrosFiltro } from '../filtros/registro';
import { calcularFiltro } from '../filtros/worker';
import type { OpcoesExportacao } from '../io/imagens';
import type { OpcoesImpressao } from '../io/imprimir';
import type { PixelBuffer, Point, Rect, ToolId } from '../layers/types';
import { referenciaDaForma } from '../shapes/referencia';
import type { ConfiguracaoForma } from '../shapes/tipos';
import type { EventoFerramenta } from '../tools/tool';
import type { ConfiguracaoTexto } from '../tools/texto';
import * as arquivos from './controle/arquivos';
import { ControleColagem } from './controle/colagem';
import { ControleFerramentas, limitesDosPixels } from './controle/ferramentas';
import { ControlePapel } from './controle/papel';
import type { NucleoEditor } from './controle/nucleo';
import { Persistencia } from './controle/persistencia';
import { ControleSelecao } from './controle/selecao';
import { SuperficieTela } from './controle/superficie';
import type {
  DocumentInfo,
  EditorApi,
  FonteAscii,
  FonteIALocal,
  FonteRabi,
  OperacaoImagemIALocal,
  SessaoDesenhoAgente,
} from './editorTypes';
import { medicaoAtiva, medirOperacao, registrarDuracao } from './medicao';
import { ZOOM_MIN } from './zoom';

const FORMATOS_COM_CAMADAS = new Set<string>(['rabisco', 'ora', 'psd', 'camadas-png']);

const ROTULOS_IA_LOCAL = {
  fundo: 'Remover fundo',
  objeto: 'Apagar objeto',
  ampliar: 'Ampliar com IA',
} as const;

const MENSAGENS_RECUSA = {
  bloqueada: 'Esta camada está bloqueada. Desbloqueie no painel Camadas para pintar nela.',
  oculta: 'Esta camada está oculta. Mostre-a no painel Camadas (o olho) para pintar nela.',
  'ultima-camada': 'O desenho precisa de pelo menos uma camada.',
  'ultima-camada-raster': 'O desenho precisa de pelo menos uma camada de desenho.',
  'sem-camada-abaixo': 'Não há camada abaixo para mesclar.',
  'texto-ascii': 'Use Editar ASCII no painel Camadas para alterar os caracteres desta camada.',
  'ajuste-sem-pixels': 'Para desenhar, escolha uma camada de desenho ou a máscara do ajuste.',
  'ajuste-mesclar': 'Use Mesclar visíveis para aplicar os ajustes à imagem composta.',
  'ajuste-mascara': 'Use Mesclar visíveis para incorporar a máscara do ajuste à imagem.',
} as const;

interface EventosEditor {
  mudar(info: DocumentInfo): void;
  avisar(mensagem: string): void;
}

type ConfiguracaoFiltro = Pick<ComandoAplicarFiltro, 'filtro' | 'parametros' | 'semente'>;

interface ResultadoFiltro {
  comando: ComandoAplicarFiltro;
  preparo: PreparoFiltro;
  depois: PixelBuffer;
  revisao: number;
  previa?: PreviaComposicao;
}

/**
 * Coordena uma instância do editor: gestos das ferramentas, histórico e as ações da interface.
 * O trabalho especializado fica em controle/: tela e prévias, seleção, colagem, persistência
 * e arquivos.
 */
export class EditorController implements EditorApi, NucleoEditor {
  readonly doc = new RabiscoDocument();
  readonly comandos = new Executador(this.doc, {
    ler: () => useEditor.getState().guiasDoPapel,
    aplicar: (posicoes) => {
      const estado = useEditor.getState();
      estado.set({ guiasDoPapel: { ...estado.guiasDoPapel, ...posicoes }, guiaNova: null });
    },
  });
  private readonly superficie: SuperficieTela;
  private readonly selecao: ControleSelecao;
  private readonly colagem: ControleColagem;
  private readonly persistencia: Persistencia;
  private readonly ferramentas: ControleFerramentas;
  private readonly papel: ControlePapel;
  private readonly desconectarOpcoes: () => void;
  private ultimaForma: ConfiguracaoForma | null = null;
  private ultimoFiltro: ConfiguracaoFiltro | null = null;
  private calculoFiltro: AbortController | null = null;
  private resultadoFiltro: ResultadoFiltro | null = null;
  private pronto = false;
  private ligado = true;
  private acompanharAjuste = true;
  private revisao = 0;
  private geracaoDoPapel = 0;
  private ajustandoZoom = false;

  constructor(
    private readonly tela: HTMLCanvasElement,
    previa: HTMLCanvasElement,
    private readonly workspace: HTMLDivElement,
    camadaColagem: HTMLDivElement,
    private readonly eventos: EventosEditor,
  ) {
    this.superficie = new SuperficieTela(this.doc, tela, previa, workspace);
    this.selecao = new ControleSelecao(this, () => this.ferramentas.redesenharAtiva());
    this.colagem = new ControleColagem(this, this.selecao, camadaColagem, workspace);
    this.persistencia = new Persistencia(this);
    this.ferramentas = new ControleFerramentas(this, this.superficie, this.selecao, this.colagem);
    this.papel = new ControlePapel(this, this.selecao, this.colagem, this.ferramentas);
    this.desconectarOpcoes = useEditor.subscribe((atual, anterior) =>
      this.opcoesMudaram(atual, anterior),
    );
  }

  // ---- Núcleo compartilhado com os módulos -------------------------------------------------

  ativo() {
    return this.ligado;
  }

  revisaoAtual() {
    return this.revisao;
  }

  disponivel() {
    return this.ligado && this.pronto && !this.ferramentas.emGesto;
  }

  executar(comando: Comando, aposExecutar?: () => void) {
    if (comando.tipo !== 'Preencher') this.ferramentas.cancelarPreenchimento();
    // As prévias não entram no histórico. O comando rasteriza uma única vez na camada.
    this.superficie.limpar();
    const categoria =
      medicaoAtiva &&
      (comando.tipo === 'Pincelar'
        ? comando.configuracao.tipo === 'spray'
          ? 'spray'
          : 'pincel'
        : comando.tipo === 'Preencher'
          ? 'balde'
          : comando.tipo === 'AplicarFiltro'
            ? 'filtro'
            : null);
    const mudou = categoria
      ? medirOperacao(`historico:${categoria}`, () => this.comandos.executar(comando))
      : this.comandos.executar(comando);
    if (this.comandos.papelSubstituido) this.geracaoDoPapel++;
    if (!mudou) {
      const motivo = this.comandos.motivoRecusa;
      if (motivo) this.avisar(MENSAGENS_RECUSA[motivo]);
      return false;
    }
    if (comando.tipo === 'AplicarForma') this.ultimaForma = comando.configuracao;
    if (comando.tipo === 'NovoDocumento' || comando.tipo === 'AbrirImagem') this.ultimaForma = null;
    aposExecutar?.();
    this.edicaoAplicada(comando.tipo === 'AplicarFiltro' || comando.tipo === 'Borrar');
    return true;
  }

  notificar() {
    if (!this.ligado) return;
    const { name, width, height, dpi } = this.doc;
    const { canUndo, canRedo, entries } = this.comandos.historico;
    this.eventos.mudar({
      name,
      width,
      height,
      dpi,
      canUndo,
      canRedo,
      history: entries,
      selection: this.selecao.area,
      saving: this.persistencia.estado,
      estrutura: this.doc.estrutura(),
      revisao: this.revisao,
    });
  }

  avisar(mensagem: string) {
    this.eventos.avisar(mensagem);
  }

  fit() {
    const { width, height } = this.workspace.getBoundingClientRect();
    // Com a vista girada, cabe a caixa girada do papel.
    const papel = caixaGirada(this.doc.width, this.doc.height, useEditor.getState().rotacaoVista);
    const zoom = Math.max(
      ZOOM_MIN,
      Math.min(1, (width - 100) / papel.width, (height - 90) / papel.height),
    );
    this.acompanharAjuste = true;
    this.ajustandoZoom = true;
    try {
      useEditor.getState().set({ zoom });
    } finally {
      this.ajustandoZoom = false;
    }
  }

  // ---- Ciclo de vida -----------------------------------------------------------------------

  async iniciar() {
    this.superficie.compor();
    this.fit();
    const recuperado = await this.persistencia.recuperar();
    if (!this.ligado) return;
    if (recuperado) {
      this.superficie.compor();
      this.fit();
      this.avisar('Seu último rabisco foi recuperado. Continue de onde parou.');
    }
    this.pronto = true;
    this.notificar();
  }

  encerrar() {
    // Primeiro desliga: a última gravação não pode mais avisar a interface (em desenvolvimento,
    // o React monta o editor duas vezes, e a instância antiga anunciava "Salvo" enquanto a
    // nova ainda recuperava o desenho).
    this.ligado = false;
    this.cancelarFiltro();
    this.persistencia.encerrar();
    this.desconectarOpcoes();
    this.ferramentas.encerrar();
    this.selecao.encerrar();
    this.workspace.removeAttribute('data-forma-pendente');
    this.colagem.limpar();
  }

  ajustarAoRedimensionar() {
    if (this.pronto && !this.ferramentas.emGesto && this.acompanharAjuste) this.fit();
  }

  // ---- Gestos e teclado --------------------------------------------------------------------

  cursor(id: ToolId) {
    return this.ferramentas.cursor(id);
  }

  iniciarGesto(ponteiro: number, evento: EventoFerramenta, atalhoContaGotas: boolean) {
    return this.pronto && this.ferramentas.iniciarGesto(ponteiro, evento, atalhoContaGotas);
  }

  moverGesto(ponteiro: number, evento: EventoFerramenta) {
    this.ferramentas.moverGesto(ponteiro, evento);
  }

  sairDoPonteiro() {
    this.ferramentas.sairDoPonteiro();
  }

  terminarGesto(ponteiro: number, evento?: EventoFerramenta) {
    this.ferramentas.terminarGesto(ponteiro, evento);
  }

  cancelarGesto() {
    this.ferramentas.cancelarGesto();
  }

  tecla(evento: KeyboardEvent) {
    if (evento.key === 'Escape' && this.cancelarGuia()) return true;
    return this.ferramentas.tecla(evento);
  }

  // ---- Histórico ---------------------------------------------------------------------------

  undo() {
    if (medicaoAtiva) medirOperacao('desfazer', () => this.mudarHistorico('desfazer'));
    else this.mudarHistorico('desfazer');
  }

  redo() {
    if (medicaoAtiva) medirOperacao('refazer', () => this.mudarHistorico('refazer'));
    else this.mudarHistorico('refazer');
  }

  private mudarHistorico(operacao: 'desfazer' | 'refazer') {
    if (
      !this.disponivel() ||
      this.cancelarGuia() ||
      this.colagem.descartar() ||
      this.ferramentas.descartarPendente()
    )
      return;
    const mudou = medicaoAtiva
      ? medirOperacao(`historico:${operacao}`, () => this.comandos[operacao]())
      : this.comandos[operacao]();
    if (!mudou) return;
    if (this.comandos.papelSubstituido) this.geracaoDoPapel++;
    this.selecao.selecionar(null);
    this.edicaoAplicada(true);
  }

  // ---- Filtros ----------------------------------------------------------------------------

  obterFonteAscii(): FonteAscii | null {
    if (!this.disponivel()) return null;
    this.ferramentas.confirmarPendente();
    const area = this.selecao.area ?? {
      x: 0,
      y: 0,
      width: this.doc.width,
      height: this.doc.height,
    };
    const pixels = this.doc.lerPixels(area);
    const camada = this.doc.activeLayer;
    if (!this.doc.editandoMascara && camada.mascara && camada.mascaraAtiva !== false) {
      const { data: mascara } = this.doc.lerPixels(area, { camada: camada.id, mascara: true });
      for (let i = 0; i < mascara.length; i += 4)
        pixels.data[i + 3] *= luminancia(mascara[i], mascara[i + 1], mascara[i + 2]) / 255;
    }
    if (this.selecao.mascara) {
      const cobertura = coberturaDaSelecao(area, this.selecao.mascara);
      for (let i = 0; i < cobertura.length; i++) pixels.data[i * 4 + 3] *= cobertura[i] / 255;
    }
    return { area, pixels, revisao: this.revisao };
  }

  criarCamadaAscii(fonte: FonteAscii, arte: ArteAscii, rasterizar: boolean) {
    if (!this.disponivel() || this.revisao !== fonte.revisao) {
      this.avisar('O desenho mudou durante a conversão. Abra o conversor novamente.');
      return false;
    }
    return this.executar({
      tipo: 'NovaCamada',
      id: novoId('camada'),
      nome: rasterizar ? 'ASCII rasterizado' : 'Texto ASCII',
      ascii: { arte, area: fonte.area },
      rasterizarAscii: rasterizar,
    });
  }

  async preverFiltro(filtro: IdFiltro, parametros: ParametrosFiltro, aoDemorar: () => void) {
    const resultado = await this.processarFiltro({ filtro, parametros, semente: 1 }, aoDemorar);
    if (!resultado || this.resultadoFiltro !== resultado) return false;
    this.exibirPreviaFiltro(true);
    return true;
  }

  exibirPreviaFiltro(mostrar: boolean) {
    const resultado = this.resultadoFiltro;
    if (!mostrar || !resultado) {
      this.superficie.mostrarPreviaFiltro(null);
      return;
    }
    if (!this.filtroAindaValido(resultado)) {
      this.cancelarFiltro();
      return;
    }
    if (resultado.depois === resultado.preparo.antes) {
      this.superficie.mostrarPreviaFiltro(null);
      return;
    }
    const exibir = () => {
      if (!resultado.previa) {
        const { preparo, depois } = resultado;
        const canvas = document.createElement('canvas');
        canvas.width = preparo.area.width;
        canvas.height = preparo.area.height;
        canvas.getContext('2d')!.putImageData(comoImageData(depois), 0, 0);
        resultado.previa = { alvo: preparo.alvo, area: preparo.area, canvas };
      }
      this.superficie.mostrarPreviaFiltro(resultado.previa);
    };
    if (medicaoAtiva) medirOperacao('filtro:previa', exibir);
    else exibir();
  }

  aplicarFiltro() {
    const resultado = this.resultadoFiltro;
    if (!resultado) return false;
    if (!this.filtroAindaValido(resultado)) {
      this.cancelarFiltro();
      this.avisar('O desenho mudou. Abra o filtro novamente para atualizar a prévia.');
      return false;
    }
    this.resultadoFiltro = null;
    this.superficie.mostrarPreviaFiltro(null, false);
    const { comando, preparo, depois } = resultado;
    let mudou = false;
    try {
      this.comandos.receberFiltroCalculado(comando, preparo, depois);
      mudou = this.executar(comando);
      if (mudou) {
        const { filtro, parametros, semente } = comando;
        this.ultimoFiltro = { filtro, parametros, semente };
      } else if (!this.comandos.motivoRecusa) this.avisar('O filtro não alterou os pixels.');
      return mudou;
    } finally {
      if (!mudou && resultado.previa)
        this.superficie.compor(areaDaPreviaFiltro(this.doc, preparo.area));
    }
  }

  cancelarFiltro(limparPrevia = true) {
    this.calculoFiltro?.abort();
    this.calculoFiltro = null;
    if (!limparPrevia) return;
    this.resultadoFiltro = null;
    this.superficie.mostrarPreviaFiltro(null);
  }

  async repetirFiltro(aoDemorar: () => void) {
    if (!this.ultimoFiltro) return false;
    const resultado = await this.processarFiltro(this.ultimoFiltro, aoDemorar);
    return resultado !== null && this.resultadoFiltro === resultado && this.aplicarFiltro();
  }

  temUltimoFiltro() {
    return this.ultimoFiltro !== null;
  }

  amostrarNivelFiltro(cliente: Point): number | null {
    if (!this.disponivel()) return null;
    const janela = this.workspace.getBoundingClientRect();
    if (
      cliente.x < janela.left ||
      cliente.x >= janela.right ||
      cliente.y < janela.top ||
      cliente.y >= janela.bottom
    )
      return null;
    const { width, height } = this.doc;
    const ponto = clienteNoPapel(cliente, this.tela.getBoundingClientRect(), width, height);
    const x = Math.floor(ponto.x);
    const y = Math.floor(ponto.y);
    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    const { data } = this.doc.lerPixels({ x, y, width: 1, height: 1 });
    return data[3] ? Math.round(luminancia(data[0], data[1], data[2])) : null;
  }

  private async processarFiltro(configuracao: ConfiguracaoFiltro, aoDemorar: () => void) {
    this.cancelarFiltro(false);
    if (!this.disponivel()) return null;
    this.ferramentas.confirmarPendente();
    const revisao = this.revisao;
    const comando: ComandoAplicarFiltro = {
      tipo: 'AplicarFiltro',
      ...configuracao,
      parametros: structuredClone(configuracao.parametros),
      area: this.selecao.area ?? undefined,
      mascara: this.selecao.mascara,
    };
    const cancelamento = new AbortController();
    this.calculoFiltro = cancelamento;
    const { signal } = cancelamento;
    const espera = setTimeout(() => {
      if (!signal.aborted) aoDemorar();
    }, 200);
    try {
      const preparar = () => this.comandos.prepararFiltro(comando);
      const preparo = medicaoAtiva ? medirOperacao('filtro:preparo', preparar) : preparar();
      if (!preparo) {
        const motivo = this.comandos.motivoRecusa;
        if (motivo) this.avisar(MENSAGENS_RECUSA[motivo]);
        return null;
      }
      const inicio = medicaoAtiva ? performance.now() : 0;
      const { antes, depois } = await calcularFiltro(comando, preparo, signal);
      if (medicaoAtiva) registrarDuracao('filtro:worker', performance.now() - inicio);
      if (signal.aborted) return null;
      const resultado = { comando, preparo: { ...preparo, antes }, depois, revisao };
      if (!this.filtroAindaValido(resultado))
        throw new Error('O desenho mudou durante o cálculo. Abra o filtro novamente.');
      this.resultadoFiltro = resultado;
      return resultado;
    } catch (erro) {
      if (signal.aborted) return null;
      throw erro;
    } finally {
      clearTimeout(espera);
      if (this.calculoFiltro === cancelamento) this.calculoFiltro = null;
    }
  }

  private filtroAindaValido({ comando, preparo, revisao }: ResultadoFiltro) {
    return (
      this.disponivel() &&
      this.revisao === revisao &&
      chaveDoAlvo(this.doc.alvoAtivo()) === chaveDoAlvo(preparo.alvo) &&
      this.selecao.area === (comando.area ?? null) &&
      this.selecao.mascara === comando.mascara
    );
  }

  // ---- Arquivos ----------------------------------------------------------------------------

  async save() {
    if (!this.pronto) return;
    await arquivos.salvarPng(this.doc, this.telaParaSaida());
    this.avisar('PNG exportado. Seu rabisco está pronto para levar.');
  }

  /** Ctrl+S: o desenho inteiro, com camadas, num arquivo .rabisco. */
  async salvarRabisco() {
    if (!this.pronto) return;
    this.ferramentas.confirmarPendente();
    const blob = await arquivos.salvarCamadas(this.doc, 'rabisco');
    void this.registrarRecente(blob, `${this.doc.name}.rabisco`);
    this.avisar('Arquivo .rabisco salvo, com todas as camadas. Abra-o de novo em Arquivo › Abrir.');
  }

  async salvarComo(opcoes: OpcoesExportacao) {
    if (!this.pronto) return;
    if (FORMATOS_COM_CAMADAS.has(opcoes.formato)) {
      this.ferramentas.confirmarPendente();
      const achatado = exportacaoComAjusteAchatado(opcoes.formato, this.doc.layers);
      await arquivos.salvarCamadas(this.doc, opcoes.formato as FormatoCamadas, opcoes.nome);
      this.avisar(
        achatado
          ? `${opcoes.formato === 'camadas-png' ? 'ZIP' : opcoes.formato.toUpperCase()} salvo com os ajustes aplicados em uma imagem achatada.`
          : opcoes.formato === 'camadas-png'
            ? 'Camadas exportadas: um PNG por camada, num arquivo .zip.'
            : `${opcoes.formato.toUpperCase()} salvo com as camadas.`,
      );
      return;
    }
    await arquivos.salvarComo(this.doc, this.telaParaSaida(), {
      ...opcoes,
      formato: opcoes.formato as Exclude<typeof opcoes.formato, FormatoCamadas>,
    });
    this.avisar(`${opcoes.formato.toUpperCase()} exportado.`);
  }

  async imprimir(opcoes: OpcoesImpressao) {
    if (!this.pronto) return;
    await arquivos.imprimir(this.doc, this.telaParaSaida(), opcoes);
  }

  async open(arquivo: File) {
    await this.papel.abrir(arquivo);
    void this.registrarRecente(arquivo, arquivo.name);
  }

  /** Guarda o arquivo na lista de recentes do menu Arquivo, com uma miniatura do desenho. */
  private async registrarRecente(dados: Blob, arquivo: string) {
    try {
      const miniatura = document.createElement('canvas');
      const escala = Math.min(1, 64 / this.doc.width, 48 / this.doc.height);
      miniatura.width = Math.max(1, Math.round(this.doc.width * escala));
      miniatura.height = Math.max(1, Math.round(this.doc.height * escala));
      miniatura.getContext('2d')!.drawImage(this.tela, 0, 0, miniatura.width, miniatura.height);
      const { adicionarRecente } = await import('../storage/recentes');
      await adicionarRecente({
        nome: this.doc.name,
        arquivo,
        abertoEm: Date.now(),
        miniatura: miniatura.toDataURL('image/png'),
        dados,
      });
    } catch {
      // A lista de recentes é uma conveniência: falhar aqui não atrapalha abrir ou salvar.
    }
  }

  newDocument(nome: string, largura: number, altura: number) {
    this.papel.novo(nome, largura, altura);
    useEditor.getState().set({ guiasDoPapel: SEM_GUIAS, guiaNova: null });
  }

  /** Registra a edição de guia sem alterar a prévia de pintura. */
  executarGuia(comando: ComandoGuia) {
    if (!this.disponivel() || !this.comandos.executar(comando)) return false;
    this.edicaoAplicada();
    return true;
  }

  /** Liga a régua de desenho no meio da área visível do papel, ou a desliga. */
  alternarRegua() {
    const estado = useEditor.getState();
    const { guiasDoPapel, zoom } = estado;
    if (guiasDoPapel.regua) {
      estado.set({ guiasDoPapel: { ...guiasDoPapel, regua: null } });
      return false;
    }
    const area = this.workspace.getBoundingClientRect();
    const papel = this.superficie.tela.getBoundingClientRect();
    const visivel = {
      x: (Math.max(area.left, papel.left) + Math.min(area.right, papel.right)) / 2,
      y: (Math.max(area.top, papel.top) + Math.min(area.bottom, papel.bottom)) / 2,
    };
    const meio = clienteNoPapel(visivel, papel, this.doc.width, this.doc.height);
    const centro = {
      x: Math.max(0, Math.min(this.doc.width, meio.x)),
      y: Math.max(0, Math.min(this.doc.height, meio.y)),
    };
    const largura = Math.min(this.doc.width, Math.max(80, (area.width * 0.6) / zoom));
    estado.set({ guiasDoPapel: { ...guiasDoPapel, regua: reguaPadrao(centro, largura) } });
    return true;
  }

  private telaParaSaida() {
    this.ferramentas.confirmarPendente();
    return this.superficie.telaParaSaida();
  }

  // ---- Papel e transformações --------------------------------------------------------------

  redimensionarPapel(largura: number, altura: number, fundo?: string, dpi?: number) {
    this.papel.redimensionar(largura, altura, fundo, dpi);
  }

  transformarImagem(opcoes: OpcoesTransformacao) {
    this.papel.transformar(opcoes);
  }

  girarImagem(orientacao: OrientacaoImagem) {
    this.papel.girar(orientacao);
  }

  // ---- Seleção, texto e colagem ------------------------------------------------------------

  selectAll() {
    if (!this.disponivel()) return;
    this.colagem.confirmar();
    this.selecao.selecionarTudo();
  }

  inverterSelecao() {
    if (!this.disponivel()) return;
    this.colagem.confirmar();
    this.selecao.inverter();
  }

  deleteSelection() {
    if (!this.disponivel() || !this.selecao.area) return;
    if (this.colagem.descartar()) return;
    this.selecao.apagar();
  }

  crop() {
    if (!this.disponivel() || !this.selecao.area) return;
    this.colagem.confirmar();
    this.selecao.cortarPapel();
  }

  aplicarTexto(configuracao: ConfiguracaoTexto) {
    if (!this.disponivel()) return;
    this.selecao.selecionar(null);
    if (!useEditor.getState().textoEmNovaCamada || !configuracao.texto.trim()) {
      this.executar({ tipo: 'AplicarTexto', configuracao });
      return;
    }
    // Um item só no histórico: a camada nova e o texto dentro dela.
    const nome = `Texto: ${configuracao.texto.trim().split(/\r?\n/)[0].slice(0, 30)}`;
    this.executar({
      tipo: 'Lote',
      rotulo: 'Texto',
      comandos: [
        { tipo: 'NovaCamada', id: novoId('camada'), nome },
        { tipo: 'AplicarTexto', configuracao },
      ],
    });
  }

  async copy(recortar = false) {
    if (!this.disponivel()) return;
    if (!this.selecao.area) {
      this.avisar('Selecione uma parte do desenho primeiro.');
      return;
    }
    this.colagem.confirmar();
    await this.colagem.copiar(recortar, () => this.deleteSelection());
  }

  /** Ctrl+Shift+C: copia a seleção como se vê, com todas as camadas visíveis. */
  async copiarMesclado() {
    if (!this.disponivel()) return;
    if (!this.selecao.area) {
      this.avisar('Selecione uma parte do desenho primeiro.');
      return;
    }
    this.colagem.confirmar();
    const tela = this.telaParaSaida();
    await this.colagem.copiar(
      false,
      () => {},
      (area) =>
        tela
          .getContext('2d', { willReadFrequently: true })!
          .getImageData(area.x, area.y, area.width, area.height),
    );
  }

  async paste() {
    if (!this.disponivel()) return;
    this.colagem.colar();
  }

  async colarCopiaIgual(pixels: PixelBuffer) {
    if (!this.colagem.igualACopia(pixels)) return false;
    await this.paste();
    return true;
  }

  colarImagem(pixels: PixelBuffer, aumentar = false, nomeCamada?: string) {
    if (!this.disponivel()) return;
    this.ferramentas.confirmarPendente();
    this.colagem.colarImagem(pixels, aumentar, nomeCamada);
  }

  obterReferenciaForma(): ReturnType<EditorApi['obterReferenciaForma']> {
    const ativa = this.ferramentas.formaPendente();
    if (ativa) return referenciaDaForma(ativa);
    const daImagem = this.colagem.ativa ? this.colagem.referencia() : this.selecao.referencia();
    if (daImagem) return daImagem;
    return this.ultimaForma ? referenciaDaForma(this.ultimaForma) : null;
  }

  /** Arquivo com camadas aberto: troca o documento e recomeça o histórico. */
  substituirDocumento(dados: DocumentoComCamadas) {
    this.ferramentas.cancelarPreenchimento();
    this.geracaoDoPapel++;
    const { doc } = this;
    doc.name = dados.nome;
    doc.dpi = dados.dpi;
    doc.preencherPapel(dados.largura, dados.altura, 'transparent');
    doc.aplicarEstrutura(dados.estrutura);
    useEditor.getState().set({ guiasDoPapel: dados.guias ?? SEM_GUIAS, guiaNova: null });
    for (const [chave, canvas] of dados.pixels) {
      const alvo = alvoDaChave(chave);
      if (!doc.existe(alvo)) continue;
      const contexto = doc.contexto(alvo);
      contexto.clearRect(0, 0, doc.width, doc.height);
      contexto.drawImage(canvas, 0, 0);
    }
    this.comandos.historico.clear();
    this.superficie.compor();
    for (const camada of doc.layers) {
      if (!camada.ajuste) this.persistencia.marcar(chaveDoAlvo({ camada: camada.id }), null);
      if (camada.mascara)
        this.persistencia.marcar(chaveDoAlvo({ camada: camada.id, mascara: true }), null);
    }
    this.persistencia.marcarDescricao();
    this.revisao++;
    this.fit();
    this.notificar();
    const camadas = doc.layers.length;
    this.avisar(
      [
        `"${dados.nome}" aberto com ${camadas} ${camadas === 1 ? 'camada' : 'camadas'}.`,
        ...dados.avisos,
      ].join(' '),
    );
  }

  // ---- Camadas ---------------------------------------------------------------------------

  mostrarPreviaAjuste(previa?: PreviaAjuste) {
    if (previa && !this.disponivel()) return;
    this.superficie.mostrarPreviaAjuste(previa);
  }

  /** Comandos do painel de camadas. Confirma antes o que estiver pendente (forma, texto, colagem). */
  executarCamada(comando: ComandoCamada | Extract<Comando, { tipo: 'Lote' }>) {
    if (!this.disponivel()) return false;
    this.ferramentas.confirmarPendente();
    return medicaoAtiva
      ? medirOperacao('camada', () => this.executar(comando))
      : this.executar(comando);
  }

  /** Alinha os pixels da camada ativa a uma borda ou ao centro do papel. */
  alinharAtiva(lado: 'esquerda' | 'centro-h' | 'direita' | 'topo' | 'centro-v' | 'base') {
    const camada = this.doc.activeLayer;
    const limites = limitesDosPixels(this.doc.lerPixels(undefined, { camada: camada.id }));
    if (!limites) {
      this.avisar('A camada está vazia: não há o que alinhar.');
      return false;
    }
    const { width, height } = this.doc;
    const dx =
      lado === 'esquerda'
        ? -limites.x
        : lado === 'direita'
          ? width - (limites.x + limites.width)
          : lado === 'centro-h'
            ? Math.round((width - limites.width) / 2) - limites.x
            : 0;
    const dy =
      lado === 'topo'
        ? -limites.y
        : lado === 'base'
          ? height - (limites.y + limites.height)
          : lado === 'centro-v'
            ? Math.round((height - limites.height) / 2) - limites.y
            : 0;
    return this.executarCamada({ tipo: 'DeslocarCamada', id: camada.id, dx, dy });
  }

  /**
   * Distribui as camadas escolhidas (3 ou mais, com pixels): espaços iguais entre elas na
   * direção pedida. Um item só no histórico.
   */
  distribuirCamadas(ids: readonly string[], eixo: EixoDistribuicao) {
    const itens = ids.flatMap((id) => {
      const limites = limitesDosPixels(this.doc.lerPixels(undefined, { camada: id }));
      return limites ? [{ id, limites }] : [];
    });
    if (itens.length < 3) {
      this.avisar('Escolha 3 ou mais camadas com desenho (Ctrl+clique na lista) para distribuir.');
      return false;
    }
    const movimentos = planoDeDistribuicao(itens, eixo);
    if (!movimentos.length) {
      this.avisar('As camadas já estão distribuídas por igual.');
      return false;
    }
    return this.executarCamada({
      tipo: 'Lote',
      rotulo: 'Distribuir camadas',
      comandos: movimentos.map(({ id, dx, dy }) => ({
        tipo: 'DeslocarCamada' as const,
        id,
        dx,
        dy,
      })),
    });
  }

  /** Ctrl+G: põe a camada ativa num grupo novo. */
  agruparAtiva() {
    const ativa = this.doc.activeLayer;
    if (ativa.grupo) return false;
    return this.executarCamada({
      tipo: 'AgruparCamadas',
      ids: [ativa.id],
      grupoId: novoId('grupo'),
      nome: `Grupo ${this.doc.grupos.length + 1}`,
    });
  }

  novaCamada() {
    const total = this.doc.layers.length;
    return this.executarCamada({
      tipo: 'NovaCamada',
      id: novoId('camada'),
      nome: `Camada ${total}`,
    });
  }

  /**
   * Imagem de fora como camada nova, centralizada. Maior que o papel: é reduzida para caber,
   * mantendo a proporção (a original não é cortada).
   */
  importarComoCamada(pixels: PixelBuffer, nome: string) {
    return this.inserirImagemComoCamada(pixels, nome);
  }

  contextoIA(): string {
    return `${this.doc.id}:${this.geracaoDoPapel}`;
  }

  capturarPapelRabi(): FonteRabi | null {
    if (!this.disponivel() || this.colagem.ativa || this.ferramentas.ativa.temPendente?.()) {
      return null;
    }
    const fonte = this.compostoConfirmado();
    const escala = Math.min(1, 512 / Math.max(this.doc.width, this.doc.height));
    const tela = document.createElement('canvas');
    tela.width = Math.max(1, Math.round(this.doc.width * escala));
    tela.height = Math.max(1, Math.round(this.doc.height * escala));
    tela.getContext('2d')!.drawImage(fonte, 0, 0, tela.width, tela.height);
    return { tela, contexto: this.contextoIA(), revisao: this.revisaoAtual() };
  }

  aplicarGuiaRabi(entrada: unknown, origem?: Pick<FonteRabi, 'contexto' | 'revisao'>): boolean {
    if (
      !this.disponivel() ||
      this.colagem.ativa ||
      this.ferramentas.ativa.temPendente?.() ||
      this.calculoFiltro ||
      this.resultadoFiltro ||
      (origem && (origem.contexto !== this.contextoIA() || origem.revisao !== this.revisaoAtual()))
    )
      return false;

    const passos = validarPlanoDesenho(entrada, this.doc, 2);
    const guia = novoId('camada');
    const pratica = novoId('camada');
    return this.executar({
      tipo: 'Lote',
      rotulo: 'Guia do Rabi',
      comandos: [
        {
          tipo: 'NovaCamada',
          id: guia,
          nome: 'Guia do Rabi',
          acimaDe: this.doc.layers.at(-1)?.id,
          propriedades: { grupo: '' },
        },
        ...passos.map(({ comando }) => comando),
        { tipo: 'AlterarCamada', id: guia, propriedades: { opacity: 0.28, locked: true } },
        { tipo: 'NovaCamada', id: pratica, nome: 'Prática com Rabi', acimaDe: guia },
      ],
    });
  }

  iniciarDesenhoAgente(entrada: unknown): SessaoDesenhoAgente | null {
    const prontoParaDesenhar = () =>
      this.disponivel() &&
      !this.colagem.ativa &&
      !this.ferramentas.ativa.temPendente?.() &&
      !this.calculoFiltro &&
      !this.resultadoFiltro;
    if (!prontoParaDesenhar()) return null;

    const passos = validarPlanoDesenho(entrada, this.doc);
    const contexto = this.contextoIA();
    const camada = novoId('camada');
    let alvo = this.doc.alvoAtivo();
    let revisao = this.revisaoAtual();
    let indice = 0;
    let interrompida = false;

    return {
      camada,
      rotulos: passos.map(({ rotulo }) => rotulo),
      executarProximo: () => {
        const passo = passos[indice];
        const atual = this.doc.alvoAtivo();
        if (
          !passo ||
          interrompida ||
          !prontoParaDesenhar() ||
          this.contextoIA() !== contexto ||
          this.revisaoAtual() !== revisao ||
          chaveDoAlvo(atual) !== chaveDoAlvo(alvo)
        ) {
          interrompida = true;
          return false;
        }

        const comandos: Comando[] = [passo.comando];
        if (indice === 0) {
          comandos.unshift({
            tipo: 'NovaCamada',
            id: camada,
            nome: 'Desenhe pra mim',
            acimaDe: this.doc.layers.at(-1)?.id,
            // A camada do agente fica acima do desenho, inclusive quando a última está em grupo.
            propriedades: { grupo: '' },
          });
        }
        interrompida = !this.executar({ tipo: 'Lote', rotulo: passo.rotulo, comandos });
        if (interrompida) {
          throw new Error('Esta etapa não alterou o desenho. Gere outra sequência para continuar.');
        }
        indice++;
        revisao = this.revisaoAtual();
        alvo = this.doc.alvoAtivo();
        return true;
      },
    };
  }

  /** Copia o composto confirmado quando um movimento pendente oculta uma camada. */
  private compostoConfirmado(area?: Rect): HTMLCanvasElement {
    const { doc } = this;
    if (!doc.layers.some((camada) => camada.foraDaTela)) return this.superficie.telaParaSaida();
    const fonte = document.createElement('canvas');
    fonte.width = doc.width;
    fonte.height = doc.height;
    comporDocumento(
      {
        width: doc.width,
        height: doc.height,
        layers: doc.layers.map((camada) =>
          camada.foraDaTela ? { ...camada, foraDaTela: false } : camada,
        ),
        grupos: doc.grupos,
        activeLayerId: doc.activeLayerId,
        activeLayer: doc.activeLayer,
      },
      fonte,
      area,
    );
    return fonte;
  }

  /** Captura o composto confirmado sem tocar nas ferramentas ou nas camadas originais. */
  prepararFonteIA(maxLado = 1024): HTMLCanvasElement | null {
    if (!this.disponivel() || !Number.isFinite(maxLado) || maxLado < 1) return null;
    const { doc } = this;
    const papel = { x: 0, y: 0, width: doc.width, height: doc.height };
    const area = this.selecao.area ? limitarArea(this.selecao.area, doc) : papel;
    if (!area) return null;
    const fonte = this.compostoConfirmado(area);

    const escala = Math.min(1, Math.floor(maxLado) / Math.max(area.width, area.height));
    const largura = Math.max(1, Math.round(area.width * escala));
    const altura = Math.max(1, Math.round(area.height * escala));
    const { mascara } = this.selecao;
    const recorte = document.createElement('canvas');
    recorte.width = mascara ? area.width : largura;
    recorte.height = mascara ? area.height : altura;
    const grafico = recorte.getContext('2d')!;
    if (mascara) {
      // Primeiro retira os pixels de fora da seleção. Depois pode interpolar o recorte ao reduzir.
      grafico.translate(-area.x, -area.y);
      grafico.clip(caminhoDaSelecao(area, mascara), 'evenodd');
      grafico.translate(area.x, area.y);
    }
    grafico.drawImage(
      fonte,
      area.x,
      area.y,
      area.width,
      area.height,
      0,
      0,
      recorte.width,
      recorte.height,
    );
    if (!mascara || escala === 1) return recorte;
    const reduzido = document.createElement('canvas');
    reduzido.width = largura;
    reduzido.height = altura;
    reduzido.getContext('2d')!.drawImage(recorte, 0, 0, largura, altura);
    recorte.width = recorte.height = 1;
    return reduzido;
  }

  obterFonteIALocal(): FonteIALocal | null {
    if (!this.disponivel()) return null;
    const fonte = this.compostoConfirmado();
    let tela = fonte;
    if (fonte === this.tela) {
      tela = document.createElement('canvas');
      tela.width = fonte.width;
      tela.height = fonte.height;
      const grafico = tela.getContext('2d', { willReadFrequently: true });
      if (!grafico) return null;
      grafico.drawImage(fonte, 0, 0);
    }
    const { area, mascara } = this.selecao;
    return {
      tela,
      contexto: this.contextoIA(),
      revisao: this.revisao,
      selecao: area ? structuredClone({ area, mascara }) : null,
    };
  }

  private fonteIALocalValida(fonte: FonteIALocal): boolean {
    return (
      this.disponivel() &&
      fonte.contexto === this.contextoIA() &&
      fonte.revisao === this.revisao &&
      fonte.tela.width === this.doc.width &&
      fonte.tela.height === this.doc.height &&
      !this.colagem.ativa &&
      !this.ferramentas.ativa.temPendente?.()
    );
  }

  aplicarSelecaoIALocal(fonte: FonteIALocal, mascara: Uint8Array): boolean {
    const { width, height } = this.doc;
    if (!this.fonteIALocalValida(fonte) || mascara.length !== width * height) return false;
    const selecao = selecaoDaMascara(mascara, { x: 0, y: 0, width, height });
    if (selecao === 'limite') {
      this.avisar('Essa seleção tem detalhes demais para virar um contorno.');
      return false;
    }
    if (!selecao) return false;
    useEditor.getState().setTool('select');
    this.selecao.selecionar(selecao.area, selecao.mascara);
    return true;
  }

  aplicarImagemIALocal(
    fonte: FonteIALocal,
    pixels: PixelBuffer,
    operacao: OperacaoImagemIALocal,
  ): boolean {
    const { width, height, data } = pixels;
    if (
      !this.fonteIALocalValida(fonte) ||
      !dimensoesValidas(width, height) ||
      data.length !== width * height * 4
    )
      return false;

    const { doc } = this;
    const fator = width / doc.width;
    if (height !== doc.height * fator || (operacao === 'ampliar' ? fator !== 3 : fator !== 1))
      return false;

    const rotulo = ROTULOS_IA_LOCAL[operacao];
    const comandos: Comando[] = [];
    if (operacao === 'ampliar') {
      comandos.push({
        tipo: 'RedimensionarPapel',
        largura: width,
        altura: height,
        fundo: '#ffffff',
      });
    }
    const gruposOcultos = new Set(doc.grupos.filter((grupo) => !grupo.visible).map(({ id }) => id));
    for (const camada of doc.layers) {
      if (!camada.visible || (camada.grupo && gruposOcultos.has(camada.grupo))) continue;
      comandos.push({ tipo: 'AlterarCamada', id: camada.id, propriedades: { visible: false } });
    }
    comandos.push({
      tipo: 'NovaCamada',
      id: novoId('camada'),
      acimaDe: doc.layers.at(-1)?.id,
      nome: rotulo,
      propriedades: { grupo: '' },
      imagem: serializarImagem(pixels),
    });
    // Produto composto substitui a vista. As camadas de origem ficam ocultas e todo o resultado
    // (inclusive o tamanho anterior) volta com um único Desfazer.
    const mudou = this.executar({ tipo: 'Lote', rotulo, comandos });
    if (mudou) {
      this.selecao.selecionar(null);
      if (operacao === 'ampliar') this.fit();
    }
    return mudou;
  }

  adicionarImagemIA(imagem: PixelBuffer, origem: MetadadosIA, contexto: string): boolean {
    if (contexto !== this.contextoIA()) return false;
    const dados = metadadosIASeguros(origem);
    if (
      !dados ||
      !dimensoesValidas(imagem.width, imagem.height) ||
      imagem.data.length !== imagem.width * imagem.height * 4
    )
      return false;
    const nome = dados.operacao === 'gerar' ? 'Imagem gerada por IA' : 'Imagem editada por IA';
    return this.inserirImagemComoCamada(imagem, nome, dados);
  }

  private inserirImagemComoCamada(pixels: PixelBuffer, nome: string, origemIA?: MetadadosIA) {
    if (!this.disponivel()) return false;
    let imagem = pixels;
    const escala = Math.min(1, this.doc.width / pixels.width, this.doc.height / pixels.height);
    if (escala < 1) {
      imagem = redimensionarEInclinar(
        pixels,
        Math.max(1, Math.round(pixels.width * escala)),
        Math.max(1, Math.round(pixels.height * escala)),
        0,
        0,
      );
      this.avisar('A imagem era maior que o papel e foi reduzida para caber, numa camada nova.');
    }
    const id = novoId('camada');
    const mudou = this.executarCamada({
      tipo: 'NovaCamada',
      id,
      nome,
      ...(origemIA ? { origemIA, acimaDe: this.doc.layers.at(-1)?.id } : {}),
      imagem: serializarImagem(imagem),
      x: Math.round((this.doc.width - imagem.width) / 2),
      y: Math.round((this.doc.height - imagem.height) / 2),
    });
    if (mudou && escala === 1)
      this.avisar(`"${nome}" entrou numa camada nova. Use Mover (V) para posicionar.`);
    return mudou;
  }

  /** Troca a camada ativa (não entra no histórico). Com `mascara`, passa a pintar na máscara. */
  ativarCamada(id: string, mascara = false) {
    const camada = this.doc.camada(id);
    if (!camada || !this.disponivel()) return;
    this.ferramentas.confirmarPendente();
    this.doc.activeLayerId = id;
    this.doc.editandoMascara = mascara && Boolean(camada.mascara);
    this.persistencia.marcarDescricao();
    this.notificar();
  }

  /** Máscara nova na camada. Com seleção, só a área selecionada (laço incluído) fica visível. */
  adicionarMascara(id: string) {
    const area = this.selecao.area ?? undefined;
    return this.executarCamada({
      tipo: 'AdicionarMascara',
      id,
      ...(area ? { area, mascara: this.selecao.mascara } : {}),
    });
  }

  /** Desenha a miniatura de uma camada (ou da máscara) num canvas pequeno do painel. */
  miniatura(id: string, destino: HTMLCanvasElement, mascara = false) {
    const camada = this.doc.camada(id);
    const origem = mascara ? camada?.mascara : camada?.canvas;
    const contexto = destino.getContext('2d');
    if (!origem || !contexto) return;
    contexto.clearRect(0, 0, destino.width, destino.height);
    const escala = Math.min(destino.width / origem.width, destino.height / origem.height);
    const largura = origem.width * escala;
    const altura = origem.height * escala;
    contexto.drawImage(
      origem,
      (destino.width - largura) / 2,
      (destino.height - altura) / 2,
      largura,
      altura,
    );
  }

  // ---- Internos ----------------------------------------------------------------------------

  private cancelarGuia() {
    const estado = useEditor.getState();
    if (!estado.guiaNova) return false;
    estado.set({ guiaNova: null });
    return true;
  }

  private edicaoAplicada(incluirEfeitos = false) {
    const { ultimasAlteracoes, estruturaMudou, ultimaAlteracao, guiasMudaram } = this.comandos;
    const trecho =
      incluirEfeitos && ultimaAlteracao
        ? areaDaPreviaFiltro(this.doc, ultimaAlteracao)
        : ultimaAlteracao;
    if (!guiasMudaram || estruturaMudou || ultimasAlteracoes.length)
      this.superficie.compor(trecho ?? undefined);
    for (const { alvo, area } of ultimasAlteracoes)
      this.persistencia.marcar(chaveDoAlvo(alvo), area);
    if (estruturaMudou) this.persistencia.marcarDescricao();
    this.revisao++;
    this.notificar();
  }

  private opcoesMudaram(
    atual: ReturnType<typeof useEditor.getState>,
    anterior: ReturnType<typeof useEditor.getState>,
  ) {
    if (atual.zoom !== anterior.zoom && !this.ajustandoZoom) this.acompanharAjuste = false;
    if (!this.pronto) return;
    // Zoom "ajustado à janela": girar a vista reajusta para o papel girado caber.
    if (atual.rotacaoVista !== anterior.rotacaoVista && this.acompanharAjuste) this.fit();
    if (this.colagem.ativa) {
      if (
        atual.selecaoTransparente !== anterior.selecaoTransparente ||
        atual.color2 !== anterior.color2
      ) {
        this.colagem.atualizarRecorte();
      } else if (atual.zoom !== anterior.zoom) {
        this.colagem.mostrar();
      }
    }
    this.ferramentas.opcoesMudaram(atual, anterior);
    // Guias e régua vão junto no salvamento automático.
    if (atual.guiasDoPapel !== anterior.guiasDoPapel) this.persistencia.marcarDescricao();
  }
}
