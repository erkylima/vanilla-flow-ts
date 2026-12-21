---
title: Micro frontends composition
sidebar_position: 3
description: Reuse recipe — fan-out from a gateway to independent services, each serving its own frontend
---

# Micro frontends composition

A shell in front of an API Gateway routes to independent services, each
serving its own frontend. The diagram is a **fan-out**: one node with multiple
outputs connecting parallel paths — the most useful pattern of the recipe,
because every "one hub, N spokes" diagram inherits the same configuration.

## The live diagram

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="microfrontends" />

<p className="vf-caption">The Gateway has <code>outputs: 2</code> and each connection declares which port it uses.</p>

## The full configuration

The colors reference the site's CSS variables (see the
[event pipeline](./event-streaming.md#the-design-station-theme)); define
equivalent variables in your application.

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 2, header: 'API Gateway',     content: 'AWS API Gateway' },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1, header: 'Products Service', content: 'AWS Lambda' },
    { id: 3, x: 300, y: 300, inputs: 1, outputs: 1, header: 'Cart Service',    content: 'AWS Lambda' },
    { id: 4, x: 500, y: 100, inputs: 1, outputs: 0, header: 'Product UI', content: 'Microfrontend A (S3/CloudFront)' },
    { id: 5, x: 500, y: 300, inputs: 1, outputs: 0, header: 'Cart UI',    content: 'Microfrontend B (S3/CloudFront)' },
  ],
  edges: [
    // gateway port 1 → products; port 2 → cart
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-node-border); width: 140px;',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
```

## Layout and styling decisions

- **Ports named by index**: the gateway declares `outputs: 2` and each edge
  picks the port with `outputTarget` (1 = top, 2 = bottom). The two-row layout
  (`y: 100` and `y: 300`) visually matches the two ports — the drawing tells
  the routing without annotations.
- **Columns per layer**: gateway (x 100), services (x 300) and frontends
  (x 500). Vertical layers = responsibilities; it's the same trick as the
  microservices recipe, just with two parallel paths.
- **`outputTarget`/`inputTarget` are 1-based** and reference the ports in
  creation order (see [Edges](../edges.md) and
  [Imperative API](../imperative-api.md), where handles are 0-based).

## Reuse

- **N spokes**: for 3+ services, increase the hub's `outputs` and repeat the
  pair (service → UI) with `y` in 100px steps. Marquee and group selection
  (see [Interactions](../interactions.md)) let the user reorganize the spokes
  without editing config.
- **Add a frontend at runtime**:

```ts
chart.addNode({ id: 6, x: 300, y: 500, inputs: 1, outputs: 1, header: 'Orders Service', content: 'AWS Lambda' });
chart.addNode({ id: 7, x: 500, y: 500, inputs: 1, outputs: 0, header: 'Orders UI', content: 'Microfrontend C (S3/CloudFront)' });
chart.addEdge({ source: 1, target: 6, sourceHandle: 2, label: 'orders' });
chart.addEdge({ source: 6, target: 7 });
```

- **Conditional routing**: `validateConnection` can reject already-used ports
  (each port = one route), and the `connect` event records the choice for a
  real routing backend — see [Events](../events.md).