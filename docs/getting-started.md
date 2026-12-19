---
title: Quick start
sidebar_position: 2
description: Describe nodes with positions and ports, list the connections and append the diagram to the DOM
---

# Quick start

Describe the nodes with positions and ports, list the connections and append
the diagram to the DOM:

```ts
import { FlowChart } from 'vanilla-flow';

const chart = new FlowChart({
  nodes: [
    { id: 1, x: 100, y: 160, inputs: 0, outputs: 1, header: 'API', content: 'Lambda' },
    { id: 2, x: 360, y: 160, inputs: 1, outputs: 0, header: 'DB', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
  ],
});

document.body.appendChild(chart);
```

The diagram is already interactive: drag the nodes, use the mouse wheel to
zoom (or pinch on touch), double-click a connection to remove it and
`Shift`+click to select in group.

Want to see a full diagram running? Check the [live example](./live-example.md).

## Next steps

- [Nodes](./nodes.md) and [Edges](./edges.md): every field of each config item.
- [Interactions](./interactions.md): selection, marquee, keyboard, reconnection and resize.
- [Visual components](./visual-components.md): ready-made MiniMap, Controls, Panels and NodeToolbar.
- [Imperative API](./imperative-api.md): create, move and remove nodes/connections by code.
- [Recipes](./recipes/aws-microservices.md): AWS microservices, batch pipeline, micro frontends, event streaming and CI/CD — each one with the live diagram and the full configuration.