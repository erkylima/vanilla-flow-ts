---
title: Imperative API
sidebar_position: 7
description: Programmatic manipulation — CRUD of nodes/edges, viewport control, selection and JSON import/export
---

# Imperative API

Beyond the declarative config, the diagram exposes an imperative API for
programmatic manipulation:

| Method | Description |
| --- | --- |
| `getNodes()` / `getNode(id)` | list or look up a node (by id, number or element) |
| `addNode()` / `addNodes()` / `updateNode()` / `deleteNode()` | node CRUD |
| `getEdges()` / `getEdge(id)` / `addEdge()` / `deleteEdge()` / `deleteEdges()` | edge CRUD |
| `fitView()` / `fitBounds()` / `zoomTo()` / `zoomIn()` / `zoomOut()` / `setCenter()` | viewport control |
| `getViewport()` / `setViewport()` / `getViewportSize()` | read and write translate + zoom |
| `getNodesBounds()` | bounding box of all nodes |
| `screenToFlowPosition()` / `flowToScreenPosition()` | coordinate conversion |
| `getSelection()` / `selectNodes()` / `selectAll()` / `clearSelection()` / `deleteSelection()` | programmatic selection |
| `snapPosition(x, y)` | applies the snap grid (returns the aligned pair) |
| `getConfig()` / `getNodeElements()` / `getEdgeElements()` | access to config and DOM elements |

```ts
chart.addEdge({ source: 1, target: 2, type: 'smoothstep' });
chart.fitView();
chart.getViewport(); // { x, y, zoom }
chart.deleteNode(3);
```

Available edge types: `bezier` (default) and `smoothstep`. Pass `arrow: false`
to draw the edge as a plain line between the ports (no arrowhead) — see
[Edges](./edges.md).

## Nodes: CRUD and side effects

```ts
// creates and returns the NodeComponent
const node = chart.addNode({ id: 6, x: 320, y: 400, inputs: 1, outputs: 1, header: 'Worker' });

// moves and/or updates data (returns false if the id doesn't exist)
chart.updateNode(6, { x: 360, data: { status: 'running' } });

// removes the node AND every edge touching it
chart.deleteNode(6);
```

`addNode`/`updateNode`/`deleteNode` emit `nodesChange`; `deleteNode` also
emits `selectionChange` (the node leaves the selection). The `id` used in
`getNode`/`updateNode`/`deleteNode` can be a number, a string or the element
itself.

## Edges: addEdge in detail

```ts
const edge = chart.addEdge({
  source: 1,            // NodeComponent, id (number or string) — resolves via getNode
  target: 4,
  sourceHandle: 0,      // output port, 0-BASED (default 0)
  targetHandle: 1,      // input port, 0-BASED (default 0)
  id: 'gw-products',    // default: `${source.id}-${sh}-${target.id}-${th}`
  type: 'smoothstep',
  label: 'products',
  data: { retry: true },
  animation: 'ants',    // 'ants' | 'packet' — animated flow (see Edges)
  arrow: false,         // plain line between the ports (no arrowhead)
});
```

Rules checked in the code:

- `sourceHandle >= outputs` or `targetHandle >= inputs` of the node → returns
  `undefined` (the port doesn't exist).
- Self-connection (`source === target`) → `undefined`.
- The config's `validateConnection` is consulted — return `false` to reject.
- If an edge with the same `id` already exists, it returns the existing one
  (idempotent).
- The edge also enters the diagram's `config.edges`, so
  `getConfig().edges` stays consistent.

`deleteEdge(id)` returns `true` if it removed one; `deleteEdges(ids)` returns
how many it removed.

## Viewport and zoom

Zoom is clamped between **0.1 and 3** across the whole API (`setViewport`,
`zoomTo`, wheel, pinch):

```ts
chart.setViewport({ zoom: 0.5 });            // writes partial translate + zoom
chart.zoomTo(1.5, { center: { x: 400, y: 200 } }); // zoom centered at a flow point
chart.zoomIn({ factor: 1.2 });              // multiplies the current zoom
chart.setCenter(400, 200);                  // centers a flow point

// "fit to screen" of a subset:
const bounds = { x: 100, y: 100, width: 600, height: 300 };
chart.fitBounds(bounds, { padding: 40, maxZoom: 1.5 });
chart.fitView();                            // bounds = all nodes, padding 20
```

To save the user's position, listen to `viewportChange` and store
`chart.getViewport()` — see [Events](./events.md).

## Coordinates

```ts
// screen point (clientX/clientY) → flow space
const pos = chart.screenToFlowPosition({ x: 500, y: 300 });
// inverse:
const screen = chart.flowToScreenPosition(pos);
```

Useful for positioning overlays (tooltips, context menus) over a node
regardless of the current zoom/pan.

## Programmatic selection

```ts
chart.selectNodes([1, 4]);        // accepts ids or elements; replaces the selection
chart.selectAll();                // nodes + all edges
chart.clearSelection();
chart.deleteSelection();          // removes selected nodes and edges
const { nodes, edges } = chart.getSelection();
```

## Reuse pattern: JSON import/export

Since `addNode`/`addEdge`/`getNodes`/`getEdges` cover the CRUD, a custom
save/load stays short:

```ts
function exportChart(chart: FlowChart) {
  return {
    nodes: chart.getNodes().map((n) => ({ id: n.props.id, x: n.props.x, y: n.props.y,
      inputs: n.props.inputs, outputs: n.props.outputs, header: n.props.header,
      content: n.props.content, data: n.props.data })),
    edges: chart.getEdges().map((e) => ({ source: e.startNode.props.id,
      target: e.endNode.props.id, sourceHandle: e.outputTarget, targetHandle: e.inputTarget })),
  };
}

function importChart(chart: FlowChart, state: ReturnType<typeof exportChart>) {
  chart.clearSelection();
  chart.getNodes().forEach((n) => chart.deleteNode(n.props.id));
  chart.addNodes(state.nodes);
  state.edges.forEach((e) => chart.addEdge(e));
  chart.fitView();
}
```

The `nodesChange` event notifies the UI on every programmatic change — the
same hook `FlowMiniMap` and `FlowPanels` use (see
[Visual components](./visual-components.md)).