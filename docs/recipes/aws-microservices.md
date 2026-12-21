---
title: AWS microservices architecture
sidebar_position: 1
description: Reuse recipe — AWS microservices diagram with icons in nodes, per-service data and programmatic editing
---

# AWS microservices architecture

A React app in front of an API Gateway; Cognito authenticates and Lambda
executes, writing into DynamoDB. It's the classic serverless backend scenario
drawn in diagrams — and this is a reuse recipe: the same configuration pattern
serves any architecture you want to document.

## The live diagram

Packets animate along every connection — the data visibly floating from
service to service (`animate: true` on each edge). The payload itself lives
in each node's `data`: `user`, `trace_id` and `token` follow the chain, while
other fields remain local to their service. The top-right panel cycles through
the effective data for each service, and a double click on a node opens an editable data sidebar
(see [Callbacks and data](../callbacks.md) for the pattern):

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="aws" />

<p className="vf-caption">Animated packets flow between services; the panel and double-click sidebar show each node's effective data.</p>

## The full configuration

The examples use the site's [theme variables](./event-streaming.md) and
`/img/` assets. Define the variables and provide those images in your app.

```ts
import { FlowChart, FlowPanels } from 'vanilla-flow';
import type { FlowChartConfig } from 'vanilla-flow';

// The node's content accepts HTML — that's how icons get in.
// Image files are static assets (on this site: /img/aws-*.png).
const awsIcon = (file: string, label: string) =>
  `<div style="display: flex; flex-direction: column; align-items: center;">
     <img src="/img/${file}" height="50" alt="${label}"/>
     <span>${label}</span>
   </div>`;

const flowingKeys = ['user', 'trace_id', 'token'];
const nodeOwnData: Array<Record<string, unknown>> = [
  { user: 'erky', trace_id: 'a1b2c3' },
  { auth: true, route: '/orders' },
  { token: 'jwt.eyJhbGciOiJIUzI1NiIsInR5cCI6' },
  { status: 200, ms: 42 },
  { table: 'orders', stored: true },
];

const nodes = [
  { id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
    content: awsIcon('aws-cloudfront-icon.jpeg', 'Aplicação React'),
    data: nodeOwnData[0] },
  { id: 2, x: 300, y: 200, inputs: 1, outputs: 1,
    content: awsIcon('aws-api-gateway-icon.png', 'AWS API Gateway'),
    data: nodeOwnData[1] },
  { id: 3, x: 500, y: 150, inputs: 1, outputs: 1,
    content: awsIcon('aws-cognito-icon.png', 'Amazon Cognito'),
    data: nodeOwnData[2] },
  { id: 4, x: 700, y: 250, inputs: 1, outputs: 1,
    content: awsIcon('aws-lambda-icon.png', 'Amazon Lambda'),
    data: nodeOwnData[3] },
  { id: 5, x: 950, y: 200, inputs: 1, outputs: 0,
    content: awsIcon('aws-dynamodb-icon.png', 'Amazon DynamoDB'),
    data: nodeOwnData[4] },
];

const edges = [
  { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animate: true },
  { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animate: true },
  { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animate: true },
  { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animate: true },
];

const config: FlowChartConfig = {
  nodes,
  edges,
  nodeCss: 'background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-node-border); width: 140px;',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
  theme: {
    ink: 'var(--vf-demo-ink)',
    surface: 'var(--vf-demo-panel-bg)',
    accent: 'var(--vf-demo-accent)',
    shadow: 'var(--vf-demo-shadow)',
  },
};

const host = document.createElement('div');
host.style.position = 'relative';
document.body.appendChild(host);
const chart = new FlowChart(config);
host.appendChild(chart);
```

### Data panel and editable sidebar

Continue after the configuration above. The sidebar below uses inline styles
for portability; the live demo styles the same controls in the site's CSS.
The panel advances on a 3.2-second timer, independently of packet position.

```ts
const chain = chart.getNodes();
const panels = new FlowPanels();
panels.setAttribute('position', 'top-right');
chart.wrapper.appendChild(panels);

const overrides: Array<Record<string, unknown>> = nodeOwnData.map(() => ({}));
const sidebar = document.createElement('aside');
sidebar.hidden = true;
sidebar.style.cssText = 'position: absolute; inset: 0 auto 0 0; width: 210px; overflow-y: auto; z-index: 12; padding: 10px 12px; background: var(--vf-demo-panel-bg); color: var(--vf-demo-ink); box-shadow: var(--vf-demo-shadow-strong);';
host.appendChild(sidebar);
let sidebarIndex: number | null = null;
let hop = -1;

const syncData = () => {
  const source = nodeOwnData.map((own, i) => ({ ...own, ...overrides[i] }));
  chain.forEach((node, i) => {
    const inherited: Record<string, unknown> = {};
    for (const key of flowingKeys) {
      for (let j = i; j >= 0; j -= 1) {
        if (Object.prototype.hasOwnProperty.call(source[j], key)) {
          inherited[key] = source[j][key];
          break;
        }
      }
    }
    node.setData({ ...inherited, ...source[i] });
  });
};

const labelOf = (index: number) => {
  const node = chain[index];
  return node.props.header ?? String(node.props.content ?? '')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
};

const render = (index: number) => {
  const current = ((index % chain.length) + chain.length) % chain.length;
  const data = chain[current].getData();
  panels.textContent = data
    ? `${labelOf(current)} · ${Object.entries(data).map(([key, value]) => `${key}: ${String(value)}`).join(' · ')}`
    : labelOf(current);
};

const flushSidebarEdits = () => {
  if (sidebarIndex === null) return;
  const index = sidebarIndex;
  sidebar.querySelectorAll<HTMLLabelElement>('label[data-key]').forEach((row) => {
    const key = row.dataset.key;
    const input = row.querySelector('input');
    if (!key || !input) return;
    if (Object.prototype.hasOwnProperty.call(nodeOwnData[index], key)) {
      nodeOwnData[index][key] = input.value;
    } else {
      overrides[index][key] = input.value;
    }
  });
  syncData();
  render(index);
};

const openSidebar = (index: number) => {
  flushSidebarEdits();
  sidebarIndex = index;
  sidebar.replaceChildren();

  const title = document.createElement('strong');
  title.textContent = labelOf(index);
  const save = document.createElement('button');
  save.textContent = 'Salvar';
  const close = document.createElement('button');
  close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar sidebar de dados');
  sidebar.append(title, save, close);

  const data = chain[index].getData();
  if (data) {
    for (const [key, value] of Object.entries(data)) {
      const row = document.createElement('label');
      row.dataset.key = key;
      row.style.display = 'block';
      row.textContent = `${key}: `;
      const input = document.createElement('input');
      input.value = String(value);
      row.appendChild(input);
      sidebar.appendChild(row);
    }
  }
  const status = document.createElement('div');
  sidebar.appendChild(status);
  save.addEventListener('click', () => {
    flushSidebarEdits();
    status.textContent = 'dados gravados na cadeia';
  });
  close.addEventListener('click', () => {
    flushSidebarEdits();
    sidebarIndex = null;
    sidebar.hidden = true;
  });
  sidebar.hidden = false;
};

syncData();
const cycleTimer = window.setInterval(() => render(++hop), 3200);
render(0);
chart.onNodeClick = (node) => {
  hop = chain.indexOf(node);
  render(hop);
  openSidebar(hop);
};

// When removing the demo: window.clearInterval(cycleTimer); host.remove();
```

Edits to a node's own fields update that node; edits to inherited fields create
an override for that node. Subsequent nodes inherit the latest upstream value.
Inputs are text fields, so saved values become strings, as in the demo.

## Layout and styling decisions

- **Icons via `content`**: the component does not render its own icon element
  — `iconCss` only styles an `icon` class you put in `content` yourself. The
  most direct pattern is embedding the `<img>` in the `content` HTML, as
  above. Font Awesome alternative: import the CSS via `cssImports` and use
  `<i class="fa fa-database">` in `content` with `iconCss` pointing at the
  class (see [Nodes](../nodes.md)).
- **Horizontal spread**: `x` grows per stage (100 → 300 → 500 → 700 → 950)
  and the Lambda's `y` sits a bit lower, showing that authentication (Cognito)
  and execution (Lambda) are distinct stages of the same path.
- **`width: 140px` in `nodeCss`** gives room for icon + label without squeezing
  the text; the dark header (`#171E26`) over white paper is the "technical
  drawing" theme of the demo.
- **Selective inherited `data`**: only the keys in `flowingKeys` propagate.
  Local fields and overrides remain on their node; `syncData()` recalculates
  the effective data after edits using `setData()`.
- **Animated flow**: `animate: true` on the edges sends glowing packets along
  each connection, so the reader sees data traveling through the architecture
  without any extra code. The packet color follows the theme
  (`--vf-packet`, else `--vf-accent`) — see
  [Edges](../edges.md#animated-data-flow).

## Reuse

To adapt to another domain (Kubernetes, GCP, internal queues):

1. Swap the `content`/icons for your service catalog — the rest of the
   configuration doesn't change.
2. If icons repeat, extract a factory like the `awsIcon` above (the old demo
   had a `styleAwsNode` that mapped the `content` text to an icon class —
   today it just injects `iconCss`, which requires the matching markup in the
   `content`).
3. To open an edit modal on double click, combine `onNodeClick` with
   `getData()`/`setData()` — the full pattern is in
   [Callbacks and data](../callbacks.md).