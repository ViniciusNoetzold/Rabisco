import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });

test('no celular a faixa rola, os menus abrem inteiros e o ateliê vira gaveta', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible({
    timeout: 20_000,
  });

  const medidas = await page.evaluate(() => {
    const status = document.querySelector<HTMLElement>('.app-status')!;
    return {
      pagina: document.documentElement.scrollWidth - innerWidth,
      status: status.scrollWidth - status.clientWidth,
    };
  });
  expect(medidas.pagina).toBeLessThanOrEqual(0);
  expect(medidas.status).toBeLessThanOrEqual(1);

  // Os grupos que não cabem ficam ao alcance pela rolagem da faixa.
  const faixa = page.locator('.ribbon');
  await faixa.evaluate((elemento) => (elemento.scrollLeft = elemento.scrollWidth));
  const cor1 = page.getByRole('button', { name: /Cor 1/ });
  await expect(cor1).toBeInViewport();

  // O menu de um grupo recolhido abre fixo e inteiro dentro da tela.
  await faixa.evaluate((elemento) => (elemento.scrollLeft = 0));
  await page.getByRole('button', { name: 'Ferramentas', exact: true }).tap();
  const menu = page.locator('.ribbon-painel-recolhido');
  await expect(menu).toBeVisible();
  const caixa = (await menu.boundingBox())!;
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(375);
  await menu.getByRole('button', { name: /Borracha/ }).tap();
  await expect(page.locator('.tool-hint')).toContainText('Borracha');

  // Painel do ateliê: abre sobre o papel e fecha tocando fora.
  const abrir = page.getByRole('button', { name: 'Painel do ateliê: traço, camadas e histórico' });
  await abrir.tap();
  const painel = page.getByRole('complementary', { name: 'Painel do ateliê' });
  await expect(painel).toBeVisible();
  await expect(painel.getByRole('list', { name: 'Lista de camadas' })).toBeVisible();
  await page.mouse.click(20, 500);
  await expect(painel).toBeHidden();
  await expect(abrir).toHaveAttribute('aria-pressed', 'false');

  // O papel continua desenhável pelo toque.
  const tela = page.locator('.drawing-canvas');
  await expect(tela).toHaveCSS('touch-action', 'none');
});
