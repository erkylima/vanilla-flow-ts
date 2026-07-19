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
│   ├── src/interfaces/node-props.ts    # Tipos de propriedades do node
│   └── public-api.ts               # Exporta componentes públicos
├── src/                           # Exemplo de aplicação (demo)
│   ├── app.ts                      # Componente root "root-app" com sidebar + conteúdo dinâmico
│   ├── main.ts                     # Bootstrapper principal
│   ├── pages/home.ts               # Página home do exemplo
│   ├── pages/workflows.ts          # Lista workflows arquiteturais (AWS Microsserviços, Batch, Micro Frontends)
│   └── utils/node-factory.ts       # Helper para estilizar nodes baseado no conteúdo
├── rspack.config.js                # Configuração de bundler RSPACK
└── tsconfig.json                   # Configuração TypeScript
```

## Comandos Essenciais (yarn scripts)

- `yarn dev` - Inicia servidor de desenvolvimento com hot-reload via RSPACK (`NODE_ENV=development rspack serve`)
- `yarn build-rspack` - Constrói bundle final para produção com minificação e source maps
- `yarn clean` - Remove pasta `dist/`

## Uso dos Web Components

### Importar componentes da biblioteca core:

```typescript
import { FlowChart, FlowChartConfig } from "vanilla-flow-ts";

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

- **Transpilação**: TypeScript → JS via RSPACK (`builtin:swc-loader`)
- **Bundle**: RSPACK gera HTML único com todos os assets (JS, CSS) e imagens inline/cópiadas em `dist/`
- **Tipagem**: O plugin do css-modules adiciona tipos inferidos para classes de CSS

## Notas Importantes

1. Este é um projeto monorepo simples: pacote core (`vanilla-flow`) + exemplo (`src/pages/`). Ambos usam o mesmo TypeScript config e dependências.
2. Custom Elements são declarados no final dos arquivos (ex.: `customElements.define("flow-chart", FlowChart)`) para garantir que existam antes de serem referenciados em outros scripts.
3. O projeto não usa build tools adicionais além do RSPACK + SWC; Node.js é usado apenas como bundler/compilador via RSPACK CLI.
4. CSS externo pode ser importado nas configurações (`cssImports`, `nodeCss`, etc.) para personalizar visual de nodes e conexões por workflow específico.
