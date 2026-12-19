# vanilla-flow

**Web Components para construir diagramas de fluxo interativos — sem framework, sem dependências de runtime.**

[![npm version](https://img.shields.io/npm/v/vanilla-flow.svg)](https://www.npmjs.com/package/vanilla-flow)
[![Docs](https://img.shields.io/badge/docs-live%20demo-1D2530)](https://vanilla-flow-ts.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen.svg)](https://github.com/erkylima/vanilla-flow-ts/blob/main/LICENSE)

Biblioteca core do [vanilla-flow-ts](https://github.com/erkylima/vanilla-flow-ts): desenhe
arquiteturas de fluxo — microsserviços, pipelines de dados, micro frontends, CI/CD — como
**Web Components nativos**. Um `<flow-chart>` no DOM, interação completa com mouse, teclado
e touch, e temas via CSS custom properties (`--vf-*`) que re-tematizam o diagrama em tempo
de execução. Funciona em React, Vue, Angular ou em qualquer projeto puro.

## 📚 Documentação

Guia completo com demos ao vivo que acompanham o tema do site (claro e escuro):

| | |
|---|---|
| 🇬🇧 English | <https://vanilla-flow-ts.vercel.app> |
| 🇧🇷 Português | <https://vanilla-flow-ts.vercel.app/pt/> |

## 🚀 Instalação

```bash
npm install vanilla-flow
```

## Uso rápido

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 60,  y: 160, inputs: 0, outputs: 2, header: 'API Gateway' },
    { id: 2, x: 320, y: 60,  inputs: 1, outputs: 1, header: 'Auth Lambda' },
    { id: 3, x: 320, y: 260, inputs: 1, outputs: 1, header: 'Orders Lambda' },
    { id: 4, x: 600, y: 160, inputs: 2, outputs: 0, header: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 2 },
  ],
};

const chart = new FlowChart(config);
document.body.appendChild(chart); // é isso — um <flow-chart> no DOM
```

## Componentes

`FlowChart` (principal), `NodeComponent`, `EdgesComponent`, `FlowBackground`, `FlowMiniMap`,
`FlowControls`, `FlowPanels` e `FlowNodeToolbar` — todos expõem variáveis CSS `--vf-*`:

```css
flow-chart {
  --vf-node-bg: #ffffff;
  --vf-node-border: #1d2530;
  --vf-accent: #e38b29;
}
```

## 📄 Licença

[MIT](https://github.com/erkylima/vanilla-flow-ts/blob/main/LICENSE) © Érky Lima