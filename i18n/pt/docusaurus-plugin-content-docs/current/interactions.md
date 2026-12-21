# Interações e seleção

Além do arrasto de nodes e da criação de conexões, o diagrama suporta seleção e edição direta:

- **Seleção**: clique simples seleciona um node; `Shift`+clique adiciona ou remove da seleção; arraste sobre o fundo (marquee) seleciona tudo o que intersecta; clique simples em área vazia limpa a seleção; `Ctrl/Cmd+A` seleciona tudo (nodes e arestas).
- **Teclado**: `Delete`/`Backspace` remove a seleção; `Escape` limpa.
- **Arrasto em grupo**: com vários nodes selecionados, arrastar um move todos (multi-drag).
- **Redimensionamento**: nodes selecionados ganham uma alça no canto inferior direito; o resize respeita o zoom e emite `nodeResizeEnd`.
- **Reconexão**: arraste a porta de saída de uma conexão existente até outra porta de entrada — a mesma aresta é reposicionada e o evento `reconnect` dispara. Soltar o arrasto perto do alvo encaixa na porta mais próxima (auto-attach — ver [Arestas](./edges.md)).
- **Zoom por pinça**: em dispositivos touch, afaste ou junte dois dedos para dar zoom (mantém o ponto sob o centro da pinça); um dedo faz pan.
- **Marquee visual**: o retângulo de seleção usa o acento do tema (`--vf-accent`) e o fundo `--vf-marquee-bg`.

## Configuração da interação

```ts
const config = {
  nodes: [/* ... */],
  edges: [],
  snapToGrid: true,              // arrasta alinhando ao grid
  snapGrid: [20, 20],            // tamanho do grid (px) — default 20×20
  validateConnection: (params) => {
    // retorne false para recusar a conexão (arrasto E chart.addEdge)
    // exemplo: um hub não pode se conectar a si mesmo por outra porta
    return params.source !== params.target;
  },
};
```

Com `validateConnection`, tanto conexões criadas por arrasto quanto
`chart.addEdge()` passam pela mesma validação.

Labels em arestas existem nos dois caminhos — na config declarativa e na
imperativa:

```ts
// config
{ startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, label: 'pedido' }
// imperativo
chart.addEdge({ source: 1, target: 2, label: 'pedido' });
```

## Bloquear a interação (lock)

O campo público `locked` desliga pan, arrasto, zoom **e o teclado** — é o que
o botão de lock da `FlowControls` alterna:

```ts
chart.locked = true;   // modo "somente leitura"
chart.locked = false;  // reabre
```

Use em painéis de visualização (read-only) e libere ao entrar em modo de
edição.

## Seleção programática

A seleção e a exclusão também são programáveis: `chart.getSelection()`,
`chart.selectNodes(nodes)`, `chart.selectAll()`, `chart.clearSelection()` e
`chart.deleteSelection()` — ver [API imperativa](./imperative-api.md). Cada
mudança emite `selectionChange`, o evento que os componentes visuais usam
para se reposicionar (ver [Componentes visuais](./visual-components.md)).