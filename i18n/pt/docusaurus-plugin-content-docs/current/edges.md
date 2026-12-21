# Arestas

import LiveDemo from '@site/src/components/LiveDemo';

Cada conexão liga dois nodes pelas posições na lista `nodes` (começando em 1):

| Propriedade | Tipo | Descrição |
| --- | --- | --- |
| `startNodeIndex` | `number` | índice do node de origem (1-based) |
| `endNodeIndex` | `number` | índice do node de destino (1-based) |
| `outputTarget` | `number` | qual porta de saída usar (1-based) |
| `inputTarget` | `number` | qual porta de entrada usar (1-based) |
| `edgeIndex` | `string` | identificador opcional (descontinuado — prefira o `id` na API imperativa) |
| `type` | `EdgeType` | `bezier` (padrão) ou `smoothstep` |
| `label` | `string` | texto exibido no meio da aresta |
| `data` | `any` | dados opcionais associados à aresta |
| `arrow` | `boolean` | `true` (padrão): a edge termina com uma ponta de seta no port de destino; `false`: a edge é só a linha entre os ports |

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
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
};
```

- `bezier`: curva suave (padrão, estilo React Flow). As tangentes seguem a
  orientação de cada port — nodes com `orientation: 'vertical'` conectam com
  curvas perpendiculares, e arestas que convergem no mesmo input se encontram
  limpo na porta.
- `smoothstep`: escada com cantos arredondados (`borderRadius` padrão 5) — o
  segmento final sempre corre ao longo do eixo do port de destino, então a
  seta nunca aponta para o lado errado.
- `label`: um `<text>` SVG no ponto médio da aresta — útil para contracts
  entre estágios (recipes de [batch](./recipes/batch-processing.md)).

## Como as arestas se encaixam nos ports

A ponta da seta cai exatamente sobre o port de destino e a linha termina na
base da seta — a geometria é computada em espaço de fluxo, então vale em
qualquer nível de zoom. Múltiplas arestas convergindo no mesmo port de
entrada encontram-se no mesmo ponto, sem se cruzarem. Quando o target está à
esquerda do source (ou acima, nos ports verticais), a aresta vira uma curva em
loop e ainda entra pelo lado que o port faceia.

Com `arrow: false` a aresta é só a linha entre os ports — sem ponta de seta. O par paralelo mostra as duas variantes lado a lado:

<LiveDemo variant="edges" />

<p className="vf-caption">A edge de cima é só a linha (arrow: false); a de baixo tem a ponta de seta (padrão).</p>

## Arestas animadas {#fluxo-de-dados-animado}

Cada aresta pode carregar uma animação de fluxo por meio da opção `animation`:

| Valor | Visual |
| --- | --- |
| `'ants'` | a linha vira um tracejado e os "dentes" marcham na direção da seta |
| `'packet'` | bolinhas percorrem a aresta do emissor ao receptor |

```ts
const config = {
  nodes: [/* ... */],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'packet' },
  ],
};
```

- `'ants'` é puro CSS (o tracejado marcha) — nenhum JS por frame.
- `'packet'` move as bolinhas pela geometria do path (`getPointAtLength`); a cor
  da bolinha segue `--vf-packet`, com fallback para `--vf-accent`.
- Ambas as animações desligam sob `prefers-reduced-motion: reduce`.
- A API imperativa aceita a mesma opção: `addEdge({ ..., animation })`.
- A antiga opção booleana `animate` não é mais lida — use `animation`.

## Criação e remoção pelo usuário

- Criar: arraste da porta de saída (círculo laranja) até a porta de entrada
  (trapézio cinza). Duplicatas e auto-conexões são recusadas;
  `validateConnection` da config também vale aqui.
- Auto-attach: soltar o arrasto perto de uma porta de entrada (dentro de
  30px no espaço de fluxo) conecta na mais próxima — vale também para
  reconexões, então o ponteiro não precisa cair em cima do port.
- Remover: clique duplo sobre a linha da aresta.
- Reconectar: arraste a porta de saída de uma conexão existente até outra
  porta de entrada — ver [Interações](./interactions.md).

Os eventos `connectStart`, `connect`, `connectEnd` e `reconnect` acompanham
o ciclo — ver [Eventos](./events.md).