# Exemplo vivo

Um diagrama rodando agora, exatamente com os valores da seção [Temas](./themes.md):

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="tema" />

<p className="vf-caption">O mesmo diagrama da página inicial — arraste, zome e remova conexões à vontade.</p>

Configuração completa:

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const exampleConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 1, header: 'Evento', content: 'SQS' },
    { id: 2, x: 260, y: 160, inputs: 1, outputs: 1, header: 'Consumer', content: 'Lambda' },
    { id: 3, x: 480, y: 160, inputs: 1, outputs: 0, header: 'Reserva', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 120px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
};

const chart = new FlowChart(exampleConfig);
document.body.appendChild(chart);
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