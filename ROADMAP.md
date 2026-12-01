# Roteiro do Rabisco

Cada etapa deve ser utilizável, documentada e validada antes de iniciar a seguinte. A presença de uma etapa neste roteiro não indica implementação.

| Versão | Entrega                                                                                                                                                       | Estado                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| 0.1    | Shell Aero com 7.css, canvas único, lápis, pincel, borracha, balde, formas básicas, Cor 1/Cor 2, seleção retangular, histórico, PNG e autosave                | Concluída e validada               |
| 0.2    | Paridade das ferramentas clássicas, texto editável durante inserção, zoom/pan e atalhos completos                                                             | Concluída e validada em 24/11/2026 |
| 0.2.1  | Estabilização: testes confiáveis, desempenho medido, pixels só no canvas, autosave por blocos, editor em módulos, ribbon adaptável e carregamento sob demanda | Concluída e validada em 24/11/2026 |
| 0.3    | Camadas, importar/colar imagem, transformação livre, formato .rabisco, PSD e ORA                                                                              | Concluída e validada em 25/11/2026 |
| 0.4    | Estabilizador, pressão, simetria, formas inteligentes, régua e guias, rotação da vista, gradiente e varinha (prompt em prompts/PROMPT_0.4.md)                 | Concluída e validada em 26/11/2026 |
| 0.5    | Filtros, ASCII, pixel art, dithering, meio-tom, camadas de ajuste e melhorias de desenho (prompt em prompts/PROMPT_0.5.md)                                      | Concluída (0.5.0)                  |
| 0.6    | AI Horde anônimo ou com chave própria, fila cancelável e geração e transformação em nova camada                                                             | Implementada (0.6.0)               |
| 0.7    | Modelos locais sob demanda, seleção inteligente, remoção de fundo, apagar objeto e ampliação 3×                                                               | Implementada (0.7.0)               |
| 0.8    | Agente “Desenhe pra mim” com planos por descrição, revisão, execução visível, continuidade por texto e desfazer                                               | Implementada (0.8.1)               |
| 0.9    | Tutor Rabi, perguntas com captura confirmada, lições locais e guias para traçar por cima                                                                      | Implementada (0.9.0)               |
| 0.9.2  | Instalação PWA, editor offline e atualização após fechar as janelas anteriores                                                                               | Implementada                      |
| 1.0    | i18n (pt-BR, en, es), acessibilidade ampliada, uso no celular, testes visuais e documentação final                                                         | Publicada (1.0.1)                  |
| Depois | Aplicativo desktop com Tauri                                                                                                                                  | Planejada                          |

O [plano da 1.0](prompts/PROMPT_1.0.md) registra os critérios da versão web. O [ponto de retomada](prompts/CONTINUAR_1.0.md) indica por onde continuar.

O [fechamento da 1.0](prompts/PROMPT_1.0.md) priorizou a instalação pela web, conforme a escolha da pessoa responsável. A 1.0.0 conclui a versão web com idiomas, acessibilidade e uso no celular. Ficam para validação manual o uso em aparelhos reais e os pedidos de IA com contas reais. A distribuição desktop com Tauri vem depois.

## Próximos critérios de validação

- Garantir que cada resultado de IA entre em nova camada e possa ser desfeito.
- Auditar licenças de bibliotecas e modelos antes de incorporá-los.
- Não enviar desenhos para provedores sem ação explícita e identificação do destinatário.
- Validar o fluxo de desenhar, importar foto, remover fundo, adicionar texto e exportar em menos de três minutos quando essas funções estiverem disponíveis.
- Medir desempenho do compositor com 20 camadas em 4000 × 4000; manter tarefas pesadas fora da thread de interface.
- Completar testes de camadas, ASCII, provedores simulados e agente com dez comandos conforme as etapas correspondentes.

O código original é distribuído sob a [licença MIT](LICENSE), confirmada pela pessoa responsável em 30/11/2026.
