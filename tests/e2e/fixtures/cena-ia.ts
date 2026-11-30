import type { Page } from '@playwright/test';

export const LARGURA_CENA_IA = 192;
export const ALTURA_CENA_IA = 120;

/** A cena sintética exercita a segmentação sem depender de fotos ou serviços externos. */
export async function gerarCenaIALocal(page: Page, escala = 1) {
  const png = await page.evaluate(
    ({ largura, altura, escala }) => {
      const tela = document.createElement('canvas');
      tela.width = largura * escala;
      tela.height = altura * escala;
      const ctx = tela.getContext('2d')!;
      ctx.scale(escala, escala);
      ctx.fillStyle = '#c1af96';
      ctx.fillRect(0, 0, largura, altura);
      ctx.fillStyle = '#a69077';
      ctx.beginPath();
      ctx.ellipse(97, 94, 42, 7, 0, 0, 2 * Math.PI);
      ctx.fill();

      const casca = ctx.createRadialGradient(77, 50, 4, 90, 63, 46);
      casca.addColorStop(0, '#f76b50');
      casca.addColorStop(0.7, '#d71e23');
      casca.addColorStop(1, '#981c29');
      ctx.fillStyle = casca;
      ctx.beginPath();
      ctx.moveTo(95, 42);
      ctx.bezierCurveTo(73, 29, 56, 43, 59, 67);
      ctx.bezierCurveTo(63, 88, 75, 102, 91, 95);
      ctx.bezierCurveTo(99, 92, 108, 102, 118, 92);
      ctx.bezierCurveTo(141, 69, 132, 29, 105, 39);
      ctx.bezierCurveTo(102, 40, 99, 45, 95, 42);
      ctx.fill();

      ctx.strokeStyle = '#593b2a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(97, 44);
      ctx.quadraticCurveTo(92, 31, 98, 23);
      ctx.stroke();
      ctx.fillStyle = '#54783c';
      ctx.beginPath();
      ctx.ellipse(105, 29, 13, 5, -0.45, 0, 2 * Math.PI);
      ctx.fill();
      return tela.toDataURL('image/png').split(',')[1];
    },
    { largura: LARGURA_CENA_IA, altura: ALTURA_CENA_IA, escala },
  );
  return { name: 'maca-sintetica.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') };
}
