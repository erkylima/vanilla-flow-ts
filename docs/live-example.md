---
title: Live example
sidebar_position: 12
description: A diagram running right now, exactly with the values of the Themes section
---

# Live example

A diagram running right now, exactly with the values of the
[Themes](./themes.md) section:

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="tema" />

<p className="vf-caption">The same diagram as the homepage — drag, zoom and remove connections freely.</p>

Full configuration:

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const exampleConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 1, header: 'Evento', content: 'SQS' },
    { id: 2, x: 260, y: 160, inputs: 1, outputs: 1, header: 'Consumer', content: 'Lambda' },
    { id: 3, x: 480, y: 160, inputs: 1, outputs: 0, header: 'Reserva', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 120px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
};

const chart = new FlowChart(exampleConfig);
document.body.appendChild(chart);
```

## Other live demos on the site

The same `LiveDemo` component of this site renders the other diagrams of the
documentation — each recipe has its own:

- [AWS microservices](./recipes/aws-microservices.md) — nodes with icons and per-service data.
- [Batch processing](./recipes/batch-processing.md) — linear pipeline of stages.
- [Micro frontends](./recipes/microfrontends.md) — fan-out from a gateway with two ports.
- [Real-time event pipeline](./recipes/event-streaming.md) — sources converging into an event bus.
- [CI/CD pipeline](./recipes/cicd-pipeline.md) — parallel test lanes converging into the build.
- [Visual components](./visual-components.md) — the diagram with MiniMap, Controls, Panels and NodeToolbar.