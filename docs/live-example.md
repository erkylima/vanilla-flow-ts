---
title: Live example
sidebar_position: 12
description: An interactive workflow showcasing vanilla-flow
---

# Live example

A branching workflow with labeled connections, a minimap and editing controls:

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="tema" />

<p className="vf-caption">Select a node to duplicate or remove it. Drag nodes and ports, zoom, and use the minimap to navigate.</p>

The same diagram appears on the homepage. The following example uses the site's
[theme variables](./recipes/event-streaming.md), which you can define in your own CSS.

```ts
import { FlowChart, FlowControls, FlowMiniMap, FlowPanels, FlowNodeToolbar } from 'vanilla-flow';
import type { FlowChartConfig } from 'vanilla-flow';

const stageNodeCss = (role: 'source' | 'core' | 'sink') =>
  `background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-role-${role}); border-radius: 6px; width: 150px; box-shadow: var(--vf-demo-shadow);`;

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 1, header: 'Webhook', content: 'Incoming events', nodeCss: stageNodeCss('source') },
    { id: 2, x: 260, y: 160, inputs: 1, outputs: 2, header: 'Router', content: 'Split the workflow', nodeCss: stageNodeCss('core') },
    { id: 3, x: 480, y: 60, inputs: 1, outputs: 1, header: 'Validate', content: 'Check the payload', nodeCss: stageNodeCss('core') },
    { id: 4, x: 480, y: 260, inputs: 1, outputs: 1, header: 'Enrich', content: 'Add context', nodeCss: stageNodeCss('core') },
    { id: 5, x: 700, y: 160, inputs: 2, outputs: 0, header: 'Store', content: 'Save the result', nodeCss: stageNodeCss('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, label: 'event' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, label: 'validate' },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 2, inputTarget: 1, label: 'enrich' },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, label: 'verified' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 2, label: 'context' },
  ],
  background: 'grid',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
  contentCss: 'padding: 4px 10px 12px; font-size: 13px; color: var(--vf-demo-ink);',
  theme: {
    ink: 'var(--vf-demo-ink)',
    surface: 'var(--vf-demo-panel-bg)',
    accent: 'var(--vf-demo-accent)',
    'hover-bg': 'var(--vf-demo-hover-bg)',
    shadow: 'var(--vf-demo-shadow)',
    'shadow-strong': 'var(--vf-demo-shadow-strong)',
    'map-background': 'var(--vf-demo-panel-bg)',
    'node-color': 'var(--vf-demo-ink)',
    'selected-color': 'var(--vf-demo-accent)',
    'selected-bg': 'var(--vf-demo-selected-bg)',
    'background-color': 'var(--vf-demo-grid)',
  },
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
chart.wrapper.appendChild(new FlowControls({ orientation: 'vertical' }));
chart.wrapper.appendChild(new FlowMiniMap({ width: 150, height: 100 }));

const panels = new FlowPanels();
panels.setAttribute('position', 'top-right');
chart.wrapper.appendChild(panels);
const updatePanels = () => {
  const count = chart.getSelection().nodes.length;
  panels.textContent = count ? `${count} selected` : 'Select a node to edit';
};
chart.addEventListener('selectionChange', updatePanels);
updatePanels();

const toolbar = new FlowNodeToolbar();
const duplicate = document.createElement('button');
duplicate.dataset.action = 'duplicate';
duplicate.textContent = 'Duplicate';
const remove = document.createElement('button');
remove.dataset.action = 'remove';
remove.textContent = 'Remove';
toolbar.append(duplicate, remove);
toolbar.addEventListener('mousedown', (event) => event.stopPropagation());
toolbar.addEventListener('touchstart', (event) => event.stopPropagation());
toolbar.addEventListener('click', (event) => {
  const action = (event.target as HTMLElement).closest('button')?.dataset.action;
  const selection = chart.getSelection().nodes;
  if (!action || selection.length === 0) return;
  if (action === 'remove') {
    chart.deleteSelection();
    return;
  }
  selection.forEach((node) => chart.addNode({
    ...node.props,
    id: Date.now() + Math.floor(Math.random() * 1e6),
    x: node.props.x + 40,
    y: node.props.y + 40,
  }));
});
chart.wrapper.appendChild(toolbar);
requestAnimationFrame(() => chart.fitView({ padding: 48, maxZoom: 1 }));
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