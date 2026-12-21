---
title: Pipeline de eventos em tempo real
sidebar_position: 4
description: Recipe de reúso — fontes de eventos convergindo em um bus que faz fan-out para processadores, com o design de tema "estação" que acompanha light/dark
---

# Pipeline de eventos em tempo real

Três fontes de evento (webhook, sensores IoT, app mobile) convergem em um
event bus que faz fan-out para dois processadores de stream; um dashboard
fecha o ciclo com duas entradas. Este recipe traz um **design visual
customizado** — o tema "estação" — por cima do padrão fan-in/fan-out: a borda
de cada node é pintada pelo papel dele no fluxo, e o diagrama inteiro
acompanha o tema light/dark do site sem nenhum JavaScript de detecção.

## O diagrama ao vivo

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="streaming" />

<p className="vf-caption">Bordas azuis são as fontes, laranja é o bus/processadores (o acento), a tinta fecha com o sink. O diagrama acompanha o tema do site — experimente o alternador light/dark.</p>

## O design: tema "estação"

O look do recipe vem de três ingredientes, todos strings de CSS que a lib
aceita:

1. **Bordas pintadas por papel**: cada node declara seu papel (`source`,
   `core`, `sink`) e o `nodeCss` por node pinta a borda com a variável
   correspondente — a ordem de leitura vira ordem de cor.
2. **Headers em caixa alta com tracking**: o `headerCss` do diagrama transforma
   o header em um rótulo small-caps (letter-spacing + uppercase), deixando a
   borda e o corpo carregarem a cor.
3. **Variáveis de tema**: as cores são referências `var()` para variáveis CSS
   definidas uma vez por tema (`:root` e `[data-theme='dark']`). Custom
   properties atravessam a fronteira do Shadow DOM, então quando o site troca
   de tema os diagramas se repintam sem re-render.

As variáveis (neste site vivem em `src/css/custom.css`):

```css
:root {
  --vf-demo-node-bg: #ffffff;
  --vf-demo-node-border: #1d2530;
  --vf-demo-header-bg: #171e26;
  --vf-demo-header-color: #fafaf7;
  --vf-demo-panel-bg: #fafaf7;
  --vf-demo-ink: #1d2530;
  --vf-demo-accent: #e38b29;
  --vf-demo-grid: rgba(29, 37, 48, 0.35);
  --vf-demo-shadow: 0 1px 4px rgba(29, 37, 48, 0.18);
  --vf-demo-shadow-strong: 0 2px 8px rgba(29, 37, 48, 0.35);
  --vf-demo-role-source: #3e5c76;  /* slate blue */
  --vf-demo-role-core: #e38b29;    /* laranja do acento */
  --vf-demo-role-sink: #1d2530;    /* tinta */
}
[data-theme='dark'] {
  --vf-demo-node-bg: #1f2630;
  --vf-demo-node-border: #3a4552;
  --vf-demo-header-bg: #0c1015;
  --vf-demo-header-color: #f0f4f8;
  --vf-demo-panel-bg: #1a202a;
  --vf-demo-ink: #d8e0e9;
  --vf-demo-accent: #e89a4d;
  --vf-demo-grid: rgba(216, 224, 233, 0.16);
  --vf-demo-shadow: 0 1px 4px rgba(0, 0, 0, 0.45);
  --vf-demo-shadow-strong: 0 2px 8px rgba(0, 0, 0, 0.6);
  --vf-demo-role-source: #7fa6c9;
  --vf-demo-role-core: #e89a4d;
  --vf-demo-role-sink: #b9c5d3;
}
```

## A configuração completa

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const NODE_BG = 'var(--vf-demo-node-bg)';

// Um helper carimba a cor do papel do node — estenda com mais papéis
// (store, cache…) quando o domínio crescer.
const stageCss = (role: 'source' | 'core' | 'sink') =>
  `background-color: ${NODE_BG}; border: 1px solid var(--vf-demo-role-${role});
   border-radius: 6px; width: 150px; box-shadow: var(--vf-demo-shadow);`;

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 60,  y: 100, inputs: 0, outputs: 1, header: 'Webhook',         content: 'HTTP ingress',   nodeCss: stageCss('source') },
    { id: 2, x: 60,  y: 300, inputs: 0, outputs: 1, header: 'IoT Sensors',     content: 'MQTT stream',    nodeCss: stageCss('source') },
    { id: 3, x: 60,  y: 500, inputs: 0, outputs: 1, header: 'Mobile App',      content: 'SDK events',     nodeCss: stageCss('source') },
    { id: 4, x: 340, y: 300, inputs: 1, outputs: 2, header: 'Event Bus',       content: 'Kafka topic',    nodeCss: stageCss('core') },
    { id: 5, x: 620, y: 100, inputs: 1, outputs: 1, header: 'Fraud Detection', content: 'Stream processor', nodeCss: stageCss('core') },
    { id: 6, x: 620, y: 500, inputs: 1, outputs: 1, header: 'Enrichment',      content: 'Join & enrich',  nodeCss: stageCss('core') },
    { id: 7, x: 900, y: 300, inputs: 2, outputs: 0, header: 'Dashboard',       content: 'Real-time UI',   nodeCss: stageCss('sink') },
  ],
  edges: [
    // fan-in: três fontes no bus
    { startNodeIndex: 1, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    // fan-out: o bus roteia para dois processadores pelas portas
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 6, outputTarget: 2, inputTarget: 1 },
    // fan-in de novo: os dois processadores alimentam o dashboard
    { startNodeIndex: 5, endNodeIndex: 7, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 2 },
  ],
  background: { type: 'grid' },
  nodeCss: stageCss('core'),
  headerCss:
    'background-color: transparent; color: var(--vf-demo-header-color);' +
    ' font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase;' +
    ' font-weight: 700; padding: 8px 10px 4px;',
  contentCss: 'padding: 4px 10px 12px; font-size: 13px; color: var(--vf-demo-ink);',
  // Os componentes visuais e o padrão de fundo também seguem o tema
  // pelas mesmas variáveis:
  theme: {
    ink: 'var(--vf-demo-ink)',
    accent: 'var(--vf-demo-accent)',
    'background-color': 'var(--vf-demo-grid)',
  },
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
requestAnimationFrame(() => chart.fitView());
```

## Decisões de layout e styling

- **Fan-in e depois fan-out**: as três fontes empilham na vertical (y
  100/300/500) e convergem no bus, que divide pelas portas para os dois
  processadores. As curvas `bezier` fazem a convergência ler como um único
  stream.
- **Cores de papel fazem anotação**: sem legenda — azul entra, laranja
  processa, tinta aterrissa. Se o domínio tem mais papéis, estenda a union do
  helper e adicione uma variável por papel; o padrão escala.
- **Fundo em grid**: `background: { type: 'grid' }` com a cor mapeada pelo
  `theme` — o padrão escala com o zoom e repinta com o tema.
- **`fitView()` na montagem**: diagramas mais largos que o container se
  beneficiam de um fit após o primeiro frame —
  `requestAnimationFrame(() => chart.fitView())` mostra o pipeline inteiro
  antes do usuário panar.

## Reúso

- **Mais estágios**: duplique as colunas de processadores e deixe o bus crescer
  em `outputs`; cada cor de papel nova é uma variável + um membro da union.
- **Status ao vivo**: marque um estágio como em processamento com
  `chart.updateNode(id, { data: { status: 'running' } })` e pinte via
  `nodeActiveCss` ou uma classe — ver [API imperativa](../imperative-api.md).
- **Contratos entre estágios**: `label` nas arestas documenta o payload entre
  bus e processadores (`label: 'orders.v2'`) — ver [Arestas](../edges.md). As
  cores do label seguem a página quando você sobrescreve o fill/stroke de
  `.edge-label` no seu CSS (este site faz exatamente isso para o dark).