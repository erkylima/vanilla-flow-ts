# CLAUDE.md

Este arquivo fornece orientações para Claude Code ao trabalhar com código neste repositório.

## Arquitetura do Projeto

**Vanilla Flow TS** é uma biblioteca UI baseada em Web Components e TypeScript que permite visualizar arquiteturas de fluxo (como microsserviços AWS, processamento batch e composição de micro frontends) através de diagramas interativos. O projeto possui duas camadas principais:

1. **`packages/vanilla-flow/`**: Biblioteca core com componentes reutilizáveis (`FlowChart`, `NodeComponent`, `EdgesComponent`)
2. **`src/pages/`** + **`src/app.ts`**: Exemplo de aplicação demonstrando diferentes workflows arquiteturais

## Estrutura Principal

```
vanilla-flow-ts/
├── packages/vanilla-flow/          # Biblioteca core (Web Components)
│   ├── src/components/FlowChart    # Componente principal do diagrama
│   │   └── index.ts                # Define custom element "flow-chart"
│   ├── src/components/NodeComponent# Node individual no fluxo
│   │   └── index.ts                # Custom element "node-component"  
│   ├── src/components/EdgesComponent  # Conecta os nodes
│   ├── src/util/                   # Helpers (builder, transformUtils)
│   └── tests/                      # Testes unitários (vitest + jsdom)
├── docs-site/                     # Documentação oficial da lib (Docusaurus) — package.json e deps próprios
├── src/                           # Exemplo de aplicação (demo)
│   ├── app.ts                      # Componente root "root-app" com sidebar + conteúdo dinâmico
│   ├── main.ts                     # Bootstrapper principal
│   ├── pages/home.ts               # Página home do exemplo
│   ├── pages/workflows.ts          # Lista workflows arquiteturais (AWS Microsserviços, Batch, Micro Frontends)
│   └── utils/node-factory.ts       # Helper para estilizar nodes baseado no conteúdo
├── rspack.config.js                # Bundler RSPACK do demo (alias 'vanilla-flow' → fonte da lib)
├── vitest.config.ts                # Testes (ambiente jsdom)
├── tsconfig.json                   # TypeScript do demo (paths: 'vanilla-flow' → src da lib)
└── .github/workflows/              # CI (testes) e deploy (S3)
```

## Comandos Essenciais (npm scripts)

- `npm run dev` - Inicia servidor de desenvolvimento com hot-reload via RSPACK
- `npm run build` - Bundle de produção do demo (minificação + source maps)
- `npm run build:lib` - Compila a biblioteca com tsc para `packages/vanilla-flow/dist/`
- `npm run typecheck` - Verificação de tipos do demo + testes (tsc sem emit)
- `npm test` / `npm run test:watch` - Testes unitários da lib (vitest + jsdom)
- `npm run clean` - Remove as pastas `dist/` do demo e da lib
- `cd docs-site && npm run dev` / `npm run build` - Site de documentação oficial (Docusaurus); o `build:lib` do site compila a lib com tsc (tipos) + esbuild (bundle ESM que o webpack resolve)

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

### Importar custom elements da aplicação de exemplo (src):

```typescript
import { WorkflowsPage } from './pages/workflows'; // define 'workflows-page'
import { HomePage } from './pages/home';             // define 'home-page'
// ou usar root-app direto do app.ts: import { App } from './app';
```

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

### CSS Modules + RSPACK

- O projeto usa `typescript-plugin-css-modules` para processar nomes de classes via conventions (`.classNameName`)
- Arquivos `.css` são compilados pelo RSPACK com naming pattern `[uniqueName]-[id]-[local]`
- Importação externa de CSS: o componente FlowChart suporta importar múltiplos arquivos CSS

### Interatividade e Eventos

Web Components usam eventos do DOM padrão (`addEventListener`, `dispatchEvent`). Para interações complexas (drag & drop, zoom), implementa-se lógica em JavaScript/TypeScript. O projeto inclui suporte a mouse + touch events para pan/drag no canvas de fluxo.

## Build Process

- **Biblioteca**: `npm run build:lib` compila `packages/vanilla-flow/src` com tsc (módulo ESM) para `dist/`; o package.json expõe `main`/`types`/`exports` apontando para o `dist/`
- **Transpilação do demo**: TypeScript → JS via RSPACK (`builtin:swc-loader`)
- **Bundle**: RSPACK gera HTML único com todos os assets (JS, CSS) e imagens inline/cópiadas em `dist/`
- **Tipagem**: O plugin do css-modules adiciona tipos inferidos para classes de CSS

## Notas Importantes

1. Monorepo com npm workspaces: pacote core (`packages/vanilla-flow`, publicado no npm como `vanilla-flow`) + demo (`src/`). O demo importa de `'vanilla-flow'`; no rspack isso resolve via alias para o código-fonte e no TypeScript via `paths` do tsconfig.
2. Custom Elements são declarados no final dos arquivos (ex.: `customElements.define("flow-chart", FlowChart)`) para garantir que existam antes de serem referenciados em outros scripts.
3. O demo é bundleado com RSPACK + SWC; a biblioteca é compilada com tsc puro (sem RSPACK). Testes rodam com vitest (jsdom) a partir da raiz, cobrindo `packages/vanilla-flow/tests/`.
4. CSS externo pode ser importado nas configurações (`cssImports`, `nodeCss`, etc.) para personalizar visual de nodes e conexões por workflow específico.
5. Publicação via tag: um push de tag `v<versão>` (ex. `v1.1.0`, correspondente à versão em `packages/vanilla-flow/package.json`) dispara `.github/workflows/release.yml`, que valida tag × versão, roda typecheck + testes e publica com `npm publish -w vanilla-flow` usando o secret `NPM_TOKEN`.
