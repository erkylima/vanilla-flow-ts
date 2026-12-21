---
title: Visual components
sidebar_position: 10
description: Ready-made custom elements around the diagram — Background, MiniMap, Controls, Panels and NodeToolbar
---

# Visual components

Around the diagram, the library offers ready-made components — all custom
elements with Shadow DOM, appended to the `chart.wrapper` (or created by the
`FlowChart` config, in the case of the background):

```ts
import {
  FlowControls, FlowMiniMap, FlowPanels, FlowNodeToolbar,
} from 'vanilla-flow';

const chart = new FlowChart({ nodes: [/* ... */], edges: [], background: 'grid' });

chart.wrapper.appendChild(new FlowControls({ orientation: 'vertical' }));
chart.wrapper.appendChild(new FlowMiniMap());
chart.wrapper.appendChild(new FlowPanels());
chart.wrapper.appendChild(new FlowNodeToolbar());
```

All of them locate themselves via `closest('flow-chart')` and reposition
themselves by listening to the diagram's events (`move`, `viewportChange`,
`selectionChange`, `nodeDrag`, `nodesChange`…). Attachment order doesn't
matter; what matters is attaching **after** creating the chart.

They are themed through the `--vf-*` CSS variables (see [Themes](./themes.md))
— pointing them at your site's variables makes them follow light/dark
automatically, exactly like this site's live demos.

## Background

`dots`, `lines` or `grid` background pattern, following the diagram's pan
*and zoom* — the pattern scales together with the diagram. Declarative via the
config's `background` (also accepts the `color`, `size` and `thickness`
options):

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [],
  background: { type: 'grid', color: 'rgba(29, 37, 48, 0.2)', size: 24, thickness: 1 },
});
```

Through the element, the same knobs become observed attributes (they change at
runtime):

```ts
const bg = document.createElement('flow-background');
bg.setAttribute('type', 'lines');
bg.setAttribute('size', '40');
chart.wrapper.appendChild(bg);
```

| Option | Default | Description |
| --- | --- | --- |
| `type` | `'dots'` | `dots`, `lines` or `grid` (strong lines every `size × 5`) |
| `color` | `var(--vf-background-color)` | pattern color |
| `size` | `30` | pattern spacing in px (minimum 4) |
| `thickness` | `1` | line/dot thickness in px (minimum 1) |

**Gotcha**: without `background` in the config, the `FlowChart` renders an
embedded dots pattern in the wrapper (which also scales with zoom). To remove
all background, use `flowCss: 'background-image: none;'`.

## MiniMap

Diagram thumbnail with the current viewport rectangle. Updates on move, zoom,
node drag or resize, and on programmatic node add/remove. The thumbnail fits
both the nodes and the current viewport, so its bounds adjust as you pan and
zoom. Drag the viewport rectangle to move the diagram, or click outside it
to center the diagram on that point. Panning is unrestricted both on the
MiniMap and directly on the canvas.

```ts
const minimap = new FlowMiniMap({
  width: 160,
  height: 120,
  position: 'top-left',
  nodeColor: '#101828',
  selectedColor: '#2563eb',
});
chart.wrapper.appendChild(minimap);
// or at runtime: minimap.setAttribute('position', 'bottom-right');
```

| Option | Default | Description |
| --- | --- | --- |
| `width` / `height` | 200 × 150 | thumbnail size |
| `position` | `'bottom-right'` | `top-left`, `top-right`, `bottom-left`, `bottom-right` (observed attribute) |
| `nodeColor` / `selectedColor` | `#1D2530` / `#E38B29` | node colors |
| `mapBackground` | `#FAFAF7` | thumbnail background |

## Controls

Button bar with zoom in, zoom out, fit to screen and block interactions (the
lock disables pan, drag, zoom *and the keyboard* of the diagram — the same
public `chart.locked` field, see [Interactions](./interactions.md)).

```ts
const controls = new FlowControls({
  orientation: 'vertical',
  position: 'top-right',
});
chart.wrapper.appendChild(controls);
```

For a read-only viewer, hide the button (`showLock: false`) and lock the
diagram directly: `chart.locked = true`.

| Option | Default | Description |
| --- | --- | --- |
| `orientation` | `'horizontal'` | `'horizontal'` or `'vertical'` |
| `showZoom` / `showFitView` / `showLock` | `true` | show or hide each button group |
| `position` | `'bottom-left'` | positioning on the diagram (observed attribute) |

## Panels

Positionable container with `slot` for free content — captions, filters,
export buttons. The content is free HTML in the element's light DOM:

```ts
const panels = new FlowPanels();
panels.setAttribute('position', 'top-right');   // default: 'top-left'
panels.innerHTML = '<span>3 nodes · 2 connections</span>';
chart.wrapper.appendChild(panels);

// reactive: update on the selection event
chart.addEventListener('selectionChange', () => {
  const { nodes } = chart.getSelection();
  panels.textContent = nodes.length ? `${nodes.length} selected` : 'double-click a node';
});
```

| Option | Default | Description |
| --- | --- | --- |
| `position` | `'top-left'` | four corners, with a 16px offset (observed attribute) |

## NodeToolbar

Floating bar that appears next to the selected node (the last one in the
selection) and repositions with pan/zoom/drag. The buttons are free — attach
content and wire it to actions:

```ts
const toolbar = new FlowNodeToolbar({ position: 'top', offset: 12 });
toolbar.innerHTML = '<button data-action="duplicate">Duplicate</button>';
toolbar.addEventListener('click', (e) => {
  const action = (e.target as HTMLElement).closest('button')?.dataset.action;
  const selection = chart.getSelection().nodes;
  if (action === 'duplicate' && selection.length) {
    selection.forEach((node) => chart.addNode({ ...node.props, id: Date.now(), x: node.props.x + 40, y: node.props.y + 40 }));
  }
});
chart.wrapper.appendChild(toolbar);
```

| Option | Default | Description |
| --- | --- | --- |
| `position` | `'top'` | `top`, `bottom`, `left`, `right` (observed attribute) |
| `offset` | `12` | distance to the node in px (observed attribute) |

## Visual components example

A diagram running right now with a grid background, MiniMap, Controls, Panels
and NodeToolbar — select a node to see the toolbar:

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="componentes" />

<p className="vf-caption">Grid background, MiniMap, Controls, Panels and NodeToolbar — all Shadow DOM custom elements.</p>