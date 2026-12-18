# API imperativa

Além da config declarativa, o diagrama expõe uma API imperativa para manipulação programática:

| Método | Descrição |
| --- | --- |
| `getNodes()` / `getNode(id)` | lista ou busca um node (por id, número ou elemento) |
| `addNode()` / `addNodes()` / `updateNode()` / `deleteNode()` | CRUD de nodes |
| `getEdges()` / `getEdge(id)` / `addEdge()` / `deleteEdge()` | CRUD de arestas |
| `fitView()` / `fitBounds()` / `zoomTo()` / `setCenter()` | controle de viewport |
| `getViewport()` / `setViewport()` | ler e gravar translate + zoom |
| `screenToFlowPosition()` / `flowToScreenPosition()` | conversão de coordenadas |
| `getSelection()` / `selectNodes()` / `selectAll()` / `clearSelection()` / `deleteSelection()` | seleção programática |

```ts
chart.addEdge({ source: 1, target: 2, type: 'smoothstep' });
chart.fitView();
chart.getViewport(); // { x, y, zoom }
chart.deleteNode(3);
```

Tipos de aresta disponíveis: `bezier` (padrão), `straight` e `smoothstep`.