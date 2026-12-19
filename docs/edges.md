---
title: Edges
sidebar_position: 5
description: Connections between nodes — multiple ports, edge types, labels and user-driven creation/removal
---

# Edges

Each connection links two nodes by their positions in the `nodes` list
(starting at 1):

| Property | Type | Description |
| --- | --- | --- |
| `startNodeIndex` | `number` | index of the source node (1-based) |
| `endNodeIndex` | `number` | index of the target node (1-based) |
| `outputTarget` | `number` | which output port to use (1-based) |
| `inputTarget` | `number` | which input port to use (1-based) |
| `edgeIndex` | `string` | optional identifier (deprecated — prefer `id` in the imperative API) |
| `type` | `EdgeType` | `bezier` (default), `straight` or `smoothstep` |
| `label` | `string` | text displayed in the middle of the edge |
| `data` | `any` | optional data associated with the edge |
| `animate` | `boolean` | animates data packets traveling along the edge |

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
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1,
      type: 'straight' },
  ],
};
```

- `bezier`: curve with horizontal tangents (default, React Flow style).
- `straight`: straight line.
- `smoothstep`: staircase with rounded corners (`borderRadius` default 5).
- `label`: an SVG `<text>` at the edge's midpoint — useful for contracts
  between stages (the [batch](./recipes/batch-processing.md) recipe).

## Animated data flow

With `animate: true`, glowing packets travel along the edge at a constant
speed — data visibly floating from the emitting node to the receiving one.
Two packets per edge in opposite phases make the flow feel continuous, and
each packet fades in at the source and fades out at the target. The color
follows the theme: `--vf-packet` if set, otherwise `--vf-accent`.

```ts
const config = {
  nodes: [/* ... */],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1,
      animate: true },
  ],
};
```

Packets follow the current edge geometry, so dragging nodes or zooming keeps
the animation attached to the line. `prefers-reduced-motion` disables them.

See the [AWS microservices](./recipes/aws-microservices.md) recipe for the
pattern in a full diagram — payloads live in each node's `data` (inherited hop
by hop), travel along the animated edges and are shown in a panel and in an
editable sidebar opened by double-click.

## User-driven creation and removal

- Create: drag from the output port (orange circle) to the input port (grey
  trapezoid). Duplicates and self-connections are rejected; the config's
  `validateConnection` applies here too.
- Remove: double-click on the edge line.
- Reconnect: drag an existing connection's output port to another input port
  — see [Interactions](./interactions.md).

The `connectStart`, `connect`, `connectEnd` and `reconnect` events follow the
cycle — see [Events](./events.md).