---
title: Events
sidebar_position: 8
description: CustomEvents that bubble through the DOM — payloads, audit logs, reactive UI and persistence
---

# Events

The diagram fires `CustomEvent`s that bubble through the DOM — use
`addEventListener` to listen:

```ts
chart.addEventListener('connect', (e) => console.log(e.detail));
```

## Events and payloads table

| Event | `detail` | When it fires |
| --- | --- | --- |
| `connectStart` | `{ node, handle }` | the user started dragging a new connection |
| `connect` | `{ source, target, sourceHandle, targetHandle }` | a valid connection was created by dragging |
| `connectEnd` | — | the connection drag ended (valid or not) |
| `reconnect` | `{ edge, source, target, sourceHandle, targetHandle }` | an existing connection was repositioned |
| `moveStart` / `move` / `moveEnd` | — | diagram pan (mouse or touch) |
| `viewportChange` | — | any translate/zoom change (pan, wheel, pinch, API) |
| `nodeDragStart` | `{ node, shiftKey? }` | a node drag started |
| `nodeDrag` | `{ node, dx, dy }` | during the drag (dx/dy since the start) |
| `nodeDragEnd` | `{ node }` | the drag ended |
| `nodeResizeEnd` | `{ node }` | resize via the handle ended |
| `nodesChange` | `{ nodes }` | nodes added/removed/moved by the imperative API |
| `selectionChange` | `{ nodes, edges }` | selection changed (click, marquee, keyboard, API) |
| `edgeSelect` | `{ edge, shiftKey }` | click on an edge (before consolidating into `selectionChange`) |

All of them bubble and cross Shadow DOM (`composed: true`), so you can listen
from the parent element:

```ts
document.addEventListener('selectionChange', (e) => {
  const { nodes, edges } = e.detail as { nodes: NodeComponent[]; edges: Edge[] };
  console.log(`${nodes.length} nodes, ${edges.length} edges selected`);
});
```

## Reuse patterns

**Edit log/audit** — combine the drag events with the connection one:

```ts
const audit: string[] = [];
chart.addEventListener('nodeDragEnd', (e) => audit.push(`move ${e.detail.node.props.id}`));
chart.addEventListener('connect', (e) => {
  const { source, target } = e.detail as ConnectParams;
  audit.push(`connect ${source.props.id} -> ${target.props.id}`);
});
chart.addEventListener('nodesChange', () => console.log(audit.join(' | ')));
```

**Reactive UI** — panels and toolbars use exactly this pattern:
`selectionChange` repositions the `FlowNodeToolbar` and updates the
`FlowPanels` text (see the full example in
[Visual components](./visual-components.md) and the site's code in
`src/components/LiveDemo.tsx`).

**Persistence** — `viewportChange` is the right event to save the user's
diagram position (`chart.getViewport()` in the handler).

The config's `onConnect` callback is a shortcut to the `connect` event.