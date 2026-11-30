# Rabisco 1.0 — Fechamento da versão web

A prioridade escolhida é instalar pelo navegador e usar o editor em uma janela própria. O aplicativo web instalável é a primeira entrega de distribuição. O número 1.0 depende do fechamento e da validação do conjunto de funcionalidades.

## Critérios do roteiro original

- Instalar pela web em navegador compatível, abrir offline depois do primeiro carregamento e recuperar o último desenho salvo no dispositivo.
- Atualizar o código sem forçar o recarregamento de um desenho em edição. Validar o ciclo com mais de uma aba e o encerramento e a reabertura do aplicativo.
- Conferir importação, exportação e recuperação de `.rabisco`, PNG, PSD e ORA com os testes existentes e a compilação publicada.
- Executar o fluxo de iniciante previsto no mestre, do primeiro traço à foto em camada, remoção de fundo, texto e PNG em menos de três minutos.
- Verificar teclado, foco, contraste, ampliação e leitor de tela. Repetir as medições do candidato com vinte camadas de 4000 × 4000 e conferir as referências visuais existentes.
- Preparar a interface para os idiomas previstos, revisar a documentação de uso e os avisos de licenças e conferir a decisão pendente sobre a licença do código-fonte.
- Verificar pedidos de IA com contas reais e envio explícito da pessoa. Os testes simulados continuam cobrindo respostas inválidas, cancelamento, cotas, troca de documento, camadas e desfazer.

## Etapa de instalação web

Adicionar manifesto e ícones de instalação, registrar um service worker apenas em produção e guardar os recursos necessários ao editor. As rotas de API e seus resultados ficam fora do cache. Modelos ONNX e WebAssembly são carregados sob demanda e podem ser reaproveitados offline depois de usados online.

Usar a atualização normal do service worker, aplicada após fechar as janelas antigas. O aplicativo não deve forçar recarregamento nem ativar uma versão nova durante um gesto de desenho. Cada worker entrega o HTML e os módulos da própria versão enquanto houver janelas abertas.

Os pesos ONNX desta entrega mantêm os hashes registrados em `docs/modelos-ia.md`. Quando forem substituídos, publicar URLs imutáveis com o hash no caminho e preservar os caminhos anteriores durante a transição das janelas antigas. O cache de dados possui revisão separada do editor.

Validar instalação pelo protocolo do navegador, primeira abertura, carregamento offline de módulos sob demanda, recuperação após fechar a página e ausência de cache das APIs. Publicar e repetir a verificação no endereço HTTPS do Rabisco.

## Distribuição desktop

O roteiro mantém Tauri como uma entrega posterior à instalação web, conforme a prioridade escolhida. Definir sistemas, empacotamento e atualização antes de adicionar as dependências nativas.
