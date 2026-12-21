---
title: Batch processing with workers
sidebar_position: 2
description: Reuse recipe — batch pipeline (S3, Glue, Batch, Redshift) with nodes labeled by header and content
---

# Batch processing with workers

A batch pipeline: data lands in S3, Glue transforms, Batch processes in
parallel and the result goes to Redshift. It's the simplest recipe of the set
— and the best starting point when your diagram is a **linear pipeline** with
named stages.

## The live diagram

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="batch" />

<p className="vf-caption">Linear pipeline: each node is a stage of the batch, from the raw bucket to the warehouse.</p>

## The full configuration

The colors reference the site's CSS variables (see the
[event pipeline](./event-streaming.md#the-design-station-theme)); define
equivalent variables in your application.

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Raw Data',      content: 'Amazon S3 Bucket' },
    { id: 2, x: 300, y: 200, inputs: 1, outputs: 1, header: 'ETL Job',       content: 'AWS Glue Job' },
    { id: 3, x: 500, y: 200, inputs: 1, outputs: 1, header: 'Batch Compute', content: 'AWS Batch' },
    { id: 4, x: 700, y: 200, inputs: 1, outputs: 1, header: 'Processed Data', content: 'Amazon S3 (Processed)' },
    { id: 5, x: 900, y: 200, inputs: 1, outputs: 0, header: 'Warehouse',     content: 'Amazon Redshift' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-node-border); width: 140px;',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
```

## Layout and styling decisions

- **`header` + `content` with fixed roles**: the header is the stage's *role*
  (Raw Data, ETL Job…) and the content is the *service* executing it (S3,
  Glue…). That pair becomes a readable mini-DDL: every node of the pipeline
  tells the same story in two lines.
- **Linear pipeline**: all nodes at `y: 200`, growing `x` and a single edge
  between consecutive stages — the drawing stays readable without overlays.
  For a taller layout, use the snap grid (`snapToGrid`) and position across
  multiple rows.
- **No icons**: a linear pipeline reads well with text alone; the icons of the
  microservices recipe only pay off when the service catalog is visual.
- **200px spacing** between stages gives breathing room for `bezier` (default)
  edges and for labels, if you add `label` on them.

## Reuse

- **Worker parallelism**: swap the single stage for a column layout — a
  "Dispatch" node with `outputs: N` connecting N identical workers and a
  "Collect" with `inputs: N` (the fan-out pattern is in
  [Edges](../edges.md) and the [micro frontends](./microfrontends.md) recipe).
- **Batch progress**: listen to `nodesChange`/`selectionChange` and mark the
  current stage via `chart.updateNode(id, { data: { status: 'running' } })` —
  see [Imperative API](../imperative-api.md).
- **Edge labels**: `chart.addEdge({ source: 1, target: 2, label: 'daily batch' })`
  documents the contract between stages right in the diagram.