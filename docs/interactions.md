---
title: Interactions and selection
sidebar_position: 9
description: Selection, marquee, keyboard, group drag, resize, reconnection, pinch zoom and the lock mode
---

# Interactions and selection

Beyond dragging nodes and creating connections, the diagram supports selection
and direct editing:

- **Selection**: a single click selects a node; `Shift`+click adds or removes
  from the selection; dragging over the background (marquee) selects everything
  it intersects; a single click on empty space clears the selection;
  `Ctrl/Cmd+A` selects everything (nodes and edges).
- **Keyboard**: `Delete`/`Backspace` removes the selection; `Escape` clears.
- **Group drag**: with several nodes selected, dragging one moves them all
  (multi-drag).
- **Resize**: selected nodes gain a handle at the bottom-right corner; the
  resize respects zoom and emits `nodeResizeEnd`.
- **Reconnection**: drag an existing connection's output port to another input
  port — the same edge is repositioned and the `reconnect` event fires.
  Releasing the drag near the target snaps to the nearest port (auto-attach —
  see [Edges](./edges.md)).
- **Pinch zoom**: on touch devices, spread or pinch two fingers to zoom (it
  keeps the point under the pinch center); one finger pans.
- **Visual marquee**: the selection rectangle uses the theme accent
  (`--vf-accent`) and the `--vf-marquee-bg` background.

## Configuring the interaction

```ts
const config = {
  nodes: [/* ... */],
  edges: [],
  snapToGrid: true,              // drags align to the grid
  snapGrid: [20, 20],            // grid size (px) — default 20×20
  validateConnection: (params) => {
    // return false to reject the connection (drag AND chart.addEdge)
    // example: a hub cannot connect to itself through another port
    return params.source !== params.target;
  },
};
```

With `validateConnection`, both connections created by dragging and
`chart.addEdge()` go through the same validation.

Edge labels exist in both paths — the declarative config and the imperative
one:

```ts
// config
{ startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, label: 'request' }
// imperative
chart.addEdge({ source: 1, target: 2, label: 'request' });
```

## Blocking interaction (lock)

The public `locked` field turns off pan, drag, zoom **and the keyboard** — it
is what the `FlowControls` lock button toggles:

```ts
chart.locked = true;   // "read-only" mode
chart.locked = false;  // unlocks
```

Use it in viewer panels (read-only) and release it when entering edit mode.

## Programmatic selection

Selection and deletion are also programmatic: `chart.getSelection()`,
`chart.selectNodes(nodes)`, `chart.selectAll()`, `chart.clearSelection()` and
`chart.deleteSelection()` — see [Imperative API](./imperative-api.md). Each
change emits `selectionChange`, the event visual components use to
reposition themselves (see [Visual components](./visual-components.md)).