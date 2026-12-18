# Callbacks e dados

`onNodeClick` e `onEdgeClick` recebem o elemento tocado e o que você anexou em `data`:

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [/* ... */],
  onNodeClick: (node) => {
    console.log('node clicado:', node.props.header);
    console.log('dados:', node.props.data);
  },
  onEdgeClick: (edge) => {
    console.log('aresta:', edge.startNodeIndex, edge.endNodeIndex);
  },
});
```

Cada node expõe `getData()` e `setData()`, então um modal de edição pode ler e gravar os dados direto no diagrama.

Para criar conexões programaticamente, ouça o evento [`connect`](./eventos.md) ou use o callback `onConnect` da configuração.