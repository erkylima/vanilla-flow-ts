# CLAUDE.md

Este arquivo fornece orientações para Claude Code ao trabalhar com código neste repositório.

## Arquitetura do Projeto

**Vanilla Flow TS** é uma biblioteca UI baseada em Web Components e TypeScript que permite visualizar arquiteturas de fluxo (como microsserviços AWS, processamento batch e composição de micro frontends) através de diagramas interativos. O projeto possui duas camadas principais:

1. **`packages/vanilla-flow/`**: Biblioteca core com componentes reutilizáveis (`FlowChart`, `NodeComponent`, `EdgesComponent`, `FlowBackground`, `FlowMiniMap`, `FlowControls`, `FlowPanels`, `FlowNodeToolbar`)
2. **Raiz do repositório**: Site de documentação oficial em Docusaurus (substituiu o antigo demo RSPACK) — as páginas MDX em `docs/` e os demos ao vivo em React (`src/components/LiveDemo.tsx`)

## Estrutura Principal

```
vanilla-flow-ts/
├── packages/vanilla-flow/          # Biblioteca core (Web Components)
│   ├── src/components/FlowChart    # Componente principal do diagrama
│   │   └── index.ts                # Define custom element "flow-chart"
│   ├── src/components/NodeComponent# Node individual no fluxo
│   ├── src/components/EdgesComponent  # Conecta os nodes
│   ├── src/components/FlowBackground # Fundo (grid, dots, lines)
│   ├── src/components/FlowMiniMap    # Minimap do diagrama
│   ├── src/components/FlowControls   # Controles de zoom/pan
│   ├── src/components/FlowPanels     # Painéis de informação
│   ├── src/components/NodeToolbar    # Toolbar sobre nodes selecionados
│   ├── src/util/                   # Helpers (builder, transformUtils)
│   └── tests/                      # Testes unitários (vitest + jsdom)
├── docs/                           # Páginas de documentação em MDX
├── src/                            # Site Docusaurus (React)
│   ├── pages/index.tsx             # Homepage
│   ├── components/LiveDemo.tsx     # Demos ao vivo (variants: tema/componentes/recipes)
│   └── css/custom.css              # Tema "planta técnica" (papel claro, sem dark mode)
├── static/img/                     # Assets estáticos (ícones AWS etc.)
├── docusaurus.config.js            # Config do site (EN/PT, url/baseUrl do site na Vercel)
├── sidebars.js                     # Sidebar da documentação
├── vitest.config.ts                # Testes da lib (ambiente jsdom)
├── tsconfig.json                   # TypeScript da lib (include: packages/vanilla-flow)
└── .github/workflows/              # CI (testes + build do site) e publish (tag)
```

## Comandos Essenciais (npm scripts)

- `npm run dev` - Reconstrói a lib (`build:lib`) e inicia o Docusaurus em localhost:3000 com hot-reload
- `npm run build` - `build:lib` + `docusaurus build` (saída em `build/`)
- `npm run build:lib` - Compila a biblioteca: tsc só para tipos (`--emitDeclarationOnly`) + esbuild bundle ESM de `dist/index.js`
- `npm run typecheck` - Verificação de tipos da lib + testes (tsc sem emit)
- `npm test` / `npm run test:watch` - Testes unitários da lib (vitest + jsdom)
- `npm run serve` - Serve o build estático do site
- `npm run clean` - Remove `build/` (site) e `packages/vanilla-flow/dist/` (lib)

## Uso dos Web Components

### Importar componentes da biblioteca core:

```typescript
import { FlowChart, FlowChartConfig } from "vanilla-flow";

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 200, y: 160, inputs: 0, outputs: 2 },
    // ... mais nós...
  ],
  edges: [ /* conexões */ ]
};

const flowChart = new FlowChart(config);
document.body.appendChild(flowChart);
```

### Demos ao vivo no site (`src/components/LiveDemo.tsx`):

Componente React que monta um `FlowChart` por variant. **Importante**: o import de
`vanilla-flow` deve ser **dinâmico dentro de `useEffect`** — a lib registra os
custom elements no carregamento do módulo e toca em `customElements`, que não
existe no Node durante o SSG do Docusaurus (import top-level quebra o build).

## Padrões de Desenvolvimento

### Criar novo custom element (Web Component):

1. Exporta classe que herda `HTMLElement` no final do arquivo como `customElements.define()`
2. Usa TypeScript para tipagem (`extends HTMLElement`)
3. Implementa lifecycle via `connectedCallback()`, ou métodos próprios
4. CSS é injetado internamente na string HTML/Shadow DOM

### Exemplo de custom element simples:

```typescript
export class MeuComponente extends HTMLElement {
  connectedCallback() {
    this.innerHTML = '<div>Olá!</div>';
  }
}

customElements.define('meu-elemento', MeuComponente);
```

### Tema visual do site ("planta técnica")

- Cores em `src/css/custom.css`: papel #FAFAF7, tinta #1D2530, acento #E38B29;
  mono do sistema global
- `colorMode` desativa o switch de dark mode de propósito (identidade desenhada
  para o papel claro)
- A lib expõe variáveis CSS `--vf-*` (temas) configuráveis via `theme` no
  `FlowChartConfig`; documentadas em `docs/temas.md`

### Interatividade e Eventos

Web Components usam eventos do DOM padrão (`addEventListener`, `dispatchEvent`). Para interações complexas (drag & drop, zoom, seleção, marquee), implementa-se lógica em JavaScript/TypeScript. O projeto inclui suporte a mouse + touch events para pan/drag no canvas de fluxo.

## Build Process

- **Biblioteca**: `npm run build:lib` roda tsc com `--emitDeclarationOnly` (tipos em `dist/`) + esbuild que bundla `packages/vanilla-flow/src/public-api.ts` em `dist/index.js` (ESM). O bundle esbuild é necessário porque o tsc emite imports relativos sem extensão, que o webpack do Docusaurus rejeita ("fully specified"); não mexer no manifest da lib para resolver isso
- **Site**: Docusaurus (webpack) consome o `dist/` da lib via workspace `vanilla-flow`; MDX em `docs/` e páginas React em `src/`
- **Testes**: vitest (jsdom) a partir da raiz, cobrindo `packages/vanilla-flow/tests/`
- **Deploy**: o site é publicado na Vercel (`https://vanilla-flow-ts.vercel.app`), que builda o Docusaurus (EN + PT) a cada push — o antigo workflow de deploy para o S3 foi removido em 2026-12-19

## Notas Importantes

1. Monorepo com npm workspaces: pacote core (`packages/vanilla-flow`, publicado no npm como `vanilla-flow`) + site de docs na raiz. O site importa de `'vanilla-flow'`; o TypeScript resolve via `paths` do tsconfig e o webpack do Docusaurus resolve o bundle esbuild do `dist/`.
2. Custom Elements são declarados no final dos arquivos (ex.: `customElements.define("flow-chart", FlowChart)`) para garantir que existam antes de serem referenciados em outros scripts.
3. `onBrokenLinks: 'throw'` no Docusaurus: links quebrados falham o build — rodar `npm run build` antes de commitar mudanças em `docs/`.
4. CSS externo pode ser importado nas configurações (`cssImports`, `nodeCss`, etc.) para personalizar visual de nodes e conexões por workflow específico.
5. Publicação via tag: um push de tag `v<versão>` (ex. `v1.1.0`, correspondente à versão em `packages/vanilla-flow/package.json`) dispara `.github/workflows/release.yml`, que valida tag × versão, roda typecheck + testes e publica com `npm publish -w vanilla-flow` usando o secret `NPM_TOKEN`.
6. O antigo demo RSPACK (`src/app.ts`, `src/pages/*`, `rspack.config.js`) foi removido; os workflows dele (AWS Microsserviços, Batch, Micro Frontends) viraram recipes em `docs/recipes/` com demos ao vivo no `LiveDemo`.