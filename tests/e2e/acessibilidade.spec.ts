import { expect, test, type Page } from '@playwright/test';

async function abrirEditor(page: Page) {
  await page.goto('/');
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
}

test('permite navegar, selecionar e renomear camadas pelo teclado com foco visível', async ({
  page,
}) => {
  await abrirEditor(page);
  await page.getByRole('button', { name: '＋ Nova' }).click();
  const lista = page.getByRole('list', { name: 'Lista de camadas' });
  const camada = lista.getByRole('button', { name: 'Camada 1', exact: true });
  const papel = lista.getByRole('button', { name: 'Papel', exact: true });
  await expect(camada).toHaveAttribute('aria-current', 'true');
  await camada.focus();
  await page.keyboard.press('ArrowDown');
  await expect(papel).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(papel).toHaveAttribute('aria-current', 'true');
  await expect(camada).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('Home');
  await expect(camada).toBeFocused();
  await page.keyboard.press('Control+Enter');
  await expect(camada).toHaveAttribute('aria-pressed', 'true');
  await expect(papel).toHaveAttribute('aria-current', 'true');

  await page.keyboard.press('Enter');
  await page.keyboard.press('F2');
  const nome = lista.getByRole('textbox', { name: 'Nome da camada' });
  await expect(nome).toBeFocused();
  await nome.fill('Rascunho descartado');
  await page.keyboard.press('Escape');
  await expect(camada).toBeFocused();
  await page.keyboard.press('F2');
  await nome.fill('Camada por teclado');
  await page.keyboard.press('Enter');
  await expect(
    lista.getByRole('button', { name: 'Camada por teclado', exact: true }),
  ).toBeFocused();
  await expect(lista.getByRole('button', { name: 'Ocultar Camada por teclado' })).toBeVisible();
  await expect(lista.getByRole('button', { name: 'Bloquear Camada por teclado' })).toBeVisible();

  const opacidade = page.getByRole('slider', { name: 'Opacidade da camada' });
  await opacidade.focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(opacidade).toBeFocused();
  await expect(opacidade).toHaveValue('98');
});

test('foca o controle inicial da camada de ajuste e devolve foco ao fechar', async ({ page }) => {
  await abrirEditor(page);
  const abrir = page.getByRole('button', { name: 'Nova camada de ajuste', exact: false });
  await abrir.focus();
  await page.keyboard.press('Enter');
  const janela = page.getByRole('dialog', { name: 'Nova camada de ajuste', exact: true });
  await expect(janela.getByRole('combobox', { name: 'Filtro de ajuste' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(janela).toBeHidden();
  await expect(abrir).toBeFocused();
});

test('preserva pixels, contraste e tamanho da interface ao reabrir o editor', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await abrirEditor(page);
  const tela = page.locator('.drawing-canvas');
  const caixa = (await tela.boundingBox())!;
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
  await page.mouse.down();
  await page.mouse.move(caixa.x + caixa.width / 2 + 40, caixa.y + caixa.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
  const pixels = () => tela.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const desenho = await pixels();

  await page.getByRole('tab', { name: 'Exibir' }).click();
  const contraste = page.getByRole('checkbox', { name: 'Alto contraste', exact: true });
  if (!(await contraste.isVisible())) {
    await page.getByRole('button', { name: 'Preferências' }).click();
  }
  await contraste.check();
  await page.getByRole('combobox', { name: 'Tamanho da interface' }).selectOption('130');
  await expect(page.locator('html')).toHaveAttribute('data-contraste-ui', '');
  await expect(page.locator('html')).toHaveAttribute('data-tamanho-ui', '130');
  await expect(page.locator('.ribbon')).toHaveCSS('zoom', '1.3');
  await expect(tela).toHaveCSS('zoom', '1');
  expect(await pixels()).toBe(desenho);

  await page.reload();
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-contraste-ui', '');
  await expect(page.locator('html')).toHaveAttribute('data-tamanho-ui', '130');
  expect(await pixels()).toBe(desenho);
});
