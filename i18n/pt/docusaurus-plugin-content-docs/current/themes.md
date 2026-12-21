# Temas

As classes de CSS do diagrama são strings livremente: aplique o tema do seu produto em `nodeCss`, `headerCss` e `flowCss`, e personalize node a node quando precisar:

```ts
const config = {
  nodes: [/* ... */],
  edges: [/* ... */],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
  flowCss: 'background-color: #FAFAF7;',
};
```

O `iconCss` de cada node funciona junto com bibliotecas de ícone importadas
via `cssImports`, como o Font Awesome — mas lembre que o componente não
renderiza um elemento de ícone próprio: o `iconCss` estiliza a classe `icon`
que você coloca no `content` (ex.: `<i class="fa fa-database icon">`). O
detalhe e o padrão completo estão em [Nodes](./nodes.md).

## Tema dos componentes visuais

Os componentes visuais (Background, MiniMap, Controls, Panels e NodeToolbar) e o accent do diagrama (marquee, alça de resize, destaque de seleção) aceitam tema por CSS custom properties. Defina as variáveis na raiz do documento, no elemento `flow-chart` — ou direto pela config `theme` do `FlowChart` (chaves sem prefixo ganham o prefixo `--vf-`):

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [],
  theme: {
    ink: '#101828',        // texto e bordas
    accent: '#2563eb',     // seleção, handles, marquee
    surface: '#ffffff',    // fundo de bars e painéis
    font: 'Inter, sans-serif',
  },
});
```

| Variável | Default | Descrição |
| --- | --- | --- |
| `--vf-surface` | `#FAFAF7` | fundo de bars (Controls) e painéis |
| `--vf-ink` | `#1D2530` | texto, bordas e fundo da NodeToolbar |
| `--vf-accent` | `#E38B29` | acento: seleção, marquee, resizer e handles |
| `--vf-hover-bg` | `rgba(29, 37, 48, 0.08)` | fundo de hover dos botões |
| `--vf-shadow` | `0 1px 4px rgba(29, 37, 48, 0.18)` | sombra leve dos componentes |
| `--vf-shadow-strong` | `0 2px 8px rgba(29, 37, 48, 0.35)` | sombra forte (NodeToolbar) |
| `--vf-font` | `ui-monospace, …` | fonte dos componentes |
| `--vf-background-color` | `rgba(29, 37, 48, 0.35)` | cor do padrão de fundo |
| `--vf-node-color` / `--vf-selected-color` | `#1D2530` / `#E38B29` | cores dos nodes no MiniMap (e o retângulo do viewport) |
| `--vf-map-background` | `#FAFAF7` | fundo do MiniMap |
| `--vf-selected-bg` / `--vf-marquee-bg` | `rgba(227, 139, 41, 0.12)` / `rgba(227, 140, 41, 0.08)` | preenchimento do retângulo do MiniMap e do marquee |
| `--vf-packet` | `var(--vf-accent)` | cor das bolinhas nas arestas com `animation: 'packet'` |

As opções de construtor (`color` do Background, `nodeColor` etc. do MiniMap) continuam existindo e sobrescreem o tema quando usadas.