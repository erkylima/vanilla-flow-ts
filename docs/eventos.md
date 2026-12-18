# Eventos

O diagrama dispara `CustomEvent`s que borbulham pelo DOM — use `addEventListener` para ouvir:

```ts
chart.addEventListener('connect', (e) => console.log(e.detail));
```

## Tabela de eventos e payloads

| Evento | `detail` | Quando dispara |
| --- | --- | --- |
| `connectStart` | `{ node, handle }` | usuário começou a arrastar uma nova conexão |
| `connect` | `{ source, target, sourceHandle, targetHandle }` | conexão válida foi criada por arrasto |
| `connectEnd` | — | o arrasto de conexão terminou (válido ou não) |
| `reconnect` | `{ edge, source, target, sourceHandle, targetHandle }` | conexão existente foi reposicionada |
| `moveStart` / `move` / `moveEnd` | — | pan do diagrama (mouse ou touch) |
| `viewportChange` | — | qualquer mudança de translate/zoom (pan, wheel, pinça, API) |
| `nodeDragStart` | `{ node, shiftKey? }` | arrasto de um node começou |
| `nodeDrag` | `{ node, dx, dy }` | durante o arrasto (dx/dy desde o início) |
| `nodeDragEnd` | `{ node }` | arrasto terminou |
| `nodeResizeEnd` | `{ node }` | redimensionamento pela alça terminou |
| `nodesChange` | `{ nodes }` | nodes adicionados/removidos/movidos pela API imperativa |
| `selectionChange` | `{ nodes, edges }` | seleção mudou (clique, marquee, teclado, API) |
| `edgeSelect` | `{ edge, shiftKey }` | clique em uma aresta (antes da consolidação em `selectionChange`) |

Todos borbulham e atravessam Shadow DOM (`composed: true`), então dá para
ouvir do elemento pai:

```ts
document.addEventListener('selectionChange', (e) => {
  const { nodes, edges } = e.detail as { nodes: NodeComponent[]; edges: Edge[] };
  console.log(`${nodes.length} nodes, ${edges.length} edges selecionados`);
});
```

## Padrões de reúso

**Log/auditoria de edição** — combine os eventos de drag com o de conexão:

```ts
const audit: string[] = [];
chart.addEventListener('nodeDragEnd', (e) => audit.push(`move ${e.detail.node.props.id}`));
chart.addEventListener('connect', (e) => {
  const { source, target } = e.detail as ConnectParams;
  audit.push(`connect ${source.props.id} -> ${target.props.id}`);
});
chart.addEventListener('nodesChange', () => console.log(audit.join(' | ')));
```

**UI reativa** — painéis e toolbars usam exatamente esse padrão: o
`selectionChange` reposiciona a `FlowNodeToolbar` e atualiza o texto dos
`FlowPanels` (ver o exemplo completo em
[Componentes visuais](./componentes-visuais.md) e o código do site em
`src/components/LiveDemo.tsx`).

**Persistência** — `viewportChange` é o evento certo para salvar a posição do
diagrama do usuário (`chart.getViewport()` no handler).

O callback `onConnect` da configuração é um atalho para o evento `connect`.