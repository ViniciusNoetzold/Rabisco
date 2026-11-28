# Rabisco 0.7 — IA local para editar imagens

A aba **IA** ganha quatro ações sobre o papel. O Rabisco serve os modelos junto com o editor. Cada operação carrega seu modelo sob demanda e trabalha em um Web Worker WebAssembly, inclusive no endereço HTTP da rede local. As imagens foram projetadas para permanecer no navegador durante essas operações.

## Modelos e decisões

- **Remover fundo** usa U²-Net lite. A máscara suave é aplicada na resolução original, preservando a transparência. [Código e pesos de origem](https://github.com/xuebinqin/U-2-Net) · [Conversão ONNX](https://github.com/danielgatis/rembg/blob/main/rembg/sessions/u2netp.py)
- **Seleção inteligente** usa SlimSAM com dois modelos quantizados. Um clique na prévia delimita um objeto e o resultado entra na seleção normal do editor. [Modelo](https://huggingface.co/Xenova/slimsam-77-uniform)
- **Apagar objeto** usa LaMa na região selecionada. A ferramenta mantém os pixels fora da seleção. [Conversão ONNX](https://huggingface.co/othytenk/lama-int4-int8) · [Projeto original](https://github.com/advimman/lama)
- **Ampliar 3×** usa ESPCN para a luminância e interpola cor e alfa. Processa em blocos com sobreposição, respeitando os limites do papel. [Modelo](https://huggingface.co/onnxmodelzoo/super-resolution-10)
- Use ONNX Runtime Web com WebAssembly e um thread no worker. Cada edição de pixels cria uma camada nova. Os originais ficam disponíveis no documento e uma ação de desfazer restaura a composição anterior. [Distribuição do runtime](https://onnxruntime.ai/docs/tutorials/web/deploy.html)

## Etapas

1. Verificar a proveniência, os SHA-256 e as licenças dos modelos. Integrar o carregamento do worker, o andamento e o cancelamento.
2. Integrar a prévia e o clique de seleção. Aplicar uma remoção de fundo ou de objeto como edição reversível com os originais preservados.
3. Integrar a ampliação, validando tamanho antes de calcular. Aplicar o papel expandido e a camada em uma edição única.
4. Rodar testes unitários, compilação e suíte completa no Edge. Verificar inferência real com imagens sintéticas ou de teste, sem enviar desenhos, e registrar o que foi medido. Atualizar o guia e o ponto de continuação.
