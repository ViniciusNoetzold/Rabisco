# Continuar depois da 0.7

A versão 0.7 inclui remoção de fundo, seleção inteligente, remoção de objetos e ampliação 3× por IA local. O código de execução roda em WebAssembly dentro de um worker. Os modelos acompanham a distribuição e ficam disponíveis sob demanda. [Guia de uso](../docs/guia-de-uso.md#ia-local-07) · [Modelos e licenças](../docs/modelos-ia.md) · [Plano da 0.7](PROMPT_0.7.md)

## Planejar a 0.8

- Escrever `prompts/PROMPT_0.8.md` para o agente **Desenhe pra mim**.
- Mapear quais comandos JSON o agente pode propor, seus parâmetros válidos e o que precisa de confirmação antes de tocar no documento.
- Planejar uma sequência visível, com pausa, cancelamento e desfazer. Testar comandos inválidos, troca de documento e retomada após erro.
- Definir os provedores e os dados enviados somente depois de conferir a documentação e a disponibilidade atuais.

## Em outro computador

```powershell
git clone https://github.com/ViniciusNoetzold/Rabisco.git
cd Rabisco
npm install
npm run dev
```

Para abrir na rede local, use `npm run dev -- --host 0.0.0.0`. Valide mudanças com `npm test`, `npm run build` e `npm run test:e2e`. A suíte de IA local usa os modelos distribuídos e uma imagem sintética.
