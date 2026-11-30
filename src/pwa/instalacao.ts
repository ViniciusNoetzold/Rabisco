import { useLayoutEffect, useRef, useState } from 'react';
import { t } from '../i18n';

interface ConviteDeInstalacao extends Event {
  prompt(): Promise<unknown>;
  userChoice: Promise<unknown>;
}

let registroIniciado = false;

export function registrarPwaRabisco() {
  if (!import.meta.env.PROD || !window.isSecureContext || !('serviceWorker' in navigator)) return;
  if (registroIniciado) return;
  registroIniciado = true;
  // A atualização segue a troca de versões do navegador depois que as janelas antigas fecham.
  void navigator.serviceWorker
    .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
    .catch(() => {
      registroIniciado = false;
    });
}

export function useInstalacaoRabisco() {
  const convite = useRef<ConviteDeInstalacao | null>(null);
  const [disponivel, definirDisponivel] = useState(false);
  const [instalando, definirInstalando] = useState(false);
  const emCurso = useRef(false);

  useLayoutEffect(() => {
    const modoInstalado = window.matchMedia('(display-mode: standalone)');
    function retirarConvite() {
      convite.current = null;
      definirDisponivel(false);
    }
    function receberConvite(evento: Event) {
      const recebido = evento as ConviteDeInstalacao;
      if (modoInstalado.matches || typeof recebido.prompt !== 'function') return;
      recebido.preventDefault();
      convite.current = recebido;
      definirDisponivel(true);
    }
    function sincronizarModo() {
      if (modoInstalado.matches) retirarConvite();
    }

    window.addEventListener('beforeinstallprompt', receberConvite);
    window.addEventListener('appinstalled', retirarConvite);
    modoInstalado.addEventListener?.('change', sincronizarModo);
    return () => {
      window.removeEventListener('beforeinstallprompt', receberConvite);
      window.removeEventListener('appinstalled', retirarConvite);
      modoInstalado.removeEventListener?.('change', sincronizarModo);
    };
  }, []);

  async function instalar() {
    const recebido = convite.current;
    if (!recebido || emCurso.current) return;
    convite.current = null;
    emCurso.current = true;
    definirInstalando(true);
    try {
      await recebido.prompt();
      await recebido.userChoice;
    } catch {
      throw new Error(t('O navegador não conseguiu abrir a instalação. Use o menu do navegador.'));
    } finally {
      definirDisponivel(convite.current !== null);
      definirInstalando(false);
      emCurso.current = false;
    }
  }

  return { disponivel, instalando, instalar };
}
