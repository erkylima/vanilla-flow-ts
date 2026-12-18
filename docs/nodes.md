# Nodes

Cada item da lista `nodes` é um `NodeProps`:

| Propriedade | Tipo | Obrigatório | Descrição |
| --- | --- | --- | --- |
| `id` | `number` | sim | identificador único do node |
| `x`, `y` | `number` | sim | posição no diagrama |
| `inputs` | `number` | sim | quantidade de portas de entrada |
| `outputs` | `number` | sim | quantidade de portas de saída |
| `header` | `string` | não | texto do cabeçalho do node |
| `content` | `string` | não | corpo do node (aceita HTML) |
| `iconCss` | `string` | não | classe de ícone (ex.: `fa-database`) |
| `nodeCss` | `string` | não | CSS específico deste node, sobrepõe o do diagrama |
| `headerCss` | `string` | não | CSS do cabeçalho deste node |
| `contentCss` | `string` | não | CSS do corpo deste node |
| `data` | `Record` | não | dados livres, úteis em callbacks |

Cada node também expõe `getData()` e `setData()` para ler e gravar seus dados — ver [Callbacks e dados](./callbacks.md).