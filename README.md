<div align="center">

<img src="public/favicon.svg" width="72" alt="" />

# rabisco.

**O paint de sempre, com uma IA no pincel.**

Um editor de desenho no navegador com a simplicidade e a cara do paint da era Windows 7,
mais camadas, colagens, filtros e geração de imagens com IA em uma nova camada.

![Versão](https://img.shields.io/badge/versão-1.0.1-3083c5)
![Testes](https://img.shields.io/badge/testes-Vitest_e_Playwright-70a54a)
![Local-first](https://img.shields.io/badge/arquivos-guardados_no_dispositivo-f6c94d)
![Idioma](https://img.shields.io/badge/interface-português_do_Brasil-e24b4b)

<img src="docs/imagens/rabisco-camadas.png" alt="O Rabisco com um desenho de casa, sol e grama em três camadas, a casa como adesivo e o painel de Camadas aberto" width="900" />

</div>

---

Abra o [Rabisco na web](https://rabisco-editor.pages.dev/). No Chrome ou Edge, use o ícone de instalação na barra de endereço ou **Instalar Rabisco**, quando disponível. Ele abre em uma janela própria e pode iniciar offline depois do primeiro carregamento. [Como instalar e atualizar](docs/guia-de-uso.md#instalar-pela-web)

## ✨ O que já dá para fazer

<table>
<tr>
<td width="50%" valign="top">

### 🖌️ O paint clássico, mais fácil

- Lápis, borracha, balde, conta-gotas, lupa e texto
- **10 pincéis**: redondo, duas caligrafias, aerógrafo (spray que continua borrifando parado), óleo, giz de cera, marcador, lápis natural, aquarela e **dedo (borrar)**, com pressão de caneta
- **Gradiente** linear e radial, **varinha mágica** e seleção elíptica
- **37 formas** (setas, estrelas, balões, coração, polígonos de N lados…) que continuam editáveis até confirmar
- **Crie suas próprias formas** e guarde como predefinição
- Seleção retangular e laço, seleção transparente, Cor 1/Cor 2 no botão esquerdo e direito

</td>
<td width="50%" valign="top">

### 🗂️ Camadas e colagens

- Camadas com opacidade, **16 modos de mesclagem**, bloqueios, máscaras e recorte
- **Contorno e sombra** que dá para editar depois, e o botão **✨ Virar adesivo**
- Cole ou arraste imagens: cada uma vira uma camada
- **Mover**, **transformação livre** (escalar, girar, distorcer) e **guias de encaixe**
- **Grupos**, alinhar ao papel e **salvar com camadas** em `.rabisco`, **PSD** e **ORA**
- Desfazer e refazer para tudo, inclusive criar, mesclar e excluir camadas

</td>
</tr>
<tr>
<td valign="top">

### 📐 Papel e arquivos

- Papel de até 8192 px, que cresce pelas alças, como no paint
- Girar, inverter, redimensionar e inclinar
- Abre e salva **.rabisco** (com tudo), **PSD** (Photoshop/Photopea) e **ORA** (Krita, GIMP)
- Imagens: abre PNG, JPEG, BMP, GIF, WebP e ICO; exporta PNG, JPEG, BMP, GIF e WebP
- Arquivos recentes no menu Arquivo
- Imprimir, réguas, grade, zoom de 12,5% a 800% e tela inteira

</td>
<td valign="top">

### 💾 Local e rápido

- **Autosave** em blocos grava as áreas alteradas
- Funciona sem internet depois de carregado; nada sai do seu computador
- Ribbon que se adapta a qualquer largura, de 800 px a 1920 px
- O React carrega em um arquivo próprio e pode ser reaproveitado do cache

</td>
</tr>
</table>

### ✏️ Desenhar fica fácil (0.4)

- **Estabilizador** de traço (a mão tremida some) e **pressão** simulada pela velocidade, com pontas afinadas
- **Simetria** espelhada e **mandala** radial de até 24 fatias, com caleidoscópio
- **Formas inteligentes**: termine o traço e segure parado — ele vira círculo, retângulo, seta…
- **Régua de desenho** que deixa o traço reto e **guias** arrastadas das réguas, com encaixe
- **Girar e espelhar a vista** (não a imagem), gestos de toque e rejeição da palma com caneta
- Prévia do traço atrás das camadas de cima, cursor do pincel no tamanho real
- **Várias camadas** de uma vez (Ctrl/Shift+clique) e **distribuir**; balde rápido em papel grande

<div align="center">
<img src="docs/imagens/rabisco-janela-estreita.png" alt="O Rabisco numa janela estreita, com os grupos do ribbon recolhidos em botões" width="520" />
<br /><sub>Em janela estreita, os grupos do ribbon se recolhem em botões, como no paint do Windows 7.</sub>
</div>

### Estilos e filtros (0.5)

- Abra **Início › Imagem › Filtros** para ajustar cor, curvas e níveis, desfocar ou realçar detalhes. Compare a prévia com **Antes/depois**, cancele com `Esc` ou repita o último filtro com `Ctrl+F`.
- **Pixel art** com lápis de 1 px, grade, pixelização, paletas e exportação ampliada com pixels quadrados.
- **ASCII** com até 1.024 colunas, prévia colorida, Braille, camada de texto editável, rasterização e exportação `.txt`, `.html` e `.png`.
- **Dithering**, **meio-tom**, mosaico, pontilhismo, vitral e CRT no menu de filtros.
- **Camadas de ajuste** para editar cor, curvas e preto e branco com máscara e opacidade. Salve em `.rabisco` para manter os parâmetros editáveis. As exportações PSD e ORA mostram um aviso e achatam documentos com ajustes.

<div align="center">
<img src="docs/imagens/rabisco-ascii.png" alt="Prévia ASCII colorida de uma paisagem no Rabisco, com controles de colunas e conjunto de caracteres" width="820" />
<img src="docs/imagens/rabisco-pixel-art.png" alt="A mesma paisagem pixelizada com a paleta PICO-8 e o grupo Pixel art da aba Exibir aberto" width="820" />
</div>

### Gerar e transformar imagens (0.6)

- Abra **IA › Gerar ou transformar imagem** para descrever uma imagem ou transformar a seleção ou o papel visível. O AI Horde tem acesso anônimo por padrão e aceita a chave da sua conta.
- Veja o andamento do pedido e cancele pela janela. Continue desenhando enquanto espera e use **Inserir em nova camada** quando o resultado chegar. Salve em `.rabisco` para guardar a descrição e a semente disponível junto à camada. [Guia da ferramenta](docs/guia-de-uso.md#ia-06) · [AI Horde](https://aihorde.net/docs/image/)

### Editar imagens com IA local (0.7)

- Em **IA › IA local**, use **Remover fundo**, **Seleção inteligente**, **Apagar objeto** ou **Ampliar 3×**. Os modelos chegam pelo próprio endereço do Rabisco e os pixels são processados no navegador.
- Confira a prévia antes de aplicar. A edição de pixels entra em uma nova camada em um único passo de desfazer. [Como usar](docs/guia-de-uso.md#ia-local-07) · [Modelos e licenças](docs/modelos-ia.md)

## 🚀 Começar

Requer **Node.js 20.19+ ou 22.12+**.

```powershell
git clone https://github.com/ViniciusNoetzold/Rabisco.git
cd Rabisco
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173`).

**Ver de outro aparelho na mesma rede** (celular, tablet, outro PC):

```powershell
npm run dev -- --host 0.0.0.0
```

Use o endereço **Network** que aparece no terminal. Na primeira vez, o Windows pode pedir para liberar o Node.js no firewall.

**Versão de produção:**

```powershell
npm run build
npm run preview
```

## ⌨️ Atalhos principais

| Ferramenta         |     Tecla      |     | Ação                     | Atalho              |
| ------------------ | :------------: | --- | ------------------------ | ------------------- |
| Lápis              |      `P`       |     | Desfazer / refazer       | `Ctrl+Z` / `Ctrl+Y` |
| Pincel             |      `B`       |     | Salvar `.rabisco`        | `Ctrl+S`            |
| Spray              |      `A`       |     | Colar (camada nova)      | `Ctrl+V`            |
| Borracha           |      `E`       |     | Colar na camada atual    | `Ctrl+Shift+V`      |
| Balde              |      `F`       |     | Copiar mesclado          | `Ctrl+Shift+C`      |
| Conta-gotas        |      `I`       |     | Nova camada              | `Ctrl+Shift+N`      |
| Texto              |      `T`       |     | Duplicar camada          | `Ctrl+J`            |
| Formas             |      `U`       |     | Mesclar abaixo           | `Ctrl+Shift+M`      |
| Seleção / laço     |   `S` / `L`    |     | Transformação livre      | `Ctrl+T`            |
| Lupa               |      `Z`       |     | Propriedades da imagem   | `Ctrl+E`            |
| Mover camada       |      `V`       |     | Redimensionar e inclinar | `Ctrl+W`            |
| Trocar Cor 1/Cor 2 |      `X`       |     | Tela inteira             | `F11`               |
| Gradiente          |      `G`       |     | Simetria liga/desliga    | `Shift+S`           |
| Varinha mágica     |      `W`       |     | Régua de desenho         | `Shift+R`           |
| Girar a vista      | `R` + arrastar |     | Girar 15° / voltar a 0°  | `4` `6` / `5`       |
| Espelhar a vista   |      `H`       |     | Estabilizar menos/mais   | `Alt+[` / `Alt+]`   |

Use `Ctrl+F` para repetir o último filtro. A lista completa está em **Uma ajudinha?**, dentro do app, e no [guia de uso](docs/guia-de-uso.md).

## 🗺️ Roteiro

| Versão | O quê                                                                                                                   | Situação |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | :------: |
| 0.1    | Janela Aero, ferramentas básicas, PNG e autosave                                                                        |    ✅    |
| 0.2    | Todas as ferramentas do paint clássico, pincéis, spray, 37 formas, formas próprias, zoom e réguas                       |    ✅    |
| 0.2.1  | Estabilização: testes confiáveis, desempenho medido, autosave por blocos, ribbon adaptável                              |    ✅    |
| 0.3    | Camadas, máscaras, efeitos, colagem, transformação livre, `.rabisco`, PSD e ORA                                         |    ✅    |
| 0.4    | Estabilizador, pressão, simetria e mandala, formas inteligentes, régua e guias, vista girada, gradiente, varinha e dedo |    ✅    |
| 0.5    | Filtros, **ASCII**, pixel art, dithering, meio-tom, camadas de ajuste e melhorias de desenho                             |    ✅    |
| 0.6    | **AI Horde** sem cadastro ou com chave própria, fila cancelável e geração e transformação em nova camada            |    ✅    |
| 0.7    | IA local no navegador: remover fundo, seleção por clique, apagar objeto e ampliar 3×                                    |    ✅    |
| 0.8    | **"Desenhe pra mim"** com planos por descrição, revisão das etapas, execução visível, pausa e desfazer                 |    ✅    |
| 0.9    | **Rabi**, com perguntas, dicas sobre o desenho, lições locais e guias para traçar por cima                              |    ✅    |
| 0.9.2  | Instalação pela web, editor offline e atualização após fechar as janelas anteriores                                  |    ✅    |
| 1.0    | Versão web estável: português, inglês e espanhol, acessibilidade, uso no celular e validação ampla                    |    ✅    |
| Depois | Aplicativo desktop com Tauri                                                                                            |    🔜    |

**Para não nos perdermos:** a ideia original e os pilares estão em [docs/IDEIA.md](docs/IDEIA.md), as ferramentas e bibliotecas pesquisadas (com licença e versão em que entram) em [docs/FERRAMENTAS.md](docs/FERRAMENTAS.md), e tudo o que falta para o sistema ficar completo em [docs/MELHORIAS.md](docs/MELHORIAS.md).

Veja o [roteiro do projeto](ROADMAP.md), o [changelog](CHANGELOG.md) e o [ponto de retomada](prompts/CONTINUAR_1.0.md).

## 🧪 Testes e desempenho

```powershell
npm test                    # testes unitários (Vitest)
npm run test:e2e            # fluxos no navegador (Playwright + Edge)
npm run test:e2e:estavel    # a suíte E2E três vezes seguidas
npm run perf -- --rotulo=x  # mede desenho, filtros, balde, histórico, memória e autosave
```

Os testes de navegador usam o Edge do Windows. Em outra máquina:

```powershell
npx playwright install chromium
$env:PLAYWRIGHT_CHANNEL = 'chromium'
npm run test:e2e
```

Os resultados medidos de cada versão estão em [docs/desempenho.md](docs/desempenho.md). As imagens deste README são geradas pelo próprio app, com `node scripts/capturas.mjs`.

## 🏗️ Como é por dentro

```text
src/
  app/          Interface: janela, ribbon adaptável, painéis, diálogos e atalhos (React)
  canvas/       Coordenador do editor e superfície de desenho
    controle/   Tela e prévias, ferramentas, seleção, colagem, papel, autosave e arquivos
  commands/     Comandos em JSON, execução e histórico (pixels por área + estrutura das camadas)
  document/     Documento com camadas, compositor (modos, máscaras, efeitos) e transformações
  filtros/      Registro, algoritmos e worker dos filtros de imagem
  estilos/      Conversão ASCII e renderização de camadas de texto ASCII
  brushes/      Motor de pincéis por carimbo e aerógrafo
  shapes/       Catálogo de formas, editor de formas próprias e renderização
  tools/        Uma ferramenta por arquivo e o registro com os atalhos
  io/           Abrir, exportar, colar e imprimir imagens
  storage/      IndexedDB: blocos do autosave (com worker de PNG), formas e cores
tests/          unit/ (Vitest) e e2e/ (Playwright)
docs/           Ideia, ferramentas, melhorias, guia de uso, desempenho e imagens
prompts/        Prompts de cada etapa e o ponto de continuação
```

Toda edição vira um **comando JSON** (por exemplo `{ "tipo": "NovaCamada", ... }`). É isso que dá o desfazer preciso e permite ao **Desenhe pra mim** desenhar com as ferramentas do app, passo a passo.

Feito com **TypeScript, React, Vite, Zustand, Immer, Dexie e 7.css**.

## 🙏 Créditos e licença

- Interface inspirada na era Aero com o [7.css](https://github.com/khang-nd/7.css) (MIT). O Rabisco não usa ícones, fontes nem marcas da Microsoft.
- Ícones [Fugue](https://p.yusukekamiyamane.com/) de Yusuke Kamiyamane (CC BY 3.0) e fonte [Selawik](https://github.com/microsoft/Selawik) (OFL).
- O logotipo do Rabisco é original. Todos os créditos estão em [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) e na tela **Sobre** do app.

O código original do Rabisco é distribuído sob a [licença MIT](LICENSE), conforme a decisão da pessoa responsável pelo projeto. Bibliotecas, modelos, fontes e ícones mantêm suas próprias licenças, identificadas nos avisos de terceiros.
