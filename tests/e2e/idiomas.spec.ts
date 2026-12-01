import { expect, test, type Page } from '@playwright/test';

async function abrirPreferencias(page: Page, aba: string, grupo: string, seletor: string) {
  await page.getByRole('tab', { name: aba, exact: true }).click();
  const idioma = page.getByRole('combobox', { name: seletor, exact: true });
  if (!(await idioma.isVisible())) await page.getByRole('button', { name: grupo }).click();
  return idioma;
}

test('troca o idioma sem perder o desenho e abre no idioma salvo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
  const tela = page.locator('.drawing-canvas');
  const caixa = (await tela.boundingBox())!;
  await page.mouse.move(caixa.x + 40, caixa.y + 40);
  await page.mouse.down();
  await page.mouse.move(caixa.x + 160, caixa.y + 120, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
  const pixels = () => tela.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  const desenho = await pixels();

  const idioma = await abrirPreferencias(page, 'Exibir', 'Preferências', 'Idioma');
  await idioma.selectOption('en');
  await expect(page.getByRole('tab', { name: 'View', exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('complementary', { name: 'Studio panel' })).toContainText(
    'My studio',
  );
  expect(await pixels()).toBe(desenho);

  // Ao reabrir, a interface já começa em inglês e o desenho é recuperado.
  await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Saved on this device', { exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Home', exact: true })).toBeVisible();
  await expect.poll(pixels).toBe(desenho);

  const language = await abrirPreferencias(page, 'View', 'Preferences', 'Language');
  await language.selectOption('es');
  await expect(page.getByRole('tab', { name: 'Vista', exact: true })).toBeVisible();
  await (await abrirPreferencias(page, 'Vista', 'Preferencias', 'Idioma')).selectOption('pt-BR');
  await expect(page.getByRole('tab', { name: 'Exibir', exact: true })).toBeVisible();
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
});
