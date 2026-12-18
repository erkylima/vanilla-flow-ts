# Interações e seleção

Além do arrasto de nodes e da criação de conexões, o diagrama suporta seleção e edição direta:

- **Seleção**: clique seleciona um node; `Shift`+clique adiciona ou remove da seleção; arraste sobre o fundo (marquee) seleciona tudo o que intersecta; `Ctrl/Cmd+A` seleciona tudo.
- **Teclado**: `Delete`/`Backspace` remove a seleção; `Escape` limpa.
- **Arrasto em grupo**: com vários nodes selecionados, arrastar um move todos.
- **Redimensionamento**: nodes selecionados ganham um alça no canto inferior direito.
- **Reconexão**: arraste a porta de saída de uma conexão existente para outra porta de entrada.
- **Zoom por pinça**: em dispositivos touch, afaste ou junte dois dedos para dar zoom.

## Configuração da interação

```ts
const config = {
  nodes: [/* ... */],
  edges: [],
  snapToGrid: true,              // arrasta alinhando ao grid
  snapGrid: [20, 20],            // tamanho do grid (px)
  validateConnection: (params) => {
    // retorne false para recusar a conexão
    return params.source !== params.target;
  },
};
```

Com `validateConnection`, tanto conexões criadas por arrasto quanto `chart.addEdge()` passam pela mesma validação. Para labels em arestas, use a API imperativa:

```ts
const edge = chart.addEdge({ source: 1, target: 2, label: 'pedido' });
```

A seleção e a exclusão também são programáveis: `chart.getSelection()`, `chart.selectNodes(nodes)`, `chart.selectAll()`, `chart.clearSelection()` e `chart.deleteSelection()` — ver [API imperativa](./api-imperativa.md).