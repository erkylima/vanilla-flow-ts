---
title: Edges
sidebar_position: 5
description: Connections between nodes — multiple ports, edge types, labels and user-driven creation/removal
---

# Edges

import LiveDemo from '@site/src/components/LiveDemo';

Each connection links two nodes by their positions in the `nodes` list
(starting at 1):

| Property | Type | Description |
| --- | --- | --- |
| `startNodeIndex` | `number` | index of the source node (1-based) |
| `endNodeIndex` | `number` | index of the target node (1-based) |
| `outputTarget` | `number` | which output port to use (1-based) |
| `inputTarget` | `number` | which input port to use (1-based) |
| `edgeIndex` | `string` | optional identifier (deprecated — prefer `id` in the imperative API) |
| `type` | `EdgeType` | `bezier` (default) or `smoothstep` |
| `label` | `string` | text displayed in the middle of the edge |
| `data` | `any` | optional data associated with the edge |
| `arrow` | `boolean` | `true` (default): the edge ends with an arrowhead on the target port; `false`: the edge is just the line between the ports |

Beyond the declared connections, the user can create edges by dragging from a
node's output port to another node's input port, and remove them with a double
click on the line.

In the imperative API, the same connection is declared by `source`/`target` —
see [Imperative API](./imperative-api.md).

## Multiple outputs and inputs

A node with `outputs: 2` has two output ports (first one on top); each edge
picks one with `outputTarget`. The fan-out pattern from a hub to N paths:

```ts
const config = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 2, header: 'API Gateway', content: 'AWS API Gateway' },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1, header: 'Products',    content: 'Lambda' },
    { id: 3, x: 300, y: 300, inputs: 1, outputs: 1, header: 'Cart',        content: 'Lambda' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
  ],
};
```

The full recipe is in [Micro frontends](./recipes/microfrontends.md).

## Edge types and labels

```ts
const config = {
  nodes: [/* ... */],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1,
      type: 'smoothstep', label: 'request' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
};
```

- `bezier`: smooth curve (default, React Flow style). The tangents follow the
  orientation of each port — nodes with `orientation: 'vertical'` get
  perpendicular connections, and edges converging on the same input meet
  cleanly at the port.
- `smoothstep`: staircase with rounded corners (`borderRadius` default 5) —
  the final segment always runs along the target port's axis, so the arrow
  never points the wrong way.
- `label`: an SVG `<text>` at the edge's midpoint — useful for contracts
  between stages (the [batch](./recipes/batch-processing.md) recipe).

## How edges attach to ports

The arrowhead tip lands exactly on the target port and the line stops at the
arrow's base — the geometry is computed in flow space, so it holds at every
zoom level. Multiple edges converging on the same input port meet at the same
point without crossing each other. When the target sits to the left of the
source (or above it for vertical ports), the edge draws as a loop curve so it
still enters the port from the side the port faces.

With `arrow: false` the edge is just the line between the ports — no arrowhead. The parallel pair shows both variants side by side:

<LiveDemo variant="edges" />

<p className="vf-caption">The top edge is a plain line (arrow: false); the bottom one carries the arrowhead (default).</p>

## Animated edges {#animated-data-flow}

Each edge can carry a flow animation through the `animation` option:

| Value | Look |
| --- | --- |
| `'ants'` | the line becomes a dashed stroke whose dashes march toward the arrowhead |
| `'packet'` | small dots travel the edge from source to target |

```ts
const config = {
  nodes: [/* ... */],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'packet' },
  ],
};
```

- `'ants'` is pure CSS (the dash marches) — no JS per frame.
- `'packet'` moves dots along the path geometry (`getPointAtLength`); dot color
  follows `--vf-packet`, falling back to `--vf-accent`.
- Both animations switch off under `prefers-reduced-motion: reduce`.
- The imperative API takes the same option: `addEdge({ ..., animation })`.
- The old boolean `animate` option is no longer read — use `animation`.

## User-driven creation and removal

- Create: drag from the output port (orange circle) to the input port (grey
  trapezoid). Duplicates and self-connections are rejected; the config's
  `validateConnection` applies here too.
- Auto-attach: releasing the drag near an input port (within 30px in flow
  space) connects to the nearest one — this also applies when reconnecting,
  so the pointer does not need to land exactly on the port.
- Remove: double-click on the edge line.
- Reconnect: drag an existing connection's output port to another input port
  — see [Interactions](./interactions.md).

The `connectStart`, `connect`, `connectEnd` and `reconnect` events follow the
cycle — see [Events](./events.md).