import { useIdioma, useT } from '../../i18n';
import { forwardRef, useImperativeHandle, useMemo, useState, type RefObject } from 'react';
import type { DocumentInfo, EditorApi } from '../../canvas/CanvasSurface';
import type { TamanhoPapel } from '../../canvas/PaperResizeHandles';
import type { Point } from '../../layers/types';
import { useEditor } from '../store';
import { Icon } from './Primitives';
import { indiceDoZoom, nivelSeguinte, NIVEIS_ZOOM } from '../../canvas/zoom';

function estimativaEmDisco(width: number, height: number, numero: Intl.NumberFormat) {
  const kib = (width * height * 4) / 1024;
  return kib >= 1024 ? `${numero.format(kib / 1024)} MiB` : `${numero.format(kib)} KiB`;
}

export interface CursorStatusApi {
  setCursor(point: Point | null): void;
  setPaperPreview(tamanho: TamanhoPapel | null): void;
}

interface EditorStatusProps {
  info: DocumentInfo;
  editor: RefObject<EditorApi | null>;
}

export const EditorStatus = forwardRef<CursorStatusApi, EditorStatusProps>(function EditorStatus(
  { info, editor },
  ref,
) {
  const t = useT();
  const idioma = useIdioma();
  const numero = useMemo(
    () => new Intl.NumberFormat(idioma, { maximumFractionDigits: 1 }),
    [idioma],
  );
  const [cursor, setCursor] = useState<Point | null>(null);
  const [previaPapel, setPaperPreview] = useState<TamanhoPapel | null>(null);
  useImperativeHandle(ref, () => ({ setCursor, setPaperPreview }), []);
  const state = useEditor();
  const { width, height } = previaPapel ?? info;
  const zoomVisivel = `${numero.format(state.zoom * 100)}%`;
  return (
    <footer className="status-bar app-status">
      <span className="cursor-position">
        <Icon name="pencil" />
        {cursor ? `${Math.floor(cursor.x)}, ${Math.floor(cursor.y)} px` : t('Pronto para criar')}
      </span>
      <span className="image-dimensions" data-preview={previaPapel ? '' : undefined}>
        <Icon name="picture" />
        {width} × {height} px
      </span>
      <span className="selection-status">
        {info.selection &&
          t('{largura} × {altura} px selecionados', {
            largura: info.selection.width,
            altura: info.selection.height,
          })}
      </span>
      <span className="disk-status" title={t('Estimativa da cópia de recuperação neste navegador')}>
        {t('Em disco ≈ {tamanho}', { tamanho: estimativaEmDisco(info.width, info.height, numero) })}
      </span>
      <button
        className="zoom-fit"
        title={t('Ajustar à janela (Ctrl+0)')}
        aria-label={t('Ajustar desenho à janela')}
        onClick={() => editor.current?.fit()}
      >
        <Icon name="application-resize-full" />
      </button>
      {(state.rotacaoVista !== 0 || state.espelharVista) && (
        <button
          type="button"
          className="vista-status"
          title={t(
            'A vista está girada ou espelhada (a imagem não). Clique para voltar ao normal.',
          )}
          onClick={() => state.set({ rotacaoVista: 0, espelharVista: false })}
        >
          {state.rotacaoVista !== 0 && `↻ ${state.rotacaoVista}°`}
          {state.rotacaoVista !== 0 && state.espelharVista && ' · '}
          {state.espelharVista && t('⇋ espelhada')}
        </button>
      )}
      <span className="zoom-value">{zoomVisivel}</span>
      <div className="zoom-control">
        <button
          aria-label={t('Diminuir zoom')}
          onClick={() => state.set({ zoom: nivelSeguinte(state.zoom, -1) })}
        >
          −
        </button>
        <input
          aria-label={t('Zoom')}
          type="range"
          min="0"
          max={NIVEIS_ZOOM.length - 1}
          value={indiceDoZoom(state.zoom)}
          aria-valuetext={zoomVisivel}
          onChange={(event) => state.set({ zoom: NIVEIS_ZOOM[Number(event.target.value)] })}
        />
        <button
          aria-label={t('Aumentar zoom')}
          onClick={() => state.set({ zoom: nivelSeguinte(state.zoom, 1) })}
        >
          +
        </button>
      </div>
    </footer>
  );
});
