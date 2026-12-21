---
title: Real-time event pipeline
sidebar_position: 4
description: Reuse recipe — event sources converging into a bus that fans out to processors, with the "station" theme design that follows light/dark
---

# Real-time event pipeline

Three event sources (webhook, IoT sensors, mobile app) converge into an event
bus that fans out to two stream processors; a dashboard closes the cycle with
two inputs. This recipe brings a **custom visual design** — the "station"
theme — on top of the fan-in/fan-out pattern: every node's border is painted
by its role in the flow, and the whole diagram follows the site's light/dark
theme with zero theme-detection JavaScript.

## The live diagram

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="streaming" />

<p className="vf-caption">Blue borders are sources, orange is the bus/processors (the accent), ink closes with the sink. The diagram follows the site theme — try the light/dark switch.</p>

## The design: "station" theme

The recipe's look comes from three ingredients, all plain CSS strings the
library accepts:

1. **Role-painted borders**: each node declares its role (`source`, `core`,
   `sink`) and the per-node `nodeCss` paints the border with the matching
   variable — reading order becomes color order.
2. **Uppercase tracked headers**: the chart-level `headerCss` turns the header
   into a small-caps label (letter-spacing + uppercase), leaving the border
   and body to carry the color.
3. **Theme variables**: the colors are `var()` references to CSS variables
   defined once per theme (`:root` and `[data-theme='dark']`). Custom
   properties cross the Shadow DOM boundary, so when the site switches theme
   the diagrams re-color themselves with no re-render.

The variables (this site keeps them in `src/css/custom.css`):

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
  --vf-demo-role-core: #e38b29;    /* accent orange */
  --vf-demo-role-sink: #1d2530;    /* ink */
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

## The full configuration

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const NODE_BG = 'var(--vf-demo-node-bg)';

// One helper stamps the node's role color — extend it with more roles
// (store, cache…) as the domain grows.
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
    // fan-in: three sources into the bus
    { startNodeIndex: 1, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    // fan-out: the bus routes to two processors by port
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 6, outputTarget: 2, inputTarget: 1 },
    // fan-in again: both processors feed the dashboard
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
  // The visual components and the background pattern also follow the theme
  // through the same variables:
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

## Layout and styling decisions

- **Fan-in then fan-out**: the three sources stack vertically (y 100/300/500)
  and converge into the bus, which splits by port into the two processors. The
  bezier curves make the convergence read as a single stream.
- **Role colors do the annotating**: no legend needed — blue enters, orange
  processes, ink lands. If your domain has more roles, extend the helper's
  union and add a variable per role; the pattern scales.
- **Grid background**: `background: { type: 'grid' }` with the color mapped
  through `theme` — the pattern scales with zoom and re-colors with the theme.
- **`fitView()` on mount**: diagrams wider than the container benefit from a
  fit after the first frame — `requestAnimationFrame(() => chart.fitView())`
  shows the whole pipeline before the user pans.

## Reuse

- **More stages**: duplicate the processor columns and let the bus grow
  `outputs`; each new role color is one variable + one union member.
- **Live status**: mark a stage as processing with
  `chart.updateNode(id, { data: { status: 'running' } })` and paint it via
  `nodeActiveCss` or a class — see [Imperative API](../imperative-api.md).
- **Contracts between stages**: edge `label`s document the payload between bus
  and processors (`label: 'orders.v2'`) — see [Edges](../edges.md). The label
  colors follow the page when you override `.edge-label` fill/stroke in your
  CSS (this site does exactly that for dark mode).