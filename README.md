<div align="center">

<img src="static/img/logo.svg" alt="vanilla-flow logo" width="96" height="96" />

# vanilla-flow

**Web Components for interactive flow diagrams — no framework, no runtime dependencies.**

[![npm version](https://img.shields.io/npm/v/vanilla-flow.svg)](https://www.npmjs.com/package/vanilla-flow)
[![CI](https://github.com/erkylima/vanilla-flow-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/erkylima/vanilla-flow-ts/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen.svg)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-live%20demo-1D2530)](https://vanilla-flow-ts.vercel.app)

</div>

Draw flow architectures — AWS microservices, data pipelines, micro frontend composition,
CI/CD — as **native Web Components**: a declarative API, full mouse and keyboard
interaction, and a "blueprint" visual that follows your application's theme (light
and dark). Works in React, Vue, Angular or any plain project — it's just HTML in the DOM.

## ✨ Highlights

- **No framework and no runtime deps** — zero dependencies; the bundle is pure ESM with types.
- **Top-tier interactivity**: node drag & drop, pan/zoom, single and marquee selection,
  drag re-connection, `Ctrl/Cmd+A`, keyboard and touch.
- **Ready-made visual components**: MiniMap, Controls, Panels and NodeToolbar over the selected node.
- **Themes with CSS custom properties**: every node, edge and the background expose `--vf-*` —
  re-theme everything with a single variable change, at runtime, without JavaScript.
- **Imperative API**: create, move, remove and label nodes and connections from code, with
  standard DOM events for every mutation.
- **Reuse recipes**: complete diagram patterns (AWS, batch, micro frontends,
  event streaming, CI/CD) with configuration, layout decisions and a live demo.

## 🚀 Quick start

```bash
npm install vanilla-flow
```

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

The same diagram, in both site themes — the homepage live demo:

| Light theme | Dark theme |
|---|---|
| ![Homepage with the live demo in light theme](images/preview1.png) | ![Homepage with the live demo in dark theme](images/preview-dark.png) |

One of the recipes, the real-time event pipeline — fan-in from sources and fan-out
to consumers, with the "station" design described in the docs:

![Event pipeline recipe with the station design](images/preview-recipes.png)

## 📚 Documentation

The docs site (Docusaurus) brings guides, reference and **live demos that follow the
site theme** — including dark mode:

| | |
|---|---|
| 🇬🇧 English | <https://vanilla-flow-ts.vercel.app> |
| 🇧🇷 Português | <https://vanilla-flow-ts.vercel.app/pt/> |

In the docs you'll find: [installation](docs/installation.md),
[quick start](docs/getting-started.md), [configuration reference](docs/configuration.md),
[nodes](docs/nodes.md), [edges](docs/edges.md), [callbacks](docs/callbacks.md),
[imperative API](docs/imperative-api.md), [events](docs/events.md),
[interactions](docs/interactions.md), [visual components](docs/visual-components.md),
[themes](docs/themes.md) and a [live example](docs/live-example.md) with all the recipes.

### Recipes

| Recipe | Diagram |
|---|---|
| [AWS microservices](docs/recipes/aws-microservices.md) | Gateway → Lambdas → DynamoDB, with icons and per-service data |
| [Batch processing](docs/recipes/batch-processing.md) | Linear pipeline of stages with generous spacing |
| [Micro frontends](docs/recipes/microfrontends.md) | Fan-out from a gateway with two entry points |
| [Event pipeline](docs/recipes/event-streaming.md) | Sources converging into an event bus with fan-out to consumers |
| [CI/CD pipeline](docs/recipes/cicd-pipeline.md) | Parallel test lanes converging into the build |

## 🎨 Themes

Every part of the diagram uses a `--vf-*` CSS variable with a fallback — which means the
same diagram re-themes itself when the variables change (e.g. flipping `data-theme`
on `<html>`):

```css
flow-chart {
  --vf-node-bg: #ffffff;
  --vf-node-border: #1d2530;
  --vf-accent: #e38b29;
}
```

You can also configure it from code, in the constructor: `theme: { '--vf-accent': '#e38b29' }`.

## 🛠 Development

```bash
npm install        # installs the workspaces (lib + site)
npm run dev        # build:lib + Docusaurus at http://localhost:3000
npm test           # lib tests (vitest + jsdom)
npm run typecheck  # type checking
npm run build      # lib bundle (dist/) + static site build (build/)
```

Monorepo structure (npm workspaces):

- `packages/vanilla-flow/` — the library, published on npm as `vanilla-flow`
- `docs/` (EN) and `i18n/pt/` (PT) — documentation in both languages
- `src/` — Docusaurus site: pages, live demos (`src/components/LiveDemo.tsx`) and theme
- `static/img/` — site assets

## 🤝 Contributing

Issues and pull requests are welcome! Before opening a PR, run
`npm run typecheck`, `npm test` and `npm run build` (the site fails on broken links —
`onBrokenLinks: 'throw'`).

Publishing to npm is automatic: a `v<version>` tag aligned with
`packages/vanilla-flow/package.json` triggers the release workflow, which validates,
tests and publishes.

## 📄 License

[MIT](LICENSE) © Érky Lima