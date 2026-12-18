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

O diagrama já vem interativo: arraste os nodes, use a roda do mouse para o
zoom (ou pinça em touch), clique duplo em uma conexão para removê-la e
`Shift`+clique para selecionar em grupo.

Quer ver um diagrama completo rodando? Veja o [exemplo vivo](./exemplo-vivo.md).

## Próximos passos

- [Nodes](./nodes.md) e [Arestas](./arestas.md): todos os campos de cada item da config.
- [Interações](./interacoes.md): seleção, marquee, teclado, reconexão e resize.
- [Componentes visuais](./componentes-visuais.md): MiniMap, Controls, Panels e NodeToolbar prontos.
- [API imperativa](./api-imperativa.md): criar, mover e remover nodes/conexões por código.
- [Recipes de reúso](./recipes/microsservicos-aws.md): microsserviços AWS, pipeline batch e micro frontends — cada um com o diagrama ao vivo e a configuração completa.