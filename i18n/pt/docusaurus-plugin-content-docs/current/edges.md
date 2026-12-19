# Arestas

Cada conexão liga dois nodes pelas posições na lista `nodes` (começando em 1):

| Propriedade | Tipo | Descrição |
| --- | --- | --- |
| `startNodeIndex` | `number` | índice do node de origem (1-based) |
| `endNodeIndex` | `number` | índice do node de destino (1-based) |
| `outputTarget` | `number` | qual porta de saída usar (1-based) |
| `inputTarget` | `number` | qual porta de entrada usar (1-based) |
| `edgeIndex` | `string` | identificador opcional (descontinuado — prefira o `id` na API imperativa) |
| `type` | `EdgeType` | `bezier` (padrão), `straight` ou `smoothstep` |
| `label` | `string` | texto exibido no meio da aresta |
| `data` | `any` | dados opcionais associados à aresta |
| `animate` | `boolean` | anima pacotes de dados percorrendo a aresta |

Além das conexões declaradas, o usuário pode criar arestas arrastando da porta de saída de um node até a porta de entrada de outro, e removê-las com clique duplo sobre a linha.

Na API imperativa, a mesma conexão é declarada por `source`/`target` — ver [API imperativa](./imperative-api.md).

## Múltiplas saídas e entradas

Um node com `outputs: 2` tem duas portas de saída (primeira em cima); cada
aresta escolhe uma com `outputTarget`. O padrão de fan-out de um hub para
N caminhos:

```ts
const config = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 2, header: 'API Gateway', content: 'AWS API Gateway' },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1, header: 'Products',    content: 'Lambda' },
    { id: 3, x: 300, y: 300, inputs: 1, outputs: 1, header: 'Cart',        content: 'Lambda' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
  ],
};
```

O recipe completo está em [Micro frontends](./recipes/microfrontends.md).

## Tipos de aresta e labels

```ts
const config = {
  nodes: [/* ... */],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1,
      type: 'smoothstep', label: 'pedido' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1,
      type: 'straight' },
  ],
};
```

- `bezier`: curva com tangentes horizontais (padrão, estilo React Flow).
- `straight`: linha reta.
- `smoothstep`: escada com cantos arredondados (`borderRadius` padrão 5).
- `label`: um `<text>` SVG no ponto médio da aresta — útil para contracts
  entre estágios (recipes de [batch](./recipes/batch-processing.md)).

## Fluxo de dados animado

Com `animate: true`, pacotes brilhantes percorrem a aresta em velocidade
constante — o dado flutando visivelmente do node emissor ao receptor. Dois
pacotes por aresta em fases opostas dão a sensação de fluxo contínuo, e cada
pacote nasce com fade no emissor e morre com fade no receptor. A cor segue o
tema: `--vf-packet` se definido, senão `--vf-accent`.

```ts
const config = {
  nodes: [/* ... */],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1,
      animate: true },
  ],
};
```

Os pacotes seguem a geometria atual da aresta — arrastar nodes ou dar zoom
mantém a animação grudada na linha. `prefers-reduced-motion` desativa.
O padrão completo está no recipe de
[Microsserviços AWS](./recipes/aws-microservices.md) — payloads vivem no
`data` de cada node (herdado a cada hop), trafegam pelas arestas animadas e
aparecem em um painel e em uma sidebar editável aberta no clique duplo.

## Criação e remoção pelo usuário

- Criar: arraste da porta de saída (círculo laranja) até a porta de entrada
  (trapézio cinza). Duplicatas e auto-conexões são recusadas;
  `validateConnection` da config também vale aqui.
- Remover: clique duplo sobre a linha da aresta.
- Reconectar: arraste a porta de saída de uma conexão existente até outra
  porta de entrada — ver [Interações](./interactions.md).

Os eventos `connectStart`, `connect`, `connectEnd` e `reconnect` acompanham
o ciclo — ver [Eventos](./events.md).