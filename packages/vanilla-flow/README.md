# vanilla-flow

**Web Components for building interactive flow diagrams — no framework, no runtime dependencies.**

[![npm version](https://img.shields.io/npm/v/vanilla-flow.svg)](https://www.npmjs.com/package/vanilla-flow)
[![Docs](https://img.shields.io/badge/docs-live%20demo-1D2530)](https://vanilla-flow-ts.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen.svg)](https://github.com/erkylima/vanilla-flow-ts/blob/main/LICENSE)

The core library behind [vanilla-flow-ts](https://github.com/erkylima/vanilla-flow-ts): draw
flow architectures — microservices, data pipelines, micro frontends, CI/CD — as
**native Web Components**. One `<flow-chart>` in the DOM, full interaction with mouse, keyboard
and touch, and themes via CSS custom properties (`--vf-*`) that re-theme the diagram at
runtime. Works in React, Vue, Angular or any plain project.

## 📚 Documentation

Complete guide with live demos that follow the site theme (light and dark):

| | |
|---|---|
| 🇬🇧 English | <https://vanilla-flow-ts.vercel.app> |
| 🇧🇷 Português | <https://vanilla-flow-ts.vercel.app/pt/> |

## 🚀 Installation

```bash
npm install vanilla-flow
```

## Quick start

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
document.body.appendChild(chart); // that's it — one <flow-chart> in the DOM
```

## What you can build

- **Nodes** with headers, HTML content, icons and per-node styling (`nodeCss`,
  `headerCss`, `contentCss`) — or theme the whole diagram through `--vf-*`
  CSS variables.
- **Ports** placed horizontally (default) or vertically (`orientation`),
  restyled with CSS (`inputCss`/`outputCss`) or fully replaced with icons and
  images (`renderPort`).
- **Edges** as bezier curves or smooth steps, with labels, animated flow
  (`animation: 'ants' | 'packet'`) or plain lines without arrowheads
  (`arrow: false`). Releasing a connection drag near a port snaps to the
  nearest one (auto-attach).
- **Visual components** — MiniMap, zoom Controls, info Panels and a node
  Toolbar — plus selection, marquee, keyboard editing, touch support and a
  programmatic API (`addNode`, `addEdge`, `fitView`, …).

## Components

`FlowChart` (main), `NodeComponent`, `EdgesComponent`, `FlowBackground`, `FlowMiniMap`,
`FlowControls`, `FlowPanels` and `FlowNodeToolbar` — all expose `--vf-*` CSS variables:

```css
flow-chart {
  --vf-node-bg: #ffffff;
  --vf-node-border: #1d2530;
  --vf-accent: #e38b29;
}
```

## 📄 License

[MIT](https://github.com/erkylima/vanilla-flow-ts/blob/main/LICENSE) © Érky Lima