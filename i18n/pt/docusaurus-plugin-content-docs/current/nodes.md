# Nodes

import LiveDemo from '@site/src/components/LiveDemo';

Cada item da lista `nodes` é um `NodeProps`:

| Propriedade | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `id` | `number` | sim | identificador único do node |
| `x`, `y` | `number` | sim | posição no diagrama (px, espaço do flow) |
| `inputs` | `number` | sim | quantidade de portas de entrada |
| `outputs` | `number` | sim | quantidade de portas de saída |
| `orientation` | `'horizontal'` \| `'vertical'` | não | posicionamento dos ports: `horizontal` (padrão) coloca inputs à esquerda e outputs à direita; `vertical` coloca inputs no topo e outputs na base |
| `header` | `string` | não | texto do cabeçalho do node |
| `content` | `string` | não | corpo do node — **aceita HTML** |
| `width`, `height` | `number` | não | dimensões fixas em px (padrão: 100 de largura) |
| `data` | `Record<string, any>` | não | dados livres, úteis em callbacks |
| `iconCss` | `string` | não | CSS aplicado à classe `icon` dentro do node |
| `nodeCss` | `string` | não | CSS deste node, sobrepõe o `nodeCss` do diagrama |
| `headerCss` | `string` | não | CSS do cabeçalho deste node |
| `contentCss` | `string` | não | CSS do corpo deste node |
| `inputCss` | `string` | não | CSS extra dentro da barrinha do port de entrada (cor, tamanho, border radius) |
| `outputCss` | `string` | não | CSS extra dentro do círculo do port de saída |
| `renderPort` | `(kind, index) => string \| HTMLElement` | não | substitui o render dos ports — retorna HTML ou elemento pronto (ícones, imagens) |
| `nodeHoverCss` | `string` | não | CSS extra no estado hover |
| `nodeActiveCss` | `string` | não | CSS extra no estado ativo (clique duplo) |

Cada node também expõe `getData()` e `setData()` para ler e gravar seus dados — ver [Callbacks e dados](./callbacks.md).

## O básico: header e content

```ts
const chart = new FlowChart({
  nodes: [
    { id: 1, x: 100, y: 160, inputs: 0, outputs: 1, header: 'API', content: 'Lambda' },
    { id: 2, x: 360, y: 160, inputs: 1, outputs: 0, header: 'DB',  content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
  ],
});
```

## Nodes com ícone e HTML no content

O `content` é injetado como HTML dentro do node — é por aí que entram
imagens, ícones e markup livre:

```ts
const nodes = [
  {
    id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
    content: `<div style="display: flex; flex-direction: column; align-items: center;">
                <img src="/img/aws-lambda-icon.png" height="50" alt="Lambda"/>
                <span>Amazon Lambda</span>
              </div>`,
  },
];
```

O componente **não renderiza um elemento de ícone próprio**: o `iconCss`
estiliza elementos com a classe `icon` que você coloca no `content` (o padrão
do demo antigo era combinar uma `cssImports` com Font Awesome e
`<i class="fa fa-database icon">` no content):

```ts
const config = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
      content: '<i class="fa fa-database icon"></i> DynamoDB' },
  ],
  edges: [],
  cssImports: ['caminho/para/font-awesome.css'],
};
```

## Largura, altura e CSS por node

```ts
const nodes = [
  { id: 1, x: 60,  y: 120, inputs: 0, outputs: 2, header: 'Hub',    content: 'Gateway',
    width: 160, height: 70 },
  { id: 2, x: 320, y: 80,  inputs: 1, outputs: 1, header: 'Worker', content: 'Lambda',
    nodeCss: 'background-color: #eef2ff; border: 1px solid #4f46e5;' },
  { id: 3, x: 320, y: 220, inputs: 1, outputs: 1, header: 'Worker', content: 'Lambda',
    nodeCss: 'background-color: #fef2f2; border: 1px solid #dc2626;' },
];
```

O `nodeCss` do diagrama vale para todos; o do node sobrepõe. O mesmo vale
para `headerCss` e `contentCss` (config geral vs. `headerCss`/`contentCss`
do node) e para `inputCss`/`outputCss`, que reformulam o visual dos ports de
entrada e de saída, respectivamente. Estados extras: `nodeHoverCss` (mouse em
cima) e `nodeActiveCss` (node em estado ativo, toggle por clique duplo).

## Orientação dos ports

O campo opcional `orientation` controla onde os ports ficam no node:

- `'horizontal'` (padrão): inputs à esquerda e outputs à direita — empilhados
  ao longo do lado.
- `'vertical'`: inputs no topo e outputs na base — lado a lado.

As arestas seguem a orientação dos ports automaticamente: curvas bezier
conectam aos ports verticais perpendicularmente, e arestas smoothstep
terminam ao longo do eixo do port — ver [Arestas](./edges.md).

```ts
const config = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 1, outputs: 2, header: 'Pipeline', content: 'Step Functions' },
    { id: 2, x: 400, y: 200, inputs: 2, outputs: 1, header: 'Worker', content: 'Lambda',
      orientation: 'vertical' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 2, inputTarget: 2 },
  ],
};
```

<LiveDemo variant="deploy" />

<p className="vf-caption">Pipeline de deployment 100% vertical: os ports ficam no topo e na base e o fluxo desce de cima para baixo.</p>

## Ports customizados

O `renderPort` substitui o visual dos ports — ícones, imagens, qualquer HTML:

```ts
const config = {
  cssImports: ['caminho/para/font-awesome.css'],
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 1, outputs: 2, header: 'Fila', content: 'SQS',
      renderPort: (kind, index) => `<i class="fa fa-${kind === 'input' ? 'sign-in' : 'sign-out'}"></i>` },
  ],
  edges: [],
};
```

O conteúdo retornado vira o port em si: é medido para ancorar as edges e
continua clicável para iniciar/encerrar o arrasto de conexão. Uma string vira
o HTML do port; um `HTMLElement` é usado como está (com pointer-events
reabilitado). Para ajustes finos sem substituir o elemento, use
`inputCss`/`outputCss`.

<LiveDemo variant="ports" />

<p className="vf-caption">Um cenário real: o API Gateway emite por ports de ícone (renderPort), o Worker colore os ports padrão (inputCss/outputCss) e o DynamoDB recebe por um ícone de banco; a edge de cima termina como linha simples com arrow: false.</p>

## Dados por node

```ts
const nodes = [
  { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Auth',
    data: { auth: true, connection_interface: 'arn:aws:cognito-idp:...' } },
];

const chart = new FlowChart({ nodes, edges: [] });

chart.onNodeClick = (node) => {
  console.log(node.getData()); // { auth: true, connection_interface: '...' }
  node.setData({ auth: false });
};
```

O `data` viaja até os callbacks (`onNodeClick`, `onEdgeClick`) e é o gancho
para editar um node a partir de um modal — padrão completo em
[Callbacks e dados](./callbacks.md) e no recipe de
[Microsserviços AWS](./recipes/aws-microservices.md).

## Gotchas

- `id` é `number` na config, mas `getNode()` também aceita string ou o
  elemento — a comparação é flexível.
- Portas: `inputs`/`outputs` criam as portas na ordem; nas arestas da config
  os alvos são **1-based** (`outputTarget: 1` = primeira porta de saída), na
  API imperativa são **0-based** (`sourceHandle: 0`) — ver
  [Arestas](./edges.md) e [API imperativa](./imperative-api.md).
- Nodes redimensionáveis: quando selecionados, ganham uma alça no canto
  inferior direito; o resize atualiza `props.width`/`props.height` e emite
  `nodeResizeEnd` — ver [Interações](./interactions.md).