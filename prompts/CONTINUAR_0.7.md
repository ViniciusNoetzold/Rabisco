# Continuar depois da 0.7

A versão 0.7 inclui remoção de fundo, seleção inteligente, remoção de objetos e ampliação 3× por IA local. O código de execução roda em WebAssembly dentro de um worker. Os modelos acompanham a distribuição e ficam disponíveis sob demanda. [Guia de uso](../docs/guia-de-uso.md#ia-local-07) · [Modelos e licenças](../docs/modelos-ia.md) · [Plano da 0.7](PROMPT_0.7.md)

## Continuar a 0.8

O [plano da 0.8](PROMPT_0.8.md) registra o contrato e as etapas do agente **Desenhe pra mim**. A demonstração local na aba **IA** executa dez passos em uma camada própria. Continue pela integração de geração por texto, com revisão da sequência antes de aplicar e testes com respostas simuladas.

## Em outro computador

```powershell
git clone https://github.com/ViniciusNoetzold/Rabisco.git
cd Rabisco
npm install
npm run dev
```

Para abrir na rede local, use `npm run dev -- --host 0.0.0.0`. Valide mudanças com `npm test`, `npm run build` e `npm run test:e2e`. A suíte de IA local usa os modelos distribuídos e uma imagem sintética.
