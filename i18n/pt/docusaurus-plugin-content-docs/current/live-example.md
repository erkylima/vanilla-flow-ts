# Exemplo vivo

Um fluxo ramificado com conexões identificadas, minimapa e controles de edição:

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="tema" />

<p className="vf-caption">Selecione um node para duplicar ou remover. Arraste nodes e portas, use o zoom e navegue pelo minimapa.</p>

O mesmo diagrama aparece na página inicial. O exemplo usa as [variáveis de tema](./recipes/event-streaming.md)
do site, que você pode definir no CSS da sua aplicação.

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
  panels.textContent = count ? `${count} selecionado(s)` : 'Selecione um node para editar';
};
chart.addEventListener('selectionChange', updatePanels);
updatePanels();

const toolbar = new FlowNodeToolbar();
const duplicate = document.createElement('button');
duplicate.dataset.action = 'duplicate';
duplicate.textContent = 'Duplicar';
const remove = document.createElement('button');
remove.dataset.action = 'remove';
remove.textContent = 'Remover';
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

## Outros demos ao vivo do site

O mesmo componente `LiveDemo` deste site renderiza os outros diagramas da
documentação — cada recipe tem o seu:

- [Microsserviços AWS](./recipes/aws-microservices.md) — nodes com ícone e dados por serviço.
- [Processamento batch](./recipes/batch-processing.md) — pipeline linear de estágios.
- [Micro frontends](./recipes/microfrontends.md) — fan-out de um gateway com duas portas.
- [Pipeline de eventos em tempo real](./recipes/event-streaming.md) — fontes convergindo em um event bus.
- [Pipeline CI/CD](./recipes/cicd-pipeline.md) — lanes de teste paralelas convergindo no build.
- [Componentes visuais](./visual-components.md) — o diagrama com MiniMap, Controls, Panels e NodeToolbar.