# Componentes visuais

Ao redor do diagrama, a biblioteca oferece componentes prontos — todos custom elements com Shadow DOM, anexados ao `chart.wrapper` (ou criados pela config do `FlowChart`, no caso do fundo):

```ts
import {
  FlowControls, FlowMiniMap, FlowPanels, FlowNodeToolbar,
} from 'vanilla-flow';

const chart = new FlowChart({ nodes: [/* ... */], edges: [], background: 'grid' });

chart.wrapper.appendChild(new FlowControls({ orientation: 'vertical' }));
chart.wrapper.appendChild(new FlowMiniMap());
chart.wrapper.appendChild(new FlowPanels());
chart.wrapper.appendChild(new FlowNodeToolbar());
```

Todos se localizam pelo `closest('flow-chart')` e se reposicionam sozinhos
escutando os eventos do diagrama (`move`, `viewportChange`, `selectionChange`,
`nodeDrag`, `nodesChange`…). Ordens de anexo não importam; o que importa é
anexar **depois** de criar o chart.

## Background

Padrão de fundo `dots`, `lines` ou `grid`, que acompanha o pan *e o zoom* do
diagrama — o padrão escala junto com o diagrama. Declarativo pela config
`background` (aceita também as opções `color`, `size` e `thickness`):

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [],
  background: { type: 'grid', color: 'rgba(29, 37, 48, 0.2)', size: 24, thickness: 1 },
});
```

Pelo elemento, os mesmos knobs viram atributos observados (mudam em runtime):

```ts
const bg = document.createElement('flow-background');
bg.setAttribute('type', 'lines');
bg.setAttribute('size', '40');
chart.wrapper.appendChild(bg);
```

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `type` | `'dots'` | `dots`, `lines` ou `grid` (linhas fortes a cada `size × 5`) |
| `color` | `var(--vf-background-color)` | cor do padrão |
| `size` | `30` | espaçamento do padrão em px (mínimo 4) |
| `thickness` | `1` | espessura da linha/ponto em px (mínimo 1) |

**Gotcha**: sem `background` na config, o `FlowChart` renderiza um padrão de
pontos embutido no wrapper (que também escala com o zoom). Para remover todo
fundo, use `flowCss: 'background-image: none;'`.

## MiniMap

Miniatura do diagrama com o retângulo do viewport atual. Atualiza ao mover,
zoomar, arrastar ou redimensionar nodes e ao adicionar/remover nodes
programaticamente. A miniatura inclui os nodes e o viewport atual, ajustando
seus limites ao mover ou aplicar zoom. Arraste o retângulo do viewport para
mover o diagrama ou clique fora dele para centralizar nesse ponto. O movimento
é livre tanto pelo MiniMap quanto diretamente no canvas.

```ts
const minimap = new FlowMiniMap({
  width: 160,
  height: 120,
  position: 'top-left',
  nodeColor: '#101828',
  selectedColor: '#2563eb',
});
chart.wrapper.appendChild(minimap);
// ou em runtime: minimap.setAttribute('position', 'bottom-right');
```

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `width` / `height` | 200 × 150 | tamanho da miniatura |
| `position` | `'bottom-right'` | `top-left`, `top-right`, `bottom-left`, `bottom-right` (atributo observado) |
| `nodeColor` / `selectedColor` | `#1D2530` / `#E38B29` | cores dos nodes |
| `mapBackground` | `#FAFAF7` | fundo da miniatura |

## Controls

Barra de botões com zoom in, zoom out, ajustar à tela e bloquear interações
(o lock desativa pan, arrasto, zoom *e o teclado* do diagrama — o mesmo
campo público `chart.locked`, ver [Interações](./interactions.md)).

```ts
const controls = new FlowControls({
  orientation: 'vertical',
  position: 'top-right',
});
chart.wrapper.appendChild(controls);
```

Para um viewer read-only, esconda o botão (`showLock: false`) e bloqueie o
diagrama direto: `chart.locked = true`.

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `orientation` | `'horizontal'` | `'horizontal'` ou `'vertical'` |
| `showZoom` / `showFitView` / `showLock` | `true` | mostra ou esconde cada grupo de botões |
| `position` | `'bottom-left'` | posicionamento no diagrama (atributo observado) |

## Panels

Container posicionável com `slot` para conteúdo livre — legendas, filtros,
botões de exportação. O conteúdo é HTML livre no light DOM do elemento:

```ts
const panels = new FlowPanels();
panels.setAttribute('position', 'top-right');   // default: 'top-left'
panels.innerHTML = '<span>3 nodes · 2 conexões</span>';
chart.wrapper.appendChild(panels);

// reativo: atualize no evento de seleção
chart.addEventListener('selectionChange', () => {
  const { nodes } = chart.getSelection();
  panels.textContent = nodes.length ? `${nodes.length} selecionados` : 'clique duplo em um node';
});
```

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `position` | `'top-left'` | quatro cantos, com offset de 16px (atributo observado) |

## NodeToolbar

Barra flutuante que aparece ao lado do node selecionado (o último da
seleção) e se reposiciona com pan/zoom/drag. Os botões são livres — anexe
conteúdo e conecte às ações:

```ts
const toolbar = new FlowNodeToolbar({ position: 'top', offset: 12 });
toolbar.innerHTML = '<button data-action="duplicate">Duplicar</button>';
toolbar.addEventListener('click', (e) => {
  const action = (e.target as HTMLElement).closest('button')?.dataset.action;
  const selection = chart.getSelection().nodes;
  if (action === 'duplicate' && selection.length) {
    selection.forEach((node) => chart.addNode({ ...node.props, id: Date.now(), x: node.props.x + 40, y: node.props.y + 40 }));
  }
});
chart.wrapper.appendChild(toolbar);
```

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `position` | `'top'` | `top`, `bottom`, `left`, `right` (atributo observado) |
| `offset` | `12` | distância até o node em px (atributo observado) |

## Exemplo dos componentes visuais

Um diagrama rodando agora com background em grid, MiniMap, Controls, Panels
e NodeToolbar — selecione um node para ver a toolbar:

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="componentes" />

<p className="vf-caption">Background em grid, MiniMap, Controls, Panels e NodeToolbar — tudo custom elements com Shadow DOM.</p>