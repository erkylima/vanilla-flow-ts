# Eventos

O diagrama dispara `CustomEvent`s que borbulham pelo DOM — use `addEventListener` para ouvir:

```ts
chart.addEventListener('connect', (e) => console.log(e.detail));
```

Eventos disponíveis:

- `connect`, `connectStart`, `connectEnd`, `reconnect` — criação e reconexão de conexões
- `moveStart`, `move`, `moveEnd` — pan do diagrama
- `viewportChange` — translate + zoom (fase 4)
- `nodeDragStart`, `nodeDrag`, `nodeDragEnd`, `nodeResizeEnd` — arrasto e redimensionamento de nodes
- `nodesChange` — nodes adicionados/removidos programaticamente (fase 4)
- `edgeSelect`, `selectionChange` — seleção

O callback `onConnect` da configuração é um atalho para o evento `connect`.