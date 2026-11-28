# Créditos e avisos de terceiros

Os componentes abaixo são distribuídos ou usados no desenvolvimento do Rabisco. As versões exatas das bibliotecas ficam em `package-lock.json`. A build reúne os textos integrais publicados pelos pacotes e os avisos complementares em `public/licencas/`.

## Recursos visuais distribuídos

### Fugue Icons 3.5.6

Ícones por **Yusuke Kamiyamane**, © 2013 Yusuke Kamiyamane. Todos os direitos reservados.

- Fonte oficial: https://p.yusukekamiyamane.com/
- Licença: **Creative Commons Attribution 3.0 Unported (CC BY 3.0)** — https://creativecommons.org/licenses/by/3.0/
- Distribuição: subconjunto de arquivos PNG originais em `public/icons/`, sem alteração dos pixels. Redimensionamento de apresentação pode ocorrer via CSS.
- Aviso original do autor: `public/icons/FUGUE-LICENSE.txt`.

### Selawik 1.01

© 2015 Microsoft Corporation. Fonte livre disponibilizada sob a **SIL Open Font License 1.1 (OFL-1.1)**.

- Fonte e distribuição oficial: https://github.com/microsoft/Selawik
- Binários oficiais: https://github.com/microsoft/Selawik/releases/tag/1.01
- Arquivos originais de fonte em `public/fonts/`; nenhuma modificação no desenho da fonte.
- Licença integral: `public/fonts/OFL.txt`.

Selawik é usada por sua licença livre. O aplicativo não distribui fontes proprietárias, logotipos ou sons de terceiros restritos. O logotipo Rabisco foi criado especificamente para este projeto.

## Bibliotecas do aplicativo

| Componente                       | Licença    | Fonte                                                         |
| -------------------------------- | ---------- | ------------------------------------------------------------- |
| React e React DOM                | MIT        | https://github.com/facebook/react                             |
| 7.css                            | MIT        | https://github.com/khang-nd/7.css                             |
| Zustand                          | MIT        | https://github.com/pmndrs/zustand                             |
| Immer                            | MIT        | https://github.com/immerjs/immer                              |
| Dexie.js                         | Apache-2.0 | https://github.com/dexie/Dexie.js                             |
| ONNX Runtime Web e Common 1.30.0 | MIT        | https://github.com/microsoft/onnxruntime/releases/tag/v1.30.0 |
| guid-typescript 1.0.9            | ISC        | https://www.npmjs.com/package/guid-typescript/v/1.0.9         |

O `LICENSE` e o `ThirdPartyNotices.txt` do ONNX Runtime foram copiados da referência `v1.30.0` do repositório da Microsoft pela distribuição do jsDelivr. As cópias ficam em `public/licencas/`. [Licença MIT](https://cdn.jsdelivr.net/gh/microsoft/onnxruntime@v1.30.0/LICENSE) · [Avisos do runtime](https://cdn.jsdelivr.net/gh/microsoft/onnxruntime@v1.30.0/ThirdPartyNotices.txt)

A versão 1.0.9 de `guid-typescript` declara a licença ISC e o autor `nicolas`. O aviso usa o texto padronizado pelo SPDX. [Pacote 1.0.9](https://registry.npmjs.org/guid-typescript/1.0.9) · [Texto ISC](https://spdx.org/licenses/ISC.html)

## Modelos de imagem distribuídos

U²-Net lite, SlimSAM-77 Uniform, LaMa quantizado e ESPCN 3× são distribuídos sob Apache-2.0. A lista de autores, pesos ONNX, revisões e hashes SHA-256 fica no inventário dos modelos, que também é incluído no aviso gerado na build. [Inventário dos modelos](docs/modelos-ia.md) · [Texto Apache 2.0](public/modelos/LICENSE-APACHE-2.0.txt)

## Ferramentas de desenvolvimento e testes

O formatador Prettier é utilizado apenas no desenvolvimento, sob licença MIT: https://github.com/prettier/prettier.

| Componente                    | Licença    | Fonte                                              |
| ----------------------------- | ---------- | -------------------------------------------------- |
| TypeScript                    | Apache-2.0 | https://github.com/microsoft/TypeScript            |
| Vite e plugin React           | MIT        | https://github.com/vitejs/vite                     |
| Vitest                        | MIT        | https://github.com/vitest-dev/vitest               |
| Playwright                    | Apache-2.0 | https://github.com/microsoft/playwright            |
| fake-indexeddb                | Apache-2.0 | https://github.com/dumbmatter/fakeIndexedDB        |
| Tipos React (DefinitelyTyped) | MIT        | https://github.com/DefinitelyTyped/DefinitelyTyped |

A licença do código do Rabisco ainda será definida pela pessoa responsável. As licenças de terceiros não atribuem automaticamente uma licença ao código do projeto.
