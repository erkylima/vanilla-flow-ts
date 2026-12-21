---
title: Nodes
sidebar_position: 4
description: Every field of a node — header, content with HTML, per-node CSS, data, icon styling and port orientation
---

# Nodes

import LiveDemo from '@site/src/components/LiveDemo';

Each item of the `nodes` list is a `NodeProps`:

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `number` | yes | unique node identifier |
| `x`, `y` | `number` | yes | position on the diagram (px, flow space) |
| `inputs` | `number` | yes | amount of input ports |
| `outputs` | `number` | yes | amount of output ports |
| `orientation` | `'horizontal'` \| `'vertical'` | no | port placement: `horizontal` (default) puts inputs on the left and outputs on the right; `vertical` puts inputs on top and outputs on the bottom |
| `header` | `string` | no | node header text |
| `content` | `string` | no | node body — **accepts HTML** |
| `width`, `height` | `number` | no | fixed dimensions in px (default: 100 wide) |
| `data` | `Record<string, any>` | no | free-form data, useful in callbacks |
| `iconCss` | `string` | no | CSS applied to the `icon` class inside the node |
| `nodeCss` | `string` | no | CSS for this node, overrides the diagram's `nodeCss` |
| `headerCss` | `string` | no | CSS of this node's header |
| `contentCss` | `string` | no | CSS of this node's body |
| `inputCss` | `string` | no | extra CSS inside the input port bar (color, size, border radius) |
| `outputCss` | `string` | no | extra CSS inside the output port circle |
| `renderPort` | `(kind, index) => string \| HTMLElement` | no | replaces how ports render — returns HTML or a ready element (icons, images) |
| `nodeHoverCss` | `string` | no | extra CSS on hover |
| `nodeActiveCss` | `string` | no | extra CSS on the active state (double click) |

Each node also exposes `getData()` and `setData()` to read and write its data
— see [Callbacks and data](./callbacks.md).

## The basics: header and content

```ts
const chart = new FlowChart({
  nodes: [
    { id: 1, x: 100, y: 160, inputs: 0, outputs: 1, header: 'API', content: 'Lambda' },
    { id: 2, x: 360, y: 160, inputs: 1, outputs: 0, header: 'DB', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
  ],
});
```

## Nodes with icons and HTML in content

`content` is injected as HTML inside the node — that's how images, icons and
free markup get in:

```ts
const nodes = [
  {
    id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
    content: `<div style="display: flex; flex-direction: column; align-items: center;">
                <img src="/img/aws-lambda-icon.png" height="50" alt="Lambda"/>
                <span>Amazon Lambda</span>
              </div>`,
  },
];
```

The component **does not render its own icon element**: `iconCss` styles
elements with the `icon` class that you put in `content` (the old demo's
default was to combine a `cssImports` with Font Awesome and
`<i class="fa fa-database icon">` in the content):

```ts
const config = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
      content: '<i class="fa fa-database icon"></i> DynamoDB' },
  ],
  edges: [],
  cssImports: ['path/to/font-awesome.css'],
};
```

## Width, height and per-node CSS

```ts
const nodes = [
  { id: 1, x: 60,  y: 120, inputs: 0, outputs: 2, header: 'Hub',    content: 'Gateway',
    width: 160, height: 70 },
  { id: 2, x: 320, y: 80,  inputs: 1, outputs: 1, header: 'Worker', content: 'Lambda',
    nodeCss: 'background-color: #eef2ff; border: 1px solid #4f46e5;' },
  { id: 3, x: 320, y: 220, inputs: 1, outputs: 1, header: 'Worker', content: 'Lambda',
    nodeCss: 'background-color: #fef2f2; border: 1px solid #dc2626;' },
];
```

The diagram's `nodeCss` applies to all; the node's overrides it. The same goes
for `headerCss` and `contentCss` (global config vs. the node's
`headerCss`/`contentCss`) and for `inputCss`/`outputCss`, which restyle the
input and output ports respectively. Extra states: `nodeHoverCss` (mouse over)
and `nodeActiveCss` (node in the active state, toggled by double click).

## Port orientation

The optional `orientation` field controls where the ports sit on the node:

- `'horizontal'` (default): inputs on the left and outputs on the right —
  stacked along the side.
- `'vertical'`: inputs on top and outputs on the bottom — side by side.

Edges follow the port orientation automatically: bezier curves connect to
vertical ports perpendicularly, and smoothstep edges finish along the port's
axis — see [Edges](./edges.md).

```ts
const config = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 1, outputs: 2, header: 'Pipeline', content: 'Step Functions' },
    { id: 2, x: 400, y: 200, inputs: 2, outputs: 1, header: 'Worker', content: 'Lambda',
      orientation: 'vertical' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 2, inputTarget: 2 },
  ],
};
```

<LiveDemo variant="deploy" />

<p className="vf-caption">A fully vertical deployment pipeline: ports sit on the top and bottom edges and the flow runs top-down.</p>

## Custom ports

`renderPort` replaces the ports' look — icons, images, any HTML:

```ts
const config = {
  cssImports: ['path/to/font-awesome.css'],
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 1, outputs: 2, header: 'Queue', content: 'SQS',
      renderPort: (kind, index) => `<i class="fa fa-${kind === 'input' ? 'sign-in' : 'sign-out'}"></i>` },
  ],
  edges: [],
};
```

The returned content becomes the port itself: it is measured to anchor edges
and stays clickable to start/end connection drags. A string becomes the
port's HTML; an `HTMLElement` is used as-is (pointer-events re-enabled). For
fine-tuning without replacing the element, use `inputCss`/`outputCss`.

<LiveDemo variant="ports" />

<p className="vf-caption">A real scenario: API Gateway emits through icon ports (renderPort), the Worker tints its default ports (inputCss/outputCss), and DynamoDB receives through a database icon; the top edge ends as a plain line with arrow: false.</p>

## Data per node

```ts
const nodes = [
  { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Auth',
    data: { auth: true, connection_interface: 'arn:aws:cognito-idp:...' } },
];

const chart = new FlowChart({ nodes, edges: [] });

chart.onNodeClick = (node) => {
  console.log(node.getData()); // { auth: true, connection_interface: '...' }
  node.setData({ auth: false });
};
```

The `data` travels to the callbacks (`onNodeClick`, `onEdgeClick`) and is the
hook to edit a node from a modal — the full pattern in
[Callbacks and data](./callbacks.md) and in the
[AWS microservices](./recipes/aws-microservices.md) recipe.

## Gotchas

- `id` is a `number` in the config, but `getNode()` also accepts a string or
  the element — the comparison is flexible.
- Ports: `inputs`/`outputs` create the ports in order; in config edges the
  targets are **1-based** (`outputTarget: 1` = first output port), in the
  imperative API they are **0-based** (`sourceHandle: 0`) — see
  [Edges](./edges.md) and [Imperative API](./imperative-api.md).
- Resizable nodes: when selected, they gain a handle at the bottom-right
  corner; the resize updates `props.width`/`props.height` and emits
  `nodeResizeEnd` — see [Interactions](./interactions.md).