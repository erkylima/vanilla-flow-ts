---
title: Configuration
sidebar_position: 3
description: Everything the FlowChart accepts, in the configuration object
---

# Configuration

Everything the `FlowChart` accepts lives in the configuration object:

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `nodes` | `NodeProps[]` | yes | list of diagram nodes |
| `edges` | `EdgeConfig[]` | yes | connections between nodes, by indexes of the `nodes` list |
| `nodeCss` | `string` | no | CSS applied to all nodes |
| `headerCss` | `string` | no | CSS of each node's header |
| `contentCss` | `string` | no | CSS of each node's body |
| `inputCss` | `string` | no | CSS inside all input port bars — a node's own `inputCss` takes precedence |
| `outputCss` | `string` | no | CSS inside all output ports — a node's own `outputCss` takes precedence |
| `flowCss` | `string` | no | CSS of the diagram area (background) |
| `edgeCss` | `CSSStyleSheet` | no | CSS of the edges |
| `cssImports` | `string[]` | no | external CSS imported along (icons, fonts) |
| `onNodeClick` | `(node) => void` | no | fires when clicking a node |
| `onEdgeClick` | `(edge) => void` | no | fires when clicking a connection |
| `onConnect` | `(params) => void` | no | fires when creating a new connection |
| `validateConnection` | `(params) => boolean` | no | return `false` to reject a connection |
| `snapToGrid` | `boolean` | no | aligns dragging to the grid |
| `snapGrid` | `[number, number]` | no | grid size in pixels (default 20×20) |
| `background` | `'dots' \| 'lines' \| 'grid' \| false \| options` | no | diagram background pattern (default: dots) |
| `theme` | `Record<string, string>` | no | `--vf-*` variables applied to the diagram (see [Themes](./themes.md)) |

Details of each group in the pages ahead: [Nodes](./nodes.md),
[Edges](./edges.md), [Callbacks and data](./callbacks.md),
[Interactions](./interactions.md) and [Themes](./themes.md).

## Configuration gotchas

- **`onNodeClick` is a double click**: the callback fires on the node's
  `dblclick` (the name says "click", but a single click selects). `onEdgeClick`
  fires on a single click over the edge line.
- **`cssImports` goes to `document.head`**: every URL becomes a global
  `<link>` — use it for icon/font libraries shared by all nodes. Per-node
  `cssImports` becomes an `@import` inside the node's Shadow DOM.
- **`background` off ≠ no pattern**: without the property (or with `false`),
  the wrapper renders an embedded dots pattern that scales with zoom. For a
  fully clean background, combine `background: false` with
  `flowCss: 'background-image: none;'`.
- **`theme` without prefix**: keys like `accent` become `--vf-accent`; an
  explicit `--vf-` passes through. See [Themes](./themes.md).
- **`edgeCss` is a `CSSStyleSheet`** (not a string): build it with
  `new CSSStyleSheet()` and `insertRule`, or use the edges' default colors
  via the theme.
- **Edge indexes are 1-based** (`startNodeIndex: 1` = first node of the list)
  and port targets too (`outputTarget: 1` = first port). In the imperative API
  the handles are 0-based.