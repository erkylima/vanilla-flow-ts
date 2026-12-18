# Começo rápido

Descreva os nodes com posição e portas, liste as conexões e anexe o diagrama ao DOM:

```ts
import { FlowChart } from 'vanilla-flow';

const chart = new FlowChart({
  nodes: [
    { id: 1, x: 100, y: 160, inputs: 0, outputs: 1, header: 'API', content: 'Lambda' },
    { id: 2, x: 360, y: 160, inputs: 1, outputs: 0, header: 'DB', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
  ],
});

document.body.appendChild(chart);
```

O diagrama já vem interativo: arraste os nodes, use a roda do mouse para o zoom e dê clique duplo em uma conexão para removê-la.

Quer ver um diagrama completo rodando? Veja o [exemplo vivo](./exemplo-vivo.md).