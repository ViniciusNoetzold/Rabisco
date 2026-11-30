import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { gerarCenaIALocal } from './fixtures/cena-ia';

function tela(page: Page) {
  return page.locator('.drawing-canvas');
}

function camadas(page: Page) {
  return page.getByRole('list', { name: 'Lista de camadas' }).locator('li.camada-item');
}

function historico(page: Page) {
  return page.locator('.history-list .history-item:not(.initial-history)');
}

function pixel(page: Page, x: number, y: number) {
  return tela(page).evaluate(
    (canvas: HTMLCanvasElement, { x, y }) =>
      Array.from(canvas.getContext('2d')!.getImageData(x, y, 1, 1).data),
    { x, y },
  );
}

function pontoNaTela(page: Page, x: number, y: number) {
  return tela(page).evaluate(
    (canvas: HTMLCanvasElement, { x, y }) => {
      const caixa = canvas.getBoundingClientRect();
      return {
        x: caixa.x + (x / canvas.width) * caixa.width,
        y: caixa.y + (y / canvas.height) * caixa.height,
      };
    },
    { x, y },
  );
}

async function pincelada(page: Page, y: number) {
  await page.getByRole('button', { name: 'Pincel (B)', exact: true }).click();
  const de = await pontoNaTela(page, 100, y);
  const ate = await pontoNaTela(page, 250, y);
  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(ate.x, ate.y, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => pixel(page, 175, y)).toEqual([48, 131, 197, 255]);
}

async function abrirEditor(page: Page) {
  // Nem a cena nem a inferência deste fluxo precisam de rede externa.
  await page.route('https://**/*', (rota) => rota.abort());
  await page.goto('/');
  await expect(tela(page)).toBeVisible();
  await expect(page.getByText('Salvo neste dispositivo', { exact: true })).toBeVisible();
}

async function arrastarFotoSintetica(page: Page) {
  const { name, mimeType, buffer } = await gerarCenaIALocal(page, 4);
  await page.evaluate(
    ({ name, mimeType, base64 }) => {
      const bytes = Uint8Array.from(atob(base64), (letra) => letra.charCodeAt(0));
      const dados = new DataTransfer();
      dados.items.add(new File([bytes], name, { type: mimeType }));
      document
        .querySelector('.workspace')!
        .dispatchEvent(
          new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dados }),
        );
    },
    { name, mimeType, base64: buffer.toString('base64') },
  );
  await expect(page.locator('[data-colagem-pendente]')).toHaveCount(1);
  await page.keyboard.press('Enter');
}

test('em menos de três minutos, risca, adiciona foto em camada, remove fundo localmente e exporta com texto', async ({
  page,
}, testInfo) => {
  test.setTimeout(180_000);
  const inicio = performance.now();
  await abrirEditor(page);
  await pincelada(page, 555);
  const camadasOriginais = await camadas(page).count();
  expect(camadasOriginais).toBeGreaterThan(0);

  await arrastarFotoSintetica(page);
  await expect(camadas(page)).toHaveCount(camadasOriginais + 1);
  await expect(camadas(page).filter({ hasText: 'maca-sintetica' })).toHaveCount(1);
  const fundoDaFoto = { x: 72, y: 72 };
  const fruta = { x: 408, y: 288 };
  await expect.poll(() => pixel(page, fundoDaFoto.x, fundoDaFoto.y)).toEqual([193, 175, 150, 255]);
  await expect.poll(() => pixel(page, 175, 555)).toEqual([48, 131, 197, 255]);

  await page.getByRole('tab', { name: 'IA', exact: true }).click();
  await page.getByRole('button', { name: 'Remover fundo', exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: 'Remover fundo', exact: true });
  await dialogo.getByRole('button', { name: 'Processar no aparelho', exact: true }).click();
  await expect(dialogo.getByText('Prévia pronta.', { exact: true })).toBeVisible({
    timeout: 110_000,
  });
  await dialogo.getByRole('button', { name: 'Aplicar em nova camada', exact: true }).click();
  await expect(camadas(page)).toHaveCount(camadasOriginais + 2);
  await expect(historico(page).getByText('Remover fundo', { exact: true })).toBeVisible();
  await expect
    .poll(async () => (await pixel(page, fundoDaFoto.x, fundoDaFoto.y))[3])
    .toBeLessThan(70);
  await expect.poll(async () => (await pixel(page, fruta.x, fruta.y))[3]).toBeGreaterThan(170);

  await tela(page).focus();
  await page.keyboard.press('t');
  const posicaoTexto = await pontoNaTela(page, 320, 525);
  await page.mouse.click(posicaoTexto.x, posicaoTexto.y);
  const campoTexto = page.getByRole('textbox', { name: 'Texto no desenho' });
  await campoTexto.fill('Meu primeiro desenho');
  const foraDoTexto = await pontoNaTela(page, 850, 600);
  await page.mouse.click(foraDoTexto.x, foraDoTexto.y);
  await expect(campoTexto).toHaveCount(0);
  await expect(historico(page).getByText('Texto', { exact: true })).toBeVisible();

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar PNG', exact: true }).click();
  const arquivo = await descarga;
  const png = await readFile(await arquivo.path());
  expect(arquivo.suggestedFilename()).toMatch(/\.png$/i);
  expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1024, 640]);
  const duracaoMs = Math.round(performance.now() - inicio);
  expect(duracaoMs).toBeLessThan(180_000);
  await testInfo.attach('duracao-iniciante-ms', {
    body: String(duracaoMs),
    contentType: 'text/plain',
  });
});

test('a demonstração aplica dez comandos e dez ações de desfazer restauram o papel e as camadas', async ({
  page,
}) => {
  await abrirEditor(page);
  await pincelada(page, 100);
  const desenhoOrigem = await tela(page).evaluate((canvas: HTMLCanvasElement) =>
    canvas.toDataURL(),
  );
  const camadasOriginais = await camadas(page).count();
  const itensOriginais = await historico(page).count();
  expect(camadasOriginais).toBeGreaterThan(0);
  expect(itensOriginais).toBeGreaterThan(0);

  await page.getByRole('tab', { name: 'IA', exact: true }).click();
  await page.getByRole('button', { name: 'Desenhe pra mim', exact: true }).click();
  const painel = page.getByRole('region', { name: 'Desenhe pra mim', exact: true });
  await painel.getByRole('button', { name: 'Iniciar demonstração', exact: true }).click();
  await expect(painel.getByText('10 de 10 etapas', { exact: true })).toBeVisible({
    timeout: 15_000,
  });
  await expect(camadas(page)).toHaveCount(camadasOriginais + 1);
  await expect(historico(page)).toHaveCount(itensOriginais + 10);
  const desenhoComDemo = await tela(page).evaluate((canvas: HTMLCanvasElement) =>
    canvas.toDataURL(),
  );
  expect(desenhoComDemo).not.toBe(desenhoOrigem);

  await painel.getByRole('button', { name: 'Fechar Desenhe pra mim', exact: true }).click();
  await tela(page).focus();
  for (let etapa = 9; etapa >= 0; etapa--) {
    await page.keyboard.press('Control+z');
    await expect(historico(page)).toHaveCount(itensOriginais + etapa);
  }
  await expect(camadas(page)).toHaveCount(camadasOriginais);
  expect(await tela(page).evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL())).toBe(
    desenhoOrigem,
  );
});

const PLANO_SOL = {
  versao: 1,
  passos: [
    {
      rotulo: 'Sol de teste',
      tipo: 'forma',
      forma: 'elipse',
      inicio: { x: 450, y: 400 },
      fim: { x: 550, y: 600 },
      cor: '#e24b4b',
      espessura: 2,
      preenchida: true,
    },
  ],
};

function conclusaoSimulada(conteudo: unknown) {
  return {
    headers: { 'Access-Control-Allow-Origin': '*' },
    json: { choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(conteudo) } }] },
  };
}

test('Tutor Rabi só envia a prévia do papel após a ação explícita e mantém o pedido em texto quando ela é removida', async ({
  page,
}) => {
  await abrirEditor(page);
  await pincelada(page, 100);
  const pedidos: Array<{ model: string; messages: { content: unknown }[] }> = [];
  await page.route('https://openrouter.ai/api/v1/chat/completions', async (rota) => {
    pedidos.push(rota.request().postDataJSON());
    await rota.fulfill(
      conclusaoSimulada({
        resposta: 'Experimente traços curtos.',
        dicas: ['Solte o punho.'],
        guia: null,
      }),
    );
  });

  await page.getByRole('tab', { name: 'IA', exact: true }).click();
  await page.getByRole('button', { name: 'Tutor Rabi', exact: true }).click();
  const rabi = page.getByRole('region', { name: 'Tutor Rabi', exact: true });
  await rabi.getByRole('tab', { name: 'Perguntar', exact: true }).click();
  await rabi.getByLabel('Chave OpenRouter', { exact: true }).fill('chave-ficticia-rabi');
  const campo = rabi.getByLabel('Pergunta para o Rabi', { exact: true });
  await campo.fill('Como desenhar uma linha?');
  const olhar = rabi.getByRole('button', { name: 'Olhar meu desenho', exact: true });
  await olhar.click();
  await expect(
    rabi.getByRole('img', { name: 'Prévia do papel para enviar com a pergunta' }),
  ).toBeVisible();
  expect(pedidos).toHaveLength(0);
  await rabi.getByRole('button', { name: 'Remover imagem', exact: true }).click();
  await rabi.getByRole('button', { name: 'Enviar pergunta', exact: true }).click();
  await expect(rabi.getByText('Solte o punho.', { exact: true })).toHaveCount(1);
  expect(pedidos).toHaveLength(1);
  expect(JSON.parse(pedidos[0].messages[1].content as string)).toEqual({
    pergunta: 'Como desenhar uma linha?',
    largura: 1024,
    altura: 640,
  });

  await campo.fill('Pode observar meu traço?');
  await olhar.click();
  await expect(
    rabi.getByRole('img', { name: 'Prévia do papel para enviar com a pergunta' }),
  ).toBeVisible();
  expect(pedidos).toHaveLength(1);
  await rabi.getByRole('button', { name: 'Enviar pergunta e imagem', exact: true }).click();
  await expect(rabi.getByText('Solte o punho.', { exact: true })).toHaveCount(2);
  expect(pedidos).toHaveLength(2);
  expect(pedidos[1].model).toBe('openrouter/free');
  const partes = pedidos[1].messages[1].content as [
    { text: string },
    { image_url: { url: string } },
  ];
  expect(JSON.parse(partes[0].text)).toEqual({
    pergunta: 'Pode observar meu traço?',
    largura: 1024,
    altura: 640,
    historico: [{ pergunta: 'Como desenhar uma linha?', resposta: 'Experimente traços curtos.' }],
  });
  expect(partes[1].image_url.url).toMatch(/^data:image\/(?:png|webp);base64,/);
});

for (const { provedor, url, chave, modelo } of [
  {
    provedor: 'Groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    chave: 'gsk_ficticia',
    modelo: 'openai/gpt-oss-20b',
  },
  {
    provedor: 'NVIDIA',
    url: '**/api/ia/nvidia/chat',
    chave: 'nvapi-ficticia',
    modelo: 'nvidia/nemotron-3.5-bolt-e4b',
  },
]) {
  test(`Desenhe pra mim revisa a sequência simulada da ${provedor} antes de editar o papel`, async ({
    page,
  }) => {
    await abrirEditor(page);
    const inicio = await camadas(page).count();
    const pedidos: unknown[] = [];
    await page.route(url, async (rota) => {
      pedidos.push(rota.request().postDataJSON());
      expect(await rota.request().headerValue('authorization')).toBe(`Bearer ${chave}`);
      await rota.fulfill(conclusaoSimulada(PLANO_SOL));
    });
    await page.getByRole('tab', { name: 'IA', exact: true }).click();
    await page.getByRole('button', { name: 'Desenhe pra mim', exact: true }).click();
    const painel = page.getByRole('region', { name: 'Desenhe pra mim', exact: true });
    await painel
      .getByRole('combobox', { name: 'Provedor', exact: true })
      .selectOption({ label: provedor });
    await painel.getByLabel('Chave ' + provedor, { exact: true }).fill(chave);
    await painel.getByLabel('Descreva o desenho', { exact: true }).fill('Um sol vermelho');
    expect(pedidos).toHaveLength(0);

    await painel.getByRole('button', { name: 'Enviar e gerar sequência', exact: true }).click();
    await expect(painel.getByText('Sol de teste', { exact: true })).toBeVisible();
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0]).toMatchObject({ model: modelo, response_format: { type: 'json_schema' } });
    await expect(camadas(page)).toHaveCount(inicio);

    await painel.getByRole('button', { name: 'Aplicar sequência', exact: true }).click();
    await expect(painel.getByText('1 de 1 etapas', { exact: true })).toBeVisible();
    await expect(camadas(page)).toHaveCount(inicio + 1);
    await expect.poll(() => pixel(page, 512, 320)).toEqual([226, 75, 75, 255]);
  });
}
