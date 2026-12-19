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
in each node's `data`: every hop inherits the previous service's data and
adds its own. The top-right panel displays the transmitted data as it reaches
each service, and a double click on a node opens an editable data sidebar
(see [Callbacks and data](../callbacks.md) for the pattern):

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="aws" />

<p className="vf-caption">Data packets flow between services; nodes carry icons in <code>content</code> (HTML) and data in <code>data</code> — inherited hop by hop, displayed in the panel and in the double-click sidebar.</p>

## The full configuration

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

// The node's content accepts HTML — that's how icons get in.
// Image files are static assets (on this site: /img/aws-*.png).
const awsIcon = (file: string, label: string) =>
  `<div style="display: flex; flex-direction: column; align-items: center;">
     <img src="/img/${file}" height="50" alt="${label}"/>
     <span>${label}</span>
   </div>`;

// The data is inherited hop by hop: each service adds its own fields to
// the payload received from the previous one (explicit spread).
const baseData = { user: 'erky', trace_id: 'a1b2c3' };
const authData = { ...baseData, auth: true, route: '/orders' };
const tokenData = { ...authData, token: 'jwt.eyJhbGciOiJIUzI1NiIsInR5cCI6' };
const execData = { ...tokenData, status: 200, ms: 42 };
const storedData = { ...execData, table: 'orders', stored: true };

const nodes = [
  { id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
    content: awsIcon('aws-cloudfront-icon.jpeg', 'React App'),
    data: baseData },
  { id: 2, x: 300, y: 200, inputs: 1, outputs: 1,
    content: awsIcon('aws-api-gateway-icon.png', 'AWS API Gateway'),
    data: authData },
  { id: 3, x: 500, y: 150, inputs: 1, outputs: 1,
    content: awsIcon('aws-cognito-icon.png', 'Amazon Cognito'),
    data: tokenData },
  { id: 4, x: 700, y: 250, inputs: 1, outputs: 1,
    content: awsIcon('aws-lambda-icon.png', 'Amazon Lambda'),
    data: execData },
  { id: 5, x: 950, y: 200, inputs: 1, outputs: 0,
    content: awsIcon('aws-dynamodb-icon.png', 'Amazon DynamoDB'),
    data: storedData },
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
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
  // onNodeClick fires on double click (see docs/callbacks.md) — in the
  // live demo it opens the editable data sidebar for that node
  onNodeClick: (node) => console.log(node.getData()),
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
```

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
- **Inherited `data` per node**: each service's payload grows one field-set
  per hop — the config above shows the explicit spreads. The live demo reads
  it with `node.getData()`, shows the transmitted data in a top-right
  `FlowPanels` card and opens an editable sidebar on double click (writing
  back with `setData()` — see [Callbacks and data](../callbacks.md)).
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