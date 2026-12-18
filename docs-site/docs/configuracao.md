# Configuração

Tudo que o `FlowChart` aceita está no objeto de configuração:

| Propriedade | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `nodes` | `NodeProps[]` | sim | lista de nodes do diagrama |
| `edges` | `EdgeConfig[]` | sim | conexões entre os nodes, pelos índices da lista `nodes` |
| `nodeCss` | `string` | não | CSS aplicado a todos os nodes |
| `headerCss` | `string` | não | CSS do cabeçalho de cada node |
| `contentCss` | `string` | não | CSS do corpo de cada node |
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
| `theme` | `Record<string, string>` | não | variáveis `--vf-*` aplicadas ao diagrama (ver [Temas](./temas.md)) |

Detalhes de cada grupo nas páginas a seguir: [Nodes](./nodes.md), [Arestas](./arestas.md), [Callbacks e dados](./callbacks.md), [Interações](./interacoes.md) e [Temas](./temas.md).