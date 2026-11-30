import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import type { DocumentInfo, EditorApi } from '../../canvas/CanvasSurface';
import { useEditor } from '../store';
import { useT } from '../../i18n';
import { AjusteCamadaDialog, type AlvoDialogoAjuste } from './AjusteCamadaDialog';
import {
  MODOS_MESCLAGEM,
  type Grupo,
  type EfeitosCamada,
  novoId,
  type ModoMesclagem,
  type PropriedadesCamada,
} from '../../document/camadas';

interface CamadasPainelProps {
  info: DocumentInfo;
  editor: RefObject<EditorApi | null>;
  onEditarAscii(id: string): void;
}

/** Miniatura que se redesenha no máximo 4 vezes por segundo enquanto se desenha. */
function Miniatura({
  editor,
  id,
  mascara = false,
  revisao,
}: {
  editor: RefObject<EditorApi | null>;
  id: string;
  mascara?: boolean;
  revisao: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ultima = useRef(0);
  useEffect(() => {
    const desenhar = () => {
      ultima.current = performance.now();
      if (canvas.current) editor.current?.miniatura(id, canvas.current, mascara);
    };
    const espera = Math.max(0, 250 - (performance.now() - ultima.current));
    const timer = window.setTimeout(desenhar, espera);
    return () => window.clearTimeout(timer);
  }, [editor, id, mascara, revisao]);
  return (
    <canvas ref={canvas} className="camada-miniatura" width={44} height={30} aria-hidden="true" />
  );
}

/** Painel de camadas: lista (a de cima primeiro), propriedades da ativa e ações. */
export function CamadasPainel({ info, editor, onEditarAscii }: CamadasPainelProps) {
  const t = useT();
  const { estrutura, revisao } = info;
  const formasEmNovaCamada = useEditor((estado) => estado.formasEmNovaCamada);
  const [renomeando, setRenomeando] = useState<string | null>(null);
  const [arrastada, setArrastada] = useState<string | null>(null);
  const [extras, setExtras] = useState<string[]>([]);
  const [dialogoAjuste, definirDialogoAjuste] = useState<AlvoDialogoAjuste | null>(null);
  const botoesCamada = useRef(new Map<string, HTMLButtonElement>());
  const focoAposRenomear = useRef<string | null>(null);
  const cancelarNome = useRef(false);
  const opacidade = useRef<HTMLInputElement>(null);
  const camadas = [...estrutura.camadas].reverse();
  // Grupos aparecem como cabeçalho acima da camada mais alta deles; recolhidos escondem as camadas.
  const gruposPorId = new Map(estrutura.grupos.map((grupo) => [grupo.id, grupo]));
  const vistos = new Set<string>();
  const linhas = camadas.flatMap((camada) => {
    const grupo = camada.grupo ? gruposPorId.get(camada.grupo) : undefined;
    const itens: (
      | { tipo: 'grupo'; grupo: Grupo }
      | { tipo: 'camada'; camada: PropriedadesCamada }
    )[] = [];
    if (grupo && !vistos.has(grupo.id)) {
      vistos.add(grupo.id);
      itens.push({ tipo: 'grupo', grupo });
    }
    if (!grupo?.recolhido) itens.push({ tipo: 'camada', camada });
    return itens;
  });
  const posicaoAtiva = estrutura.camadas.findIndex((camada) => camada.id === estrutura.ativa);
  const ativa = estrutura.camadas[posicaoAtiva];
  useLayoutEffect(() => {
    if (ativa && opacidade.current)
      opacidade.current.value = String(Math.round(ativa.opacity * 100));
  }, [ativa?.id, ativa?.opacity]);
  useLayoutEffect(() => {
    const id = focoAposRenomear.current;
    if (!id || renomeando) return;
    focoAposRenomear.current = null;
    botoesCamada.current.get(id)?.focus();
  }, [renomeando]);
  // Ctrl/Shift+clique: outras camadas escolhidas junto com a ativa (para distribuir).
  const escolhidas = [
    ...new Set(
      [estrutura.ativa, ...extras].filter((id) => estrutura.camadas.some((c) => c.id === id)),
    ),
  ];
  function escolher(id: string, evento: { ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }) {
    if (evento.shiftKey) {
      const ids = estrutura.camadas.map((c) => c.id);
      const de = ids.indexOf(estrutura.ativa);
      const ate = ids.indexOf(id);
      setExtras(ids.slice(Math.min(de, ate), Math.max(de, ate) + 1));
      return;
    }
    if (evento.ctrlKey || evento.metaKey) {
      if (id === estrutura.ativa) return;
      setExtras((atuais) =>
        atuais.includes(id) ? atuais.filter((item) => item !== id) : [...atuais, id],
      );
      return;
    }
    setExtras([]);
    api()?.ativarCamada(id);
  }
  const api = () => editor.current;
  const alterar = (id: string, propriedades: Partial<PropriedadesCamada>) =>
    api()?.executarCamada({ tipo: 'AlterarCamada', id, propriedades });

  function iniciarRenomear(id: string) {
    cancelarNome.current = false;
    setRenomeando(id);
  }

  function teclaDaCamada(evento: KeyboardEvent<HTMLButtonElement>, camada: PropriedadesCamada) {
    if (evento.key === 'F2') {
      evento.preventDefault();
      evento.stopPropagation();
      iniciarRenomear(camada.id);
      return;
    }
    if (evento.key === ' ' || evento.key === 'Enter') {
      evento.stopPropagation();
      if (evento.ctrlKey || evento.metaKey || evento.shiftKey) {
        evento.preventDefault();
        escolher(camada.id, evento);
      } else if (evento.key === 'Enter' && camada.ajuste && !camada.locked) {
        evento.preventDefault();
        definirDialogoAjuste({ id: camada.id, ajuste: camada.ajuste });
      }
      return;
    }
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(evento.key)) return;
    evento.preventDefault();
    evento.stopPropagation();
    const ids = linhas.flatMap((linha) => (linha.tipo === 'camada' ? [linha.camada.id] : []));
    const atual = ids.indexOf(camada.id);
    const indices: Record<string, number> = {
      ArrowUp: Math.max(0, atual - 1),
      ArrowDown: Math.min(ids.length - 1, atual + 1),
      Home: 0,
      End: ids.length - 1,
    };
    botoesCamada.current.get(ids[indices[evento.key]])?.focus();
  }

  return (
    <section className="camadas-painel" aria-label={t('Camadas')}>
      <div className="section-heading">
        {t('Camadas')} <span>{estrutura.camadas.length}</span>
      </div>
      <ul
        className="camadas-lista"
        role="list"
        aria-label={t('Lista de camadas')}
        onKeyDown={(evento) => {
          if (
            (evento.key === 'Enter' || evento.key === ' ') &&
            evento.target instanceof HTMLButtonElement
          ) {
            evento.stopPropagation();
          }
        }}
      >
        {linhas.map((linha) => {
          if (linha.tipo === 'grupo')
            return <CabecalhoGrupo key={linha.grupo.id} grupo={linha.grupo} api={api} />;
          const { camada } = linha;
          const selecionada = camada.id === estrutura.ativa;
          const escolhida = escolhidas.includes(camada.id);
          return (
            <li
              key={camada.id}
              data-selecionada={escolhida ? '' : undefined}
              className={`camada-item ${camada.grupo ? 'no-grupo' : ''} ${selecionada ? 'selecionada' : ''} ${escolhida && !selecionada ? 'escolhida' : ''} ${arrastada === camada.id ? 'arrastando' : ''}`}
              style={camada.etiqueta ? { borderLeftColor: camada.etiqueta } : undefined}
              draggable
              onDragStart={() => setArrastada(camada.id)}
              onDragEnd={() => setArrastada(null)}
              onDragOver={(evento) => evento.preventDefault()}
              onDrop={(evento) => {
                evento.preventDefault();
                if (!arrastada || arrastada === camada.id) return;
                const posicao = estrutura.camadas.findIndex((item) => item.id === camada.id);
                api()?.executarCamada({
                  tipo: 'MoverCamada',
                  id: arrastada,
                  posicao,
                  grupo: camada.grupo ?? null,
                });
                setArrastada(null);
              }}
              onClick={(evento) => escolher(camada.id, evento)}
            >
              <button
                type="button"
                className="camada-olho"
                aria-label={t(camada.visible ? 'Ocultar {nome}' : 'Mostrar {nome}', {
                  nome: camada.name,
                })}
                title={t(camada.visible ? 'Ocultar (Alt+clique: mostrar só esta)' : 'Mostrar')}
                onClick={(evento) => {
                  evento.stopPropagation();
                  if (evento.altKey) {
                    api()?.executarCamada({
                      tipo: 'Lote',
                      rotulo: 'Mostrar só esta camada',
                      comandos: estrutura.camadas.map((outra) => ({
                        tipo: 'AlterarCamada' as const,
                        id: outra.id,
                        propriedades: { visible: outra.id === camada.id },
                      })),
                    });
                  } else alterar(camada.id, { visible: !camada.visible });
                }}
              >
                {camada.visible ? '👁' : '–'}
              </button>
              {camada.ajuste ? (
                <span className="camada-miniatura" aria-hidden="true" title={t('Camada de ajuste')}>
                  ±
                </span>
              ) : (
                <Miniatura editor={editor} id={camada.id} revisao={revisao} />
              )}
              {camada.temMascara && (
                <button
                  type="button"
                  className={`camada-mascara ${selecionada && estrutura.editandoMascara ? 'editando' : ''} ${camada.mascaraAtiva === false ? 'desligada' : ''}`}
                  aria-label={t('Máscara de {nome}', { nome: camada.name })}
                  aria-pressed={selecionada && estrutura.editandoMascara}
                  title={t('Clique: pintar na máscara. Shift+clique: ligar ou desligar.')}
                  onClick={(evento) => {
                    evento.stopPropagation();
                    if (evento.shiftKey)
                      alterar(camada.id, { mascaraAtiva: camada.mascaraAtiva === false });
                    else api()?.ativarCamada(camada.id, true);
                  }}
                >
                  <Miniatura editor={editor} id={camada.id} mascara revisao={revisao} />
                </button>
              )}
              {renomeando === camada.id ? (
                <input
                  className="camada-nome-campo"
                  aria-label={t('Nome da camada')}
                  defaultValue={camada.name}
                  autoFocus
                  maxLength={60}
                  onClick={(evento) => evento.stopPropagation()}
                  onBlur={(evento) => {
                    const nome = evento.target.value.trim();
                    if (!cancelarNome.current && nome && nome !== camada.name)
                      alterar(camada.id, { name: nome });
                    setRenomeando(null);
                  }}
                  onKeyDown={(evento) => {
                    evento.stopPropagation();
                    if (evento.key !== 'Enter' && evento.key !== 'Escape') return;
                    evento.preventDefault();
                    focoAposRenomear.current = camada.id;
                    if (evento.key === 'Enter') evento.currentTarget.blur();
                    else {
                      cancelarNome.current = true;
                      setRenomeando(null);
                    }
                  }}
                />
              ) : (
                <button
                  type="button"
                  className="camada-nome camada-selecionar"
                  aria-label={camada.name}
                  aria-pressed={escolhida}
                  aria-current={selecionada || undefined}
                  ref={(botao) => {
                    if (botao) botoesCamada.current.set(camada.id, botao);
                    else botoesCamada.current.delete(camada.id);
                  }}
                  onKeyDown={(evento) => teclaDaCamada(evento, camada)}
                  onDoubleClick={() => {
                    if (camada.ajuste && !camada.locked)
                      definirDialogoAjuste({ id: camada.id, ajuste: camada.ajuste });
                    else iniciarRenomear(camada.id);
                  }}
                >
                  {camada.recorte && (
                    <span title={t('Máscara de recorte')} aria-hidden="true">
                      ↳{' '}
                    </span>
                  )}
                  {camada.name}
                  {camada.opacity < 1 && <small> {Math.round(camada.opacity * 100)}%</small>}
                </button>
              )}
              <button
                type="button"
                className="camada-cadeado"
                aria-label={t(camada.locked ? 'Desbloquear {nome}' : 'Bloquear {nome}', {
                  nome: camada.name,
                })}
                title={camada.locked ? 'Desbloquear' : 'Bloquear'}
                onClick={(evento) => {
                  evento.stopPropagation();
                  alterar(camada.id, { locked: !camada.locked });
                }}
              >
                {camada.locked ? '🔒' : '🔓'}
              </button>
            </li>
          );
        })}
      </ul>

      {ativa && (
        <div className="camada-propriedades">
          <label>
            {t('Opacidade')}
            <input
              type="range"
              min="0"
              max="100"
              aria-label={t('Opacidade da camada')}
              ref={opacidade}
              defaultValue={Math.round(ativa.opacity * 100)}
              onPointerUp={(evento) =>
                alterar(ativa.id, { opacity: Number(evento.currentTarget.value) / 100 })
              }
              onKeyUp={(evento) =>
                alterar(ativa.id, { opacity: Number(evento.currentTarget.value) / 100 })
              }
            />
          </label>
          <label>
            {t('Modo')}
            <select
              aria-label={t('Modo de mesclagem')}
              value={ativa.modo}
              disabled={Boolean(ativa.ajuste)}
              onChange={(evento) =>
                alterar(ativa.id, { modo: evento.target.value as ModoMesclagem })
              }
            >
              {Object.entries(MODOS_MESCLAGEM).map(([valor, { nome }]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
          <div className="camada-opcoes">
            <label title={t('Pinta só onde já existe pixel (ótimo para colorir desenhos)')}>
              <input
                type="checkbox"
                checked={ativa.bloqueioTransparencia}
                disabled={Boolean(ativa.ajuste)}
                onChange={(evento) =>
                  alterar(ativa.id, { bloqueioTransparencia: evento.target.checked })
                }
              />
              {t('Travar transparência')}
            </label>
            <label title={t('Só aparece dentro dos pixels da camada de baixo')}>
              <input
                type="checkbox"
                checked={Boolean(ativa.recorte)}
                disabled={estrutura.camadas[0]?.id === ativa.id}
                onChange={(evento) => alterar(ativa.id, { recorte: evento.target.checked })}
              />
              {t('Recortar pela de baixo')}
            </label>
            <label title={t('Cada forma confirmada entra numa camada própria')}>
              <input
                type="checkbox"
                checked={formasEmNovaCamada}
                onChange={(evento) =>
                  useEditor.getState().set({ formasEmNovaCamada: evento.target.checked })
                }
              />
              {t('Formas em nova camada')}
            </label>
          </div>
        </div>
      )}

      {ativa && !ativa.ajuste && (
        <label className="camada-alinhar">
          {t('Alinhar ao papel')}
          <select
            aria-label={t('Alinhar ao papel')}
            value=""
            onChange={(evento) => {
              const lado = evento.target.value as Parameters<EditorApi['alinharAtiva']>[0];
              if (lado) api()?.alinharAtiva(lado);
            }}
          >
            <option value="">{t('Escolha…')}</option>
            <option value="esquerda">{t('À esquerda')}</option>
            <option value="centro-h">{t('Ao centro (horizontal)')}</option>
            <option value="direita">{t('À direita')}</option>
            <option value="topo">{t('Ao topo')}</option>
            <option value="centro-v">{t('Ao meio (vertical)')}</option>
            <option value="base">{t('À base')}</option>
          </select>
        </label>
      )}
      {escolhidas.length > 1 && (
        <div className="camadas-distribuir" role="group" aria-label={t('Várias camadas')}>
          <span>{escolhidas.length} camadas</span>
          <button
            type="button"
            disabled={escolhidas.length < 3}
            title={t('Espaços iguais na horizontal (as das pontas ficam paradas)')}
            onClick={() => api()?.distribuirCamadas(escolhidas, 'horizontal')}
          >
            Distribuir ↔
          </button>
          <button
            type="button"
            disabled={escolhidas.length < 3}
            title={t('Espaços iguais na vertical (as das pontas ficam paradas)')}
            onClick={() => api()?.distribuirCamadas(escolhidas, 'vertical')}
          >
            Distribuir ↕
          </button>
        </div>
      )}
      {ativa && !ativa.ajuste && <EfeitosDaCamada camada={ativa} alterar={alterar} api={api} />}

      <div className="camadas-acoes" role="toolbar" aria-label={t('Ações de camada')}>
        {ativa?.ajuste && (
          <>
            <button
              type="button"
              disabled={ativa.locked}
              onClick={() => definirDialogoAjuste({ id: ativa.id, ajuste: ativa.ajuste })}
            >
              {t('Editar ajuste')}
            </button>
            {ativa.temMascara && (
              <button
                type="button"
                onClick={() => api()?.executarCamada({ tipo: 'ExcluirMascara', id: ativa.id })}
              >
                {t('Excluir máscara')}
              </button>
            )}
          </>
        )}
        {ativa?.ascii && (
          <button type="button" disabled={ativa.locked} onClick={() => onEditarAscii(ativa.id)}>
            {t('Editar ASCII')}
          </button>
        )}
        <button
          type="button"
          title={t('Nova camada (Ctrl+Shift+N)')}
          onClick={() => api()?.novaCamada()}
        >
          ＋ Nova
        </button>
        <button type="button" onClick={() => definirDialogoAjuste({ acimaDe: ativa?.id })}>
          {t('Nova camada de ajuste')}
        </button>
        <button
          type="button"
          title={t('Põe a camada ativa num grupo novo (Ctrl+G). Arraste outras camadas para dentro.')}
          disabled={!ativa || Boolean(ativa.grupo)}
          onClick={() => ativa && api()?.agruparAtiva()}
        >
          {t('Agrupar')}
        </button>
        <button
          type="button"
          title={
            ativa?.ajuste
              ? t('Transformação livre disponível para camadas com pixels')
              : t('Transformação livre: mover, escalar e girar (Ctrl+T)')
          }
          disabled={!ativa || Boolean(ativa.ajuste)}
          onClick={() => useEditor.getState().setTool('transform')}
        >
          {t('Transformar')}
        </button>
        <button
          type="button"
          title={t('Duplicar camada (Ctrl+J)')}
          disabled={!ativa}
          onClick={() =>
            ativa &&
            api()?.executarCamada({
              tipo: 'DuplicarCamada',
              id: ativa.id,
              novoId: novoId('camada'),
            })
          }
        >
          {t('Duplicar')}
        </button>
        <button
          type="button"
          title={t('Adicionar máscara (com uma seleção, só a área selecionada fica visível)')}
          disabled={!ativa || ativa.temMascara}
          onClick={() => ativa && api()?.adicionarMascara(ativa.id)}
        >
          {t('Máscara')}
        </button>
        <button
          type="button"
          title={t('Mesclar com a camada de baixo (Ctrl+Shift+M)')}
          disabled={
            posicaoAtiva < 1 ||
            Boolean(ativa?.ajuste || estrutura.camadas[posicaoAtiva - 1]?.ajuste)
          }
          onClick={() => ativa && api()?.executarCamada({ tipo: 'MesclarAbaixo', id: ativa.id })}
        >
          {t('Mesclar')}
        </button>
        <button
          type="button"
          title={t('Excluir camada')}
          disabled={!ativa || estrutura.camadas.length < 2}
          onClick={() => {
            if (!ativa) return;
            if (!window.confirm(`Excluir a camada "${ativa.name}"? Você pode desfazer com Ctrl+Z.`))
              return;
            api()?.executarCamada({ tipo: 'ExcluirCamada', id: ativa.id });
          }}
        >
          {t('Excluir')}
        </button>
      </div>
      {dialogoAjuste && (
        <AjusteCamadaDialog
          alvo={dialogoAjuste}
          editor={editor}
          fechar={() => definirDialogoAjuste(null)}
        />
      )}
    </section>
  );
}

const ADESIVO: EfeitosCamada = {
  contorno: { cor: '#ffffff', espessura: 8, posicao: 'fora' },
  sombra: { cor: '#000000', distancia: 6, angulo: 45, desfoque: 6, opacidade: 0.35 },
};

/** Contorno, sombra e o atalho "Adesivo" (modo de colagem), mais as ações da máscara. */
function EfeitosDaCamada({
  camada,
  alterar,
  api,
}: {
  camada: PropriedadesCamada;
  alterar: (id: string, propriedades: Partial<PropriedadesCamada>) => unknown;
  api: () => EditorApi | null;
}) {
  const t = useT();
  const efeitos = camada.efeitos ?? {};
  const mudar = (novos: EfeitosCamada) => {
    const limpos: EfeitosCamada = {};
    if (novos.contorno) limpos.contorno = novos.contorno;
    if (novos.sombra) limpos.sombra = novos.sombra;
    alterar(camada.id, { efeitos: limpos.contorno || limpos.sombra ? limpos : undefined });
  };
  const contorno = efeitos.contorno ?? { cor: '#ffffff', espessura: 6, posicao: 'fora' as const };
  const sombra = efeitos.sombra ?? {
    cor: '#000000',
    distancia: 6,
    angulo: 45,
    desfoque: 6,
    opacidade: 0.35,
  };
  const numero = (evento: { currentTarget: HTMLInputElement }) =>
    Number(evento.currentTarget.value);
  const temEfeito = Boolean(efeitos.contorno || efeitos.sombra);
  return (
    <details className="camada-efeitos">
      <summary>{t('Efeitos e máscara')}</summary>
      <div className="camada-efeitos-corpo" key={`${camada.id}-${JSON.stringify(efeitos)}`}>
        <button
          type="button"
          className="botao-adesivo"
          title={t('Contorno branco e sombra suave, como um adesivo recortado')}
          onClick={() => mudar(temEfeito ? {} : ADESIVO)}
        >
          {t(temEfeito ? 'Tirar efeitos' : '✨ Virar adesivo')}
        </button>
        <label>
          <input
            type="checkbox"
            checked={Boolean(efeitos.contorno)}
            onChange={(evento) =>
              mudar({ ...efeitos, contorno: evento.target.checked ? contorno : undefined })
            }
          />
          {t('Contorno')}
        </label>
        {efeitos.contorno && (
          <div className="efeito-ajustes">
            <input
              type="color"
              aria-label={t('Cor do contorno')}
              defaultValue={contorno.cor}
              onBlur={(evento) =>
                mudar({ ...efeitos, contorno: { ...contorno, cor: evento.target.value } })
              }
            />
            <input
              type="range"
              min="1"
              max="30"
              aria-label={t('Espessura do contorno')}
              defaultValue={contorno.espessura}
              onPointerUp={(evento) =>
                mudar({ ...efeitos, contorno: { ...contorno, espessura: numero(evento) } })
              }
              onKeyUp={(evento) =>
                mudar({ ...efeitos, contorno: { ...contorno, espessura: numero(evento) } })
              }
            />
            <select
              aria-label={t('Posição do contorno')}
              value={contorno.posicao}
              onChange={(evento) =>
                mudar({
                  ...efeitos,
                  contorno: { ...contorno, posicao: evento.target.value as 'fora' | 'dentro' },
                })
              }
            >
              <option value="fora">{t('Fora')}</option>
              <option value="dentro">{t('Dentro')}</option>
            </select>
          </div>
        )}
        <label>
          <input
            type="checkbox"
            checked={Boolean(efeitos.sombra)}
            onChange={(evento) =>
              mudar({ ...efeitos, sombra: evento.target.checked ? sombra : undefined })
            }
          />
          {t('Sombra')}
        </label>
        {efeitos.sombra && (
          <div className="efeito-ajustes">
            <input
              type="color"
              aria-label={t('Cor da sombra')}
              defaultValue={sombra.cor}
              onBlur={(evento) =>
                mudar({ ...efeitos, sombra: { ...sombra, cor: evento.target.value } })
              }
            />
            <input
              type="range"
              min="0"
              max="40"
              aria-label={t('Distância da sombra')}
              title={t('Distância')}
              defaultValue={sombra.distancia}
              onPointerUp={(evento) =>
                mudar({ ...efeitos, sombra: { ...sombra, distancia: numero(evento) } })
              }
              onKeyUp={(evento) =>
                mudar({ ...efeitos, sombra: { ...sombra, distancia: numero(evento) } })
              }
            />
            <input
              type="range"
              min="0"
              max="30"
              aria-label={t('Desfoque da sombra')}
              title={t('Desfoque')}
              defaultValue={sombra.desfoque}
              onPointerUp={(evento) =>
                mudar({ ...efeitos, sombra: { ...sombra, desfoque: numero(evento) } })
              }
              onKeyUp={(evento) =>
                mudar({ ...efeitos, sombra: { ...sombra, desfoque: numero(evento) } })
              }
            />
          </div>
        )}
        {camada.temMascara && (
          <div className="efeito-mascara">
            <button
              type="button"
              title={t('Junta a máscara aos pixels da camada')}
              onClick={() => api()?.executarCamada({ tipo: 'AplicarMascara', id: camada.id })}
            >
              {t('Aplicar máscara')}
            </button>
            <button
              type="button"
              onClick={() => api()?.executarCamada({ tipo: 'ExcluirMascara', id: camada.id })}
            >
              {t('Excluir máscara')}
            </button>
          </div>
        )}
      </div>
    </details>
  );
}

/** Cabeçalho de um grupo: recolher, mostrar ou ocultar, renomear e desagrupar. */
function CabecalhoGrupo({ grupo, api }: { grupo: Grupo; api: () => EditorApi | null }) {
  const t = useT();
  const [renomeando, setRenomeando] = useState(false);
  const botaoNome = useRef<HTMLButtonElement>(null);
  const restaurarFoco = useRef(false);
  const cancelarNome = useRef(false);
  useLayoutEffect(() => {
    if (!renomeando && restaurarFoco.current) {
      restaurarFoco.current = false;
      botaoNome.current?.focus();
    }
  }, [renomeando]);
  const alterar = (propriedades: Partial<Omit<Grupo, 'id'>>) =>
    api()?.executarCamada({ tipo: 'AlterarGrupo', id: grupo.id, propriedades });
  return (
    <li className="camada-grupo">
      <button
        type="button"
        className="grupo-seta"
        aria-expanded={!grupo.recolhido}
        aria-label={t(grupo.recolhido ? 'Abrir {nome}' : 'Recolher {nome}', { nome: grupo.name })}
        onClick={() => alterar({ recolhido: !grupo.recolhido })}
      >
        {grupo.recolhido ? '▸' : '▾'}
      </button>
      <button
        type="button"
        className="camada-olho"
        aria-label={t(grupo.visible ? 'Ocultar grupo {nome}' : 'Mostrar grupo {nome}', {
          nome: grupo.name,
        })}
        onClick={() => alterar({ visible: !grupo.visible })}
      >
        {grupo.visible ? '👁' : '–'}
      </button>
      <span aria-hidden="true">📁</span>
      {renomeando ? (
        <input
          className="camada-nome-campo"
          aria-label={t('Nome do grupo')}
          defaultValue={grupo.name}
          autoFocus
          maxLength={60}
          onBlur={(evento) => {
            const nome = evento.target.value.trim();
            if (!cancelarNome.current && nome && nome !== grupo.name) alterar({ name: nome });
            setRenomeando(false);
          }}
          onKeyDown={(evento) => {
            evento.stopPropagation();
            if (evento.key !== 'Enter' && evento.key !== 'Escape') return;
            evento.preventDefault();
            restaurarFoco.current = true;
            if (evento.key === 'Enter') evento.currentTarget.blur();
            else {
              cancelarNome.current = true;
              setRenomeando(false);
            }
          }}
        />
      ) : (
        <button
          type="button"
          ref={botaoNome}
          className="camada-nome camada-selecionar"
          aria-label={t('Renomear grupo {nome}', { nome: grupo.name })}
          onClick={() => {
            cancelarNome.current = false;
            setRenomeando(true);
          }}
        >
          {grupo.name}
        </button>
      )}
      <button
        type="button"
        className="grupo-desagrupar"
        title={t('Desagrupar (as camadas continuam no lugar)')}
        aria-label={t('Desagrupar {nome}', { nome: grupo.name })}
        onClick={() => api()?.executarCamada({ tipo: 'Desagrupar', grupoId: grupo.id })}
      >
        ⊘
      </button>
    </li>
  );
}
