---
title: Themes
sidebar_position: 11
description: Free-form CSS strings per node, icon styling and the --vf-* variable system for visual components
---

# Themes

The diagram's CSS classes are free strings: apply your product's theme in
`nodeCss`, `headerCss` and `flowCss`, and personalize node by node when you
need to:

```ts
const config = {
  nodes: [/* ... */],
  edges: [],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
  flowCss: 'background-color: #FAFAF7;',
};
```

Because these strings are plain CSS, you can point them at CSS variables and
have the diagram follow the page's light/dark theme — that is exactly how this
site's live demos adapt (the variables live in `src/css/custom.css`):

```ts
nodeCss: 'background-color: var(--app-node-bg); border: 1px solid var(--app-border);',
```

Each node's `iconCss` works together with icon libraries imported via
`cssImports`, like Font Awesome — but remember the component does not
render its own icon element: `iconCss` styles the `icon` class you put in the
`content` (e.g., `<i class="fa fa-database icon">`). The detail and the full
pattern are in [Nodes](./nodes.md).

## Theming the visual components

The visual components (Background, MiniMap, Controls, Panels and NodeToolbar)
and the diagram accent (marquee, resize handle, selection highlight) accept
theming through CSS custom properties. Define the variables on the document
root, on the `flow-chart` element — or directly through the `theme` config of
the `FlowChart` (keys without a prefix gain the `--vf-` prefix):

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [],
  theme: {
    ink: '#101828',        // text and borders
    accent: '#2563eb',     // selection, handles, marquee
    surface: '#ffffff',    // background of bars and panels
    font: 'Inter, sans-serif',
  },
});
```

| Variable | Default | Description |
| --- | --- | --- |
| `--vf-surface` | `#FAFAF7` | background of bars (Controls) and panels |
| `--vf-ink` | `#1D2530` | text, borders and NodeToolbar background |
| `--vf-accent` | `#E38B29` | accent: selection, marquee, resizer and handles |
| `--vf-hover-bg` | `rgba(29, 37, 48, 0.08)` | button hover background |
| `--vf-shadow` | `0 1px 4px rgba(29, 37, 48, 0.18)` | light shadow of the components |
| `--vf-shadow-strong` | `0 2px 8px rgba(29, 37, 48, 0.35)` | strong shadow (NodeToolbar) |
| `--vf-font` | `ui-monospace, …` | components' font |
| `--vf-background-color` | `rgba(29, 37, 48, 0.35)` | background pattern color |
| `--vf-node-color` / `--vf-selected-color` | `#1D2530` / `#E38B29` | node colors in the MiniMap (and the viewport rectangle) |
| `--vf-map-background` | `#FAFAF7` | MiniMap background |
| `--vf-selected-bg` / `--vf-marquee-bg` | `rgba(227, 139, 41, 0.12)` / `rgba(227, 140, 41, 0.08)` | MiniMap rectangle and marquee fill |
| `--vf-packet` | `var(--vf-accent)` | color of the dots on edges with `animation: 'packet'` |

A variable can hold another `var()` — mapping `--vf-*` to your site's theme
variables makes the components follow the page automatically:

```ts
theme: {
  ink: 'var(--site-ink)',
  accent: 'var(--site-accent)',
},
```

The constructor options (`color` of Background, `nodeColor` etc. of MiniMap)
keep existing and override the theme when used.