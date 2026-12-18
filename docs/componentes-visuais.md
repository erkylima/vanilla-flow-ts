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

## Background

Padrão de fundo `dots`, `lines` ou `grid`, que acompanha o pan *e o zoom* do diagrama — o padrão escala junto com o diagrama. Declarativo pela config `background` (aceita também as opções `color`, `size` e `thickness`) ou pelo elemento `FlowBackground` com atributos `type`, `color`, `size` e `thickness`.

## MiniMap

Miniatura do diagrama com o retângulo do viewport atual. Atualiza ao mover, zoomar, arrastar ou redimensionar nodes e ao adicionar/remover nodes programaticamente; clicar (ou arrastar) na miniatura reposiciona o diagrama.

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `width` / `height` | 200 × 150 | tamanho da miniatura |
| `position` | `'bottom-right'` | `top-left`, `top-right`, `bottom-left`, `bottom-right` |
| `nodeColor` / `selectedColor` | `#1D2530` / `#E38B29` | cores dos nodes |
| `mapBackground` | `#FAFAF7` | fundo da miniatura |

## Controls

Barra de botões com zoom in, zoom out, ajustar à tela e bloquear interações (o lock desativa pan, arrasto, zoom *e o teclado* do diagrama).

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `orientation` | `'horizontal'` | `'horizontal'` ou `'vertical'` |
| `showZoom` / `showFitView` / `showLock` | `true` | mostra ou esconde cada grupo de botões |
| `position` | `'bottom-left'` | posicionamento no diagrama |

## Panels

Container posicionável com `slot` para conteúdo livre — legendas, filtros, botões de exportação:

```ts
const panels = new FlowPanels();
panels.setAttribute('position', 'top-right');
panels.innerHTML = '<span>3 nodes · 2 conexões</span>';
chart.wrapper.appendChild(panels);
```

## NodeToolbar

Barra flutuante que aparece ao lado do node selecionado. Os botões são livres — anexe conteúdo e conecte às ações:

```ts
const toolbar = new FlowNodeToolbar();
toolbar.innerHTML = '<button data-action="duplicate">Duplicar</button>';
toolbar.addEventListener('click', (e) => {
  const action = (e.target as HTMLElement).closest('button')?.dataset.action;
  if (action === 'duplicate') {/* ... */}
});
chart.wrapper.appendChild(toolbar);
```

## Exemplo dos componentes visuais

Um diagrama rodando agora com background em grid, MiniMap, Controls, Panels e NodeToolbar — selecione um node para ver a toolbar:

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="componentes" />

<p className="vf-caption">Background em grid, MiniMap, Controls, Panels e NodeToolbar — tudo custom elements com Shadow DOM.</p>