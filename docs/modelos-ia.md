# Modelos de imagem da IA local

O Rabisco serve os arquivos abaixo de `public/modelos/` e os carrega sob demanda. Os ONNX são distribuídos nas versões indicadas, com nomes de arquivo simplificados. A licença Apache 2.0 acompanha a distribuição em `public/modelos/LICENSE-APACHE-2.0.txt`.

| Arquivo do Rabisco           |      Bytes | SHA-256                                                            |
| ---------------------------- | ---------: | ------------------------------------------------------------------ |
| `u2netp.onnx`                |  4.574.861 | `309c8469258dda742793dce0ebea8e6dd393174f89934733ecc8b14c76f4ddd8` |
| `slimsam-codificador.onnx`   |  8.882.165 | `cce23c7b2e5d4f330932738fb67ba518e04b0d99ccdd1cccd22a7da4e01f2971` |
| `slimsam-decodificador.onnx` |  4.903.810 | `cb90b279f549d2cab7fd6e20c38522438c65d84bdcca3d2a764cff7d857fdce2` |
| `lama.onnx`                  | 36.931.151 | `4e3b78a253eb4abf21896811c928ffa91214b916e5d6ced24cecdd7999b4aaa1` |
| `ampliar-espcn.onnx`         |    240.078 | `85f36ff88cc504a24af5e0602148bc56a8aa09a58eca8c0da2756f3e8186035e` |

## U²-Net lite

Modelo para recorte de primeiro plano de Xuebin Qin, Zichen Zhang, Chenyang Huang, Masood Dehghan, Osmar Zaïane e Martin Jagersand. A conversão ONNX é distribuída pelo projeto rembg na versão `v0.0.0`. O rembg aponta a licença dos pesos para o projeto original do U²-Net. [U²-Net](https://github.com/xuebinqin/U-2-Net) · [Licença do projeto original](https://github.com/xuebinqin/U-2-Net/blob/master/LICENSE) · [Publicação ONNX](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx) · [Nota de procedência do rembg](https://github.com/danielgatis/rembg/issues/837)

## SlimSAM-77 Uniform

Modelo de seleção de Zigeng Chen, Gongfan Fang, Xinyin Ma e Xinchao Wang. O SlimSAM deriva do Segment Anything, de Alexander Kirillov e colaboradores da Meta AI. O repositório de Xenova publicou os pesos quantizados em ONNX sob Apache-2.0 na revisão `5850ab45f587c112167512ffef949107115e26a0`. [SlimSAM](https://github.com/czg1225/SlimSAM) · [Segment Anything](https://github.com/facebookresearch/segment-anything) · [Pesos ONNX](https://huggingface.co/Xenova/slimsam-77-uniform/tree/5850ab45f587c112167512ffef949107115e26a0/onnx)

## LaMa quantizado

Modelo de preenchimento de Roman Suvorov, Elizaveta Logacheva, Anton Mashikhin, Anastasia Remizova, Arsenii Ashukha, Aleksei Silvestrov, Naejin Kong, Harshith Goka, Kiwoong Park e Victor Lempitsky. A conversão ONNX é de Carve. A variante publicada por othytenk na revisão `b52ebb642126086fe3da1524a3b1d7629ae4c6a9` quantiza pesos em INT4 e INT8 e limita a quatro as dimensões dos tensores nas unidades de Fourier. A ficha do arquivo distribuído declara Apache-2.0 e cita o conjunto de treinamento Places2. [Artigo LaMa](https://arxiv.org/abs/2109.07161) · [Implementação original](https://github.com/advimman/lama) · [Conversão ONNX](https://huggingface.co/Carve/LaMa-ONNX) · [Variante quantizada e créditos](https://huggingface.co/othytenk/lama-int4-int8/tree/b52ebb642126086fe3da1524a3b1d7629ae4c6a9) · [Places2](http://places2.csail.mit.edu/)

## ESPCN 3×

Modelo de super-resolução `super-resolution-10.onnx`, publicado pelo ONNX Model Zoo na revisão `395472c`. A arquitetura segue o trabalho de Wenzhe Shi e colaboradores sobre convoluções subpixel. Os exemplos de referência do PyTorch publicam a implementação e a reconstrução de cor após ampliar a luminância. [Ficha e licença](https://huggingface.co/onnxmodelzoo/super-resolution-10) · [Versão distribuída](https://huggingface.co/onnxmodelzoo/super-resolution-10/resolve/395472c/super-resolution-10.onnx) · [Artigo ESPCN](https://arxiv.org/abs/1609.05158) · [Exemplo PyTorch](https://github.com/pytorch/examples/tree/main/super_resolution)
