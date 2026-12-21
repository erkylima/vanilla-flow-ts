# Configuração

Tudo que o `FlowChart` aceita está no objeto de configuração:

| Propriedade | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `nodes` | `NodeProps[]` | sim | lista de nodes do diagrama |
| `edges` | `EdgeConfig[]` | sim | conexões entre os nodes, pelos índices da lista `nodes` |
| `nodeCss` | `string` | não | CSS aplicado a todos os nodes |
| `headerCss` | `string` | não | CSS do cabeçalho de cada node |
| `contentCss` | `string` | não | CSS do corpo de cada node |
| `inputCss` | `string` | não | CSS dentro de todas as barras de port de entrada — o `inputCss` do node tem precedência |
| `outputCss` | `string` | não | CSS dentro de todos os ports de saída — o `outputCss` do node tem precedência |
| `flowCss` | `string` | não | CSS da área do diagrama (fundo) |
| `edgeCss` | `CSSStyleSheet` | não | CSS das arestas |
| `cssImports` | `string[]` | não | CSS externas importadas junto (ícones, fontes) |
| `onNodeClick` | `(node) => void` | não | dispara ao clicar em um node |
| `onEdgeClick` | `(edge) => void` | não | dispara ao clicar em uma conexão |
| `onConnect` | `(params) => void` | não | dispara ao criar uma nova conexão |
| `validateConnection` | `(params) => boolean` | não | retorne `false` para recusar uma conexão |
| `snapToGrid` | `boolean` | não | alinha o arrasto ao grid |
| `snapGrid` | `[number, number]` | não | tamanho do grid em pixels (padrão 20×20) |
| `background` | `'dots' \| 'lines' \| 'grid' \| false \| options` | não | padrão de fundo do diagrama (padrão: pontos) |
| `theme` | `Record<string, string>` | não | variáveis `--vf-*` aplicadas ao diagrama (ver [Temas](./themes.md)) |

Detalhes de cada grupo nas páginas a seguir: [Nodes](./nodes.md), [Arestas](./edges.md), [Callbacks e dados](./callbacks.md), [Interações](./interactions.md) e [Temas](./themes.md).

## Gotchas da configuração

- **`onNodeClick` é clique duplo**: o callback dispara no `dblclick` do node
  (o clique simples seleciona). O `onEdgeClick` dispara no clique simples.
- **`cssImports` vai para o `document.head`**: cada URL vira um `<link>`
  global — use para bibliotecas de ícone/fontes compartilhadas por todos os
  nodes. O `cssImports` por node vira `@import` dentro do Shadow DOM do node.
- **`background` desligado ≠ sem padrão**: sem a propriedade (ou com
  `false`), o wrapper renderiza um padrão de pontos embutido que escala com
  o zoom. Para um fundo totalmente limpo, combine
  `background: false` com `flowCss: 'background-image: none;'`.
- **`theme` sem prefixo**: chaves como `accent` viram `--vf-accent`; já o
  `--vf-` explícito passa direto. Ver [Temas](./themes.md).
- **`edgeCss` é um `CSSStyleSheet`** (não string): construa com
  `new CSSStyleSheet()` e `insertRule`, ou use o padrão de cores das arestas
  via tema.
- **Índices de edges são 1-based** (`startNodeIndex: 1` = primeiro node da
  lista) e os alvos de porta também (`outputTarget: 1` = primeira porta). Na
  API imperativa as handles são 0-based.