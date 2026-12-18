# Arestas

Cada conexão liga dois nodes pelas posições na lista `nodes` (começando em 1):

| Propriedade | Tipo | Descrição |
| --- | --- | --- |
| `startNodeIndex` | `number` | índice do node de origem |
| `endNodeIndex` | `number` | índice do node de destino |
| `outputTarget` | `number` | qual porta de saída usar |
| `inputTarget` | `number` | qual porta de entrada usar |
| `edgeIndex` | `string` | identificador opcional |
| `type` | `string` | `bezier`, `straight` ou `smoothstep` |
| `data` | `any` | dados opcionais associados à aresta |

Além das conexões declaradas, o usuário pode criar arestas arrastando da porta de saída de um node até a porta de entrada de outro, e removê-las com clique duplo sobre a linha.

Na API imperativa, a mesma conexão é declarada por `source`/`target` — ver [API imperativa](./api-imperativa.md).