---
title: CI/CD pipeline
sidebar_position: 5
description: Reuse recipe — pipeline with parallel test lanes converging into the build, in the "station" theme design
---

# CI/CD pipeline

A delivery pipeline drawn as a diagram: the commit opens the line, lint splits
it into two parallel test lanes that converge into the build, and staging +
production close it. Like the [event pipeline](./event-streaming.md) recipe,
it uses the "station" design — border painted by role — and follows the site's
light/dark theme through CSS variables.

## The live diagram

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="cicd" />

<p className="vf-caption">Two test lanes run in parallel and converge into Build &amp; Push — the lanes read as parallel because they sit at different <code>y</code>.</p>

## Why a diagram for a pipeline?

Pipelines live in YAML, but YAML doesn't show *shape*: parallel lanes,
convergence points and (in real life) retry/rollback paths. Drawing the
pipeline turns the config into something stakeholders can read — and because
the diagram is interactive, the same drawing doubles as a what-if canvas
(move a stage, split a lane, wire a rollback).

## The full configuration

The CSS variables are defined in the
[event pipeline](./event-streaming.md#the-design-station-theme) recipe.

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const stageCss = (role: 'source' | 'core' | 'sink') =>
  `background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-role-${role});
   border-radius: 6px; width: 150px; box-shadow: var(--vf-demo-shadow);`;

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 60,   y: 220, inputs: 0, outputs: 1, header: 'Commit',      content: 'git push',        nodeCss: stageCss('source') },
    { id: 2, x: 300,  y: 220, inputs: 1, outputs: 2, header: 'Lint & Types', content: 'CI job',         nodeCss: stageCss('core') },
    { id: 3, x: 540,  y: 100, inputs: 1, outputs: 1, header: 'Unit Tests',  content: 'fast suite',     nodeCss: stageCss('core') },
    { id: 4, x: 540,  y: 340, inputs: 1, outputs: 1, header: 'Integration', content: 'test containers', nodeCss: stageCss('core') },
    { id: 5, x: 780,  y: 220, inputs: 2, outputs: 1, header: 'Build & Push', content: 'Docker image',   nodeCss: stageCss('core') },
    { id: 6, x: 1020, y: 220, inputs: 1, outputs: 1, header: 'Staging',     content: 'canary deploy',   nodeCss: stageCss('core') },
    { id: 7, x: 1260, y: 220, inputs: 1, outputs: 0, header: 'Production',  content: 'blue/green',      nodeCss: stageCss('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    // lint fans out into the two lanes
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 2, inputTarget: 1 },
    // the lanes converge into the build
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 2 },
    { startNodeIndex: 5, endNodeIndex: 6, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 1 },
  ],
  background: { type: 'grid' },
  nodeCss: stageCss('core'),
  headerCss:
    'background-color: transparent; color: var(--vf-demo-header-color);' +
    ' font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase;' +
    ' font-weight: 700; padding: 8px 10px 4px;',
  contentCss: 'padding: 4px 10px 12px; font-size: 13px; color: var(--vf-demo-ink);',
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

- **Parallel lanes by `y`**: the two test suites sit at `y: 100` and `y: 340`
  while the rest of the pipeline holds `y: 220` — the lane split is visible
  as geometry, not as annotation. `Lint & Types` declares `outputs: 2` and
  `Build & Push` declares `inputs: 2`, so the ports tell the fan-out/fan-in
  story (1-based targets — see [Edges](../edges.md)).
- **Role colors**: commit (source) enters blue, everything in between (core)
  carries the accent, production (sink) closes in ink. Same vocabulary as the
  [event pipeline](./event-streaming.md) recipe — the two demos share the
  design language on purpose.
- **Long line, fit on mount**: seven stages span ~1300px; the demo calls
  `chart.fitView()` after the first frame so the whole pipeline is visible,
  and the user can zoom into a lane with the wheel.

## Reuse

- **Rollback path**: draw it as an edge back from Production to Staging —
  `chart.addEdge({ source: 7, target: 6, label: 'rollback' })`. The bezier
  handles the backward curve; the label documents the contract.
- **Matrix jobs**: a fan-out with `outputs: N` is exactly a test matrix — one
  dispatcher, N workers, one collector (the pattern of the
  [batch](./batch-processing.md) recipe's reuse section).
- **Run status**: drive the drawing from your CI —
  `chart.updateNode(id, { data: { status: 'failed' } })` on failure and paint
  the node with `nodeActiveCss` or a role class in `data.status`.
- **Validate the flow**: `validateConnection` can enforce the pipeline's rules
  (e.g., production only receives edges from staging) for both user drags and
  `chart.addEdge()` — see [Interactions](../interactions.md).