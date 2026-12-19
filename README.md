<div align="center">

<img src="static/img/logo.svg" alt="vanilla-flow logo" width="96" height="96" />

# vanilla-flow

**Web Components para diagramas de fluxo interativos — sem framework, sem dependências de runtime.**

[![npm version](https://img.shields.io/npm/v/vanilla-flow.svg)](https://www.npmjs.com/package/vanilla-flow)
[![CI](https://github.com/erkylima/vanilla-flow-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/erkylima/vanilla-flow-ts/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-brightgreen.svg)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-live%20demo-1D2530)](https://vanilla-flow-ts.vercel.app)

</div>

Desenhe arquiteturas de fluxo — microsserviços AWS, pipelines de dados, composição de
micro frontends, CI/CD — como **Web Components nativos**: uma API declarativa,
interação completa com o mouse e teclado, e um visual "planta técnica" que acompanha
o tema da sua aplicação (claro e escuro). Funciona em React, Vue, Angular ou em
qualquer projeto puro — é só HTML no DOM.

## ✨ Destaques

- **Sem framework e sem runtime deps** — zero dependências; o bundle é ESM puro com tipos.
- **Interatividade de ponta**: drag & drop de nodes, pan/zoom, seleção simples e marquee,
  reconexão de arraste, `Ctrl/Cmd+A`, teclado e touch.
- **Componentes visuais prontos**: MiniMap, Controls, Panels e NodeToolbar sobre o node selecionado.
- **Temas com CSS custom properties**: cada node, edge e o fundo expõem `--vf-*` —
  re-tematize tudo com uma troca de variável, em tempo de execução, sem JavaScript.
- **API imperativa**: crie, mova, remova e rotule nodes e conexões por código, com eventos
  DOM padrão para cada mutação.
- **Recipes de reúso**: padrões de diagrama completos (AWS, batch, micro frontends,
  streaming de eventos, CI/CD) com configuração, decisões de layout e demo ao vivo.

## 🚀 Começo rápido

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
document.body.appendChild(chart); // é isso — um <flow-chart> no DOM
```

O mesmo diagrama, nos dois temas do site — o demo ao vivo da homepage:

| Tema claro | Tema escuro |
|---|---|
| ![Homepage com o demo ao vivo em tema claro](images/preview1.png) | ![Homepage com o demo ao vivo em tema escuro](images/preview-dark.png) |

Um dos recipes, o pipeline de eventos em tempo real — fan-in de fontes e fan-out
para consumers, com o design "estação" descrito na documentação:

![Recipe de pipeline de eventos com o design estação](images/preview-recipes.png)

## 📚 Documentação

O site de documentação (Docusaurus) traz guias, referência e **demos ao vivo que
acompanham o tema do site** — inclusive modo escuro:

| | |
|---|---|
| 🇬🇧 English | <https://vanilla-flow-ts.vercel.app> |
| 🇧🇷 Português | <https://vanilla-flow-ts.vercel.app/pt/> |

Na documentação você encontra: [instalação](docs/installation.md),
[começo rápido](docs/getting-started.md), [referência de configuração](docs/configuration.md),
[nodes](docs/nodes.md), [arestas](docs/edges.md), [callbacks](docs/callbacks.md),
[API imperativa](docs/imperative-api.md), [eventos](docs/events.md),
[interações](docs/interactions.md), [componentes visuais](docs/visual-components.md),
[temas](docs/themes.md) e um [exemplo vivo](docs/live-example.md) com todos os recipes.

### Recipes

| Recipe | Diagrama |
|---|---|
| [Microsserviços AWS](docs/recipes/aws-microservices.md) | Gateway → Lambdas → DynamoDB, com ícones e dados por serviço |
| [Processamento batch](docs/recipes/batch-processing.md) | Pipeline linear de estágios com espaçamento generoso |
| [Micro frontends](docs/recipes/microfrontends.md) | Fan-out de um gateway com duas portas de entrada |
| [Pipeline de eventos](docs/recipes/event-streaming.md) | Fontes convergindo em um event bus com fan-out para consumers |
| [CI/CD pipeline](docs/recipes/cicd-pipeline.md) | Lanes de teste paralelas convergindo no build |

## 🎨 Temas

Cada parte do diagrama usa uma variável CSS `--vf-*` com fallback — o que significa que
o mesmo diagrama se re-tematiza sozinho quando as variáveis mudam (ex.: troca de
`data-theme` no `<html>`):

```css
flow-chart {
  --vf-node-bg: #ffffff;
  --vf-node-border: #1d2530;
  --vf-accent: #e38b29;
}
```

Configure também por código, no construtor: `theme: { '--vf-accent': '#e38b29' }`.

## 🛠 Desenvolvimento

```bash
npm install        # instala os workspaces (lib + site)
npm run dev        # build:lib + Docusaurus em http://localhost:3000
npm test           # testes da lib (vitest + jsdom)
npm run typecheck  # verificação de tipos
npm run build      # bundle da lib (dist/) + build estático do site (build/)
```

Estrutura do monorepo (npm workspaces):

- `packages/vanilla-flow/` — a biblioteca, publicada no npm como `vanilla-flow`
- `docs/` (EN) e `i18n/pt/` (PT) — documentação nos dois idiomas
- `src/` — site Docusaurus: páginas, demos ao vivo (`src/components/LiveDemo.tsx`) e tema
- `static/img/` — assets do site

## 🤝 Contribuindo

Issues e pull requests são bem-vindos! Antes de abrir um PR, rode
`npm run typecheck`, `npm test` e `npm run build` (o site falha com links quebrados —
`onBrokenLinks: 'throw'`).

A publicação no npm é automática: uma tag `v<versão>` alinhada com
`packages/vanilla-flow/package.json` dispara a workflow de release, que valida,
testa e publica.

## 📄 Licença

[MIT](LICENSE) © Érky Lima