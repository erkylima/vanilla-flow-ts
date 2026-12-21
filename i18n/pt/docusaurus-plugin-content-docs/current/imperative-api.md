# API imperativa

Além da config declarativa, o diagrama expõe uma API imperativa para manipulação programática:

| Método | Descrição |
| --- | --- |
| `getNodes()` / `getNode(id)` | lista ou busca um node (por id, número ou elemento) |
| `addNode()` / `addNodes()` / `updateNode()` / `deleteNode()` | CRUD de nodes |
| `getEdges()` / `getEdge(id)` / `addEdge()` / `deleteEdge()` / `deleteEdges()` | CRUD de arestas |
| `fitView()` / `fitBounds()` / `zoomTo()` / `zoomIn()` / `zoomOut()` / `setCenter()` | controle de viewport |
| `getViewport()` / `setViewport()` / `getViewportSize()` | ler e gravar translate + zoom |
| `getNodesBounds()` | bounding box de todos os nodes |
| `screenToFlowPosition()` / `flowToScreenPosition()` | conversão de coordenadas |
| `getSelection()` / `selectNodes()` / `selectAll()` / `clearSelection()` / `deleteSelection()` | seleção programática |
| `snapPosition(x, y)` | aplica o grid de snap (retorna o par alinhado) |
| `getConfig()` / `getNodeElements()` / `getEdgeElements()` | acesso à config e aos elementos DOM |

```ts
chart.addEdge({ source: 1, target: 2, type: 'smoothstep' });
chart.fitView();
chart.getViewport(); // { x, y, zoom }
chart.deleteNode(3);
```

Tipos de aresta disponíveis: `bezier` (padrão) e `smoothstep`. Passe `arrow: false` para desenhar a edge só como a linha entre os ports (sem ponta de seta) — ver [Edges](./edges.md).

## Nodes: CRUD e efeitos colaterais

```ts
// cria e devolve o NodeComponent
const node = chart.addNode({ id: 6, x: 320, y: 400, inputs: 1, outputs: 1, header: 'Worker' });

// move e/ou atualiza dados (devolve false se o id não existe)
chart.updateNode(6, { x: 360, data: { status: 'running' } });

// remove o node E todas as arestas que tocam ele
chart.deleteNode(6);
```

`addNode`/`updateNode`/`deleteNode` emitem `nodesChange`; `deleteNode` emite
também `selectionChange` (o node sai da seleção). O `id` usado em
`getNode`/`updateNode`/`deleteNode` pode ser número, string ou o próprio
elemento.

## Edges: addEdge em detalhe

```ts
const edge = chart.addEdge({
  source: 1,            // NodeComponent, id (number ou string) — resolve via getNode
  target: 4,
  sourceHandle: 0,      // porta de saída, 0-BASED (default 0)
  targetHandle: 1,      // porta de entrada, 0-BASED (default 0)
  id: 'gw-products',    // default: `${source.id}-${sh}-${target.id}-${th}`
  type: 'smoothstep',
  label: 'produtos',
  data: { retry: true },
  animation: 'ants',    // 'ants' | 'packet' — fluxo animado (ver Arestas)
  arrow: false,         // só a linha entre os ports (sem ponta de seta)
});
```

Regras verificadas no código:

- `sourceHandle >= outputs` ou `targetHandle >= inputs` do node → devolve
  `undefined` (a porta não existe).
- Auto-conexão (`source === target`) → `undefined`.
- `validateConnection` da config é consultado — retorne `false` para recusar.
- Se já existe aresta com o mesmo `id`, devolve a existente (idempotente).
- A aresta entra também na `config.edges` do diagrama, então
  `getConfig().edges` permanece consistente.

`deleteEdge(id)` devolve `true` se removeu; `deleteEdges(ids)` devolve quantas
removeu.

## Viewport e zoom

O zoom é clampado entre **0.1 e 3** em toda a API (`setViewport`, `zoomTo`,
wheel, pinça):

```ts
chart.setViewport({ zoom: 0.5 });            // grava translate + zoom parciais
chart.zoomTo(1.5, { center: { x: 400, y: 200 } }); // zoom centrado em um ponto do flow
chart.zoomIn({ factor: 1.2 });              // multiplica o zoom atual
chart.setCenter(400, 200);                  // centraliza um ponto do flow

// "ajustar à tela" de um subconjunto:
const bounds = { x: 100, y: 100, width: 600, height: 300 };
chart.fitBounds(bounds, { padding: 40, maxZoom: 1.5 });
chart.fitView();                            // bounds = todos os nodes, padding 20
```

Para salvar a posição do usuário, escute `viewportChange` e grave
`chart.getViewport()` — ver [Eventos](./events.md).

## Coordenadas

```ts
// ponto da tela (clientX/clientY) → espaço do flow
const pos = chart.screenToFlowPosition({ x: 500, y: 300 });
// inverso:
const screen = chart.flowToScreenPosition(pos);
```

Útil para posicionar overlays (tooltips, menus de contexto) sobre um node
independentemente do zoom/pan atual.

## Seleção programática

```ts
chart.selectNodes([1, 4]);        // aceita ids ou elementos; substitui a seleção
chart.selectAll();                // nodes + todas as arestas
chart.clearSelection();
chart.deleteSelection();          // remove nodes e arestas selecionados
const { nodes, edges } = chart.getSelection();
```

## Padrão de reúso: import/export de JSON

Como `addNode`/`addEdge`/`getNodes`/`getEdges` cobriram o CRUD, um
save/load próprio fica curto:

```ts
function exportChart(chart: FlowChart) {
  return {
    nodes: chart.getNodes().map((n) => ({ id: n.props.id, x: n.props.x, y: n.props.y,
      inputs: n.props.inputs, outputs: n.props.outputs, header: n.props.header,
      content: n.props.content, data: n.props.data })),
    edges: chart.getEdges().map((e) => ({ source: e.startNode.props.id,
      target: e.endNode.props.id, sourceHandle: e.outputTarget, targetHandle: e.inputTarget })),
  };
}

function importChart(chart: FlowChart, state: ReturnType<typeof exportChart>) {
  chart.clearSelection();
  chart.getNodes().forEach((n) => chart.deleteNode(n.props.id));
  chart.addNodes(state.nodes);
  state.edges.forEach((e) => chart.addEdge(e));
  chart.fitView();
}
```

O evento `nodesChange` avisa a UI a cada mudança programática — o mesmo
gancho que usam `FlowMiniMap` e `FlowPanels` (ver
[Componentes visuais](./visual-components.md)).