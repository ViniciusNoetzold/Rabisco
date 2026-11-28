import { expect, test, type Locator, type Page } from '@playwright/test';

const LARGURA = 192;
const ALTURA = 120;
const CENTRO = { x: 96, y: 66 };
const FUNDO = { x: 12, y: 12 };

type Operacao = 'Remover fundo' | 'Seleção inteligente' | 'Apagar objeto' | 'Ampliar 3×';
type Ponto = { x: number; y: number };

// Mantém as inferências reais deste arquivo na mesma fila de execução.
test.describe.configure({ mode: 'default', timeout: 90_000 });

function telaDoEditor(page: Page) {
  return page.locator('.drawing-canvas');
}

function camadas(page: Page) {
  return page.getByRole('listbox', { name: 'Lista de camadas' });
}

function historico(page: Page, acao: string) {
  return page.locator('.history-list').getByText(acao, { exact: true });
}

async function instalarCena(page: Page) {
  await page.route('https://aihorde.net/**', (rota) => rota.abort());
  await page.goto('/');
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
  const png = await page.evaluate(
    ({ largura, altura }) => {
      const tela = document.createElement('canvas');
      tela.width = largura;
      tela.height = altura;
      const ctx = tela.getContext('2d')!;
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
    { largura: LARGURA, altura: ALTURA },
  );
  await page.getByLabel('Abrir arquivo de imagem', { exact: true }).setInputFiles({
    name: 'maca-sintetica.png',
    mimeType: 'image/png',
    buffer: Buffer.from(png, 'base64'),
  });
  await expect(telaDoEditor(page)).toHaveAttribute('width', String(LARGURA));
  await expect(telaDoEditor(page)).toHaveAttribute('height', String(ALTURA));
  await expect(camadas(page).getByRole('option')).toHaveCount(1);
}

async function abrirOperacao(page: Page, operacao: Operacao) {
  await page.getByRole('tab', { name: 'IA', exact: true }).click();
  await page.getByRole('button', { name: operacao, exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: operacao, exact: true });
  await expect(dialogo).toBeVisible();
  return dialogo;
}

async function processarEmNovaCamada(
  page: Page,
  operacao: Exclude<Operacao, 'Seleção inteligente'>,
  prazoDaPrevia = 75_000,
) {
  const dialogo = await abrirOperacao(page, operacao);
  await dialogo.getByRole('button', { name: 'Processar no aparelho', exact: true }).click();
  await expect(dialogo.getByText('Prévia pronta.', { exact: true })).toBeVisible({
    timeout: prazoDaPrevia,
  });
  await expect(camadas(page).getByRole('option')).toHaveCount(1);
  await dialogo.getByRole('button', { name: 'Aplicar em nova camada', exact: true }).click();
  await expect(dialogo).toBeHidden();
  await expect(camadas(page).getByRole('option')).toHaveCount(2);
}

function cor(page: Page, ponto: Ponto) {
  return telaDoEditor(page).evaluate(
    (tela: HTMLCanvasElement, { x, y }) =>
      Array.from(tela.getContext('2d')!.getImageData(x, y, 1, 1).data),
    ponto,
  );
}

async function posicaoNaTela(tela: Locator, { x, y }: Ponto) {
  const caixa = await tela.boundingBox();
  if (!caixa) throw new Error('O papel não está visível.');
  return {
    x: caixa.x + (x / LARGURA) * caixa.width,
    y: caixa.y + (y / ALTURA) * caixa.height,
  };
}

async function desfazer(page: Page) {
  await telaDoEditor(page).focus();
  await page.keyboard.press('Control+z');
}

test('cancela o processamento local sem inserir uma camada', async ({ page }) => {
  await instalarCena(page);
  const antes = await cor(page, CENTRO);
  const dialogo = await abrirOperacao(page, 'Apagar objeto');
  await expect(dialogo.getByRole('button', { name: 'Processar no aparelho' })).toBeDisabled();
  await dialogo.getByRole('button', { name: 'Fechar', exact: true }).click();
  const fundo = await abrirOperacao(page, 'Remover fundo');
  await fundo.getByRole('button', { name: 'Processar no aparelho' }).click();
  await fundo.getByRole('button', { name: 'Cancelar processamento' }).click();
  await expect(fundo.getByRole('status')).toHaveText('Processamento cancelado.');
  await fundo.getByRole('button', { name: 'Fechar', exact: true }).click();
  await expect(camadas(page).getByRole('option')).toHaveCount(1);
  expect(await cor(page, CENTRO)).toEqual(antes);
});

test('remove o fundo com transparência e restaura o original ao desfazer', async ({ page }) => {
  await instalarCena(page);
  const original = await cor(page, FUNDO);
  expect(original).toEqual([193, 175, 150, 255]);

  await processarEmNovaCamada(page, 'Remover fundo');
  await expect(historico(page, 'Remover fundo')).toHaveCount(1);
  await expect.poll(async () => (await cor(page, FUNDO))[3]).toBeLessThan(65);
  await expect.poll(async () => (await cor(page, CENTRO))[3]).toBeGreaterThan(175);

  await desfazer(page);
  await expect(camadas(page).getByRole('option')).toHaveCount(1);
  await expect.poll(() => cor(page, FUNDO)).toEqual(original);
});

test('seleciona pelo clique na prévia e deixa o fundo fora da seleção', async ({ page }) => {
  await instalarCena(page);
  const original = await cor(page, FUNDO);
  const dialogo = await abrirOperacao(page, 'Seleção inteligente');
  const previa = dialogo.getByLabel('Prévia do papel', { exact: true });
  const alvo = await posicaoNaTela(previa, CENTRO);
  await page.mouse.click(alvo.x, alvo.y);
  await expect(dialogo.getByText('Prévia pronta.', { exact: true })).toBeVisible({
    timeout: 75_000,
  });
  await dialogo.getByRole('button', { name: 'Aplicar seleção', exact: true }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.locator('.selection-marquee')).toBeVisible();

  await telaDoEditor(page).focus();
  await page.keyboard.press('Delete');
  await expect(historico(page, 'Apagar seleção')).toHaveCount(1);
  await expect.poll(async () => (await cor(page, CENTRO))[3]).toBe(0);
  await expect.poll(() => cor(page, FUNDO)).toEqual(original);
});

test('preenche a seleção com LaMa e mantém os pixels de fora ao apagar um objeto', async ({
  page,
}) => {
  // A inferência WASM pode demorar mais quando divide o processador com a suíte do Edge.
  test.setTimeout(180_000);
  await instalarCena(page);
  const antes = await cor(page, CENTRO);
  const original = await cor(page, FUNDO);
  expect(antes[0]).toBeGreaterThan(antes[1] + 70);

  const tela = telaDoEditor(page);
  await tela.focus();
  await page.keyboard.press('s');
  const inicio = await posicaoNaTela(tela, { x: 49, y: 17 });
  const fim = await posicaoNaTela(tela, { x: 145, y: 106 });
  await page.mouse.move(inicio.x, inicio.y);
  await page.mouse.down();
  await page.mouse.move(fim.x, fim.y, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator('.selection-marquee')).toBeVisible();

  await processarEmNovaCamada(page, 'Apagar objeto', 150_000);
  await expect(historico(page, 'Apagar objeto')).toHaveCount(1);
  await expect.poll(async () => (await cor(page, CENTRO))[1]).toBeGreaterThan(antes[1] + 50);
  await expect.poll(() => cor(page, FUNDO)).toEqual(original);

  await desfazer(page);
  await expect(camadas(page).getByRole('option')).toHaveCount(1);
  await expect.poll(() => cor(page, CENTRO)).toEqual(antes);
});

test('amplia os dois lados por três e restaura tamanho e pixels em um desfazer', async ({
  page,
}) => {
  await instalarCena(page);
  const original = await cor(page, CENTRO);
  const tela = telaDoEditor(page);

  await processarEmNovaCamada(page, 'Ampliar 3×');
  await expect(tela).toHaveAttribute('width', String(LARGURA * 3));
  await expect(tela).toHaveAttribute('height', String(ALTURA * 3));
  await expect(historico(page, 'Ampliar com IA')).toHaveCount(1);

  await desfazer(page);
  await expect(tela).toHaveAttribute('width', String(LARGURA));
  await expect(tela).toHaveAttribute('height', String(ALTURA));
  await expect(camadas(page).getByRole('option')).toHaveCount(1);
  await expect.poll(() => cor(page, CENTRO)).toEqual(original);
});
