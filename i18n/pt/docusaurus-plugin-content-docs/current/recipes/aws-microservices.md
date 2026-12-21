---
title: Arquitetura de microsserviços AWS
sidebar_position: 1
description: Recipe de reúso — diagrama de microsserviços AWS com ícones em nodes, dados por serviço e edição programática
---

# Arquitetura de microsserviços AWS

Uma aplicação React na frente de um API Gateway; Cognito autentica e Lambda
executa, gravando em DynamoDB. É o cenário clássico de um backend serverless
desenhado em diagramas — e este é um recipe de reúso: o mesmo padrão de
configuração serve para qualquer arquitetura que você queira documentar.

## O diagrama ao vivo

Pacotes animados percorrem cada conexão — o dado flutando visivelmente de
serviço em serviço (`animate: true` em cada aresta). O payload vive no `data`
de cada node: `user`, `trace_id` e `token` trafegam pela cadeia, enquanto os
demais campos pertencem ao próprio serviço. O card do canto superior direito
percorre os dados efetivos dos serviços, e o clique duplo abre uma sidebar editável
dos dados (padrão em [Callbacks e dados](../callbacks.md)):

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="aws" />

<p className="vf-caption">Pacotes animados fluem entre os serviços; o painel e a sidebar do clique duplo mostram os dados efetivos de cada node.</p>

## A configuração completa

Os exemplos usam as [variáveis de tema](./event-streaming.md) do site e
imagens em `/img/`. Defina as variáveis e forneça as imagens na sua aplicação.

```ts
import { FlowChart, FlowPanels } from 'vanilla-flow';
import type { FlowChartConfig } from 'vanilla-flow';

// O content de cada node aceita HTML — é por aí que entram os ícones.
// Os arquivos de imagem são assets estáticos (neste site: /img/aws-*.png).
const awsIcon = (file: string, label: string) =>
  `<div style="display: flex; flex-direction: column; align-items: center;">
     <img src="/img/${file}" height="50" alt="${label}"/>
     <span>${label}</span>
   </div>`;

const flowingKeys = ['user', 'trace_id', 'token'];
const nodeOwnData: Array<Record<string, unknown>> = [
  { user: 'erky', trace_id: 'a1b2c3' },
  { auth: true, route: '/orders' },
  { token: 'jwt.eyJhbGciOiJIUzI1NiIsInR5cCI6' },
  { status: 200, ms: 42 },
  { table: 'orders', stored: true },
];

const nodes = [
  { id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
    content: awsIcon('aws-cloudfront-icon.jpeg', 'Aplicação React'),
    data: nodeOwnData[0] },
  { id: 2, x: 300, y: 200, inputs: 1, outputs: 1,
    content: awsIcon('aws-api-gateway-icon.png', 'AWS API Gateway'),
    data: nodeOwnData[1] },
  { id: 3, x: 500, y: 150, inputs: 1, outputs: 1,
    content: awsIcon('aws-cognito-icon.png', 'Amazon Cognito'),
    data: nodeOwnData[2] },
  { id: 4, x: 700, y: 250, inputs: 1, outputs: 1,
    content: awsIcon('aws-lambda-icon.png', 'Amazon Lambda'),
    data: nodeOwnData[3] },
  { id: 5, x: 950, y: 200, inputs: 1, outputs: 0,
    content: awsIcon('aws-dynamodb-icon.png', 'Amazon DynamoDB'),
    data: nodeOwnData[4] },
];

const edges = [
  { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animate: true },
  { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animate: true },
  { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animate: true },
  { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animate: true },
];

const config: FlowChartConfig = {
  nodes,
  edges,
  nodeCss: 'background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-node-border); width: 140px;',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
  theme: {
    ink: 'var(--vf-demo-ink)',
    surface: 'var(--vf-demo-panel-bg)',
    accent: 'var(--vf-demo-accent)',
    shadow: 'var(--vf-demo-shadow)',
  },
};

const host = document.createElement('div');
host.style.position = 'relative';
document.body.appendChild(host);
const chart = new FlowChart(config);
host.appendChild(chart);
```

### Painel de dados e sidebar editável

Continue após a configuração acima. A sidebar abaixo usa estilos inline para
facilitar o reúso; o demo estiliza os mesmos controles no CSS do site. O
painel avança a cada 3,2 segundos, independentemente da posição dos pacotes.

```ts
const chain = chart.getNodes();
const panels = new FlowPanels();
panels.setAttribute('position', 'top-right');
chart.wrapper.appendChild(panels);

const overrides: Array<Record<string, unknown>> = nodeOwnData.map(() => ({}));
const sidebar = document.createElement('aside');
sidebar.hidden = true;
sidebar.style.cssText = 'position: absolute; inset: 0 auto 0 0; width: 210px; overflow-y: auto; z-index: 12; padding: 10px 12px; background: var(--vf-demo-panel-bg); color: var(--vf-demo-ink); box-shadow: var(--vf-demo-shadow-strong);';
host.appendChild(sidebar);
let sidebarIndex: number | null = null;
let hop = -1;

const syncData = () => {
  const source = nodeOwnData.map((own, i) => ({ ...own, ...overrides[i] }));
  chain.forEach((node, i) => {
    const inherited: Record<string, unknown> = {};
    for (const key of flowingKeys) {
      for (let j = i; j >= 0; j -= 1) {
        if (Object.prototype.hasOwnProperty.call(source[j], key)) {
          inherited[key] = source[j][key];
          break;
        }
      }
    }
    node.setData({ ...inherited, ...source[i] });
  });
};

const labelOf = (index: number) => {
  const node = chain[index];
  return node.props.header ?? String(node.props.content ?? '')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
};

const render = (index: number) => {
  const current = ((index % chain.length) + chain.length) % chain.length;
  const data = chain[current].getData();
  panels.textContent = data
    ? `${labelOf(current)} · ${Object.entries(data).map(([key, value]) => `${key}: ${String(value)}`).join(' · ')}`
    : labelOf(current);
};

const flushSidebarEdits = () => {
  if (sidebarIndex === null) return;
  const index = sidebarIndex;
  sidebar.querySelectorAll<HTMLLabelElement>('label[data-key]').forEach((row) => {
    const key = row.dataset.key;
    const input = row.querySelector('input');
    if (!key || !input) return;
    if (Object.prototype.hasOwnProperty.call(nodeOwnData[index], key)) {
      nodeOwnData[index][key] = input.value;
    } else {
      overrides[index][key] = input.value;
    }
  });
  syncData();
  render(index);
};

const openSidebar = (index: number) => {
  flushSidebarEdits();
  sidebarIndex = index;
  sidebar.replaceChildren();

  const title = document.createElement('strong');
  title.textContent = labelOf(index);
  const save = document.createElement('button');
  save.textContent = 'Salvar';
  const close = document.createElement('button');
  close.textContent = '×';
  close.setAttribute('aria-label', 'Fechar sidebar de dados');
  sidebar.append(title, save, close);

  const data = chain[index].getData();
  if (data) {
    for (const [key, value] of Object.entries(data)) {
      const row = document.createElement('label');
      row.dataset.key = key;
      row.style.display = 'block';
      row.textContent = `${key}: `;
      const input = document.createElement('input');
      input.value = String(value);
      row.appendChild(input);
      sidebar.appendChild(row);
    }
  }
  const status = document.createElement('div');
  sidebar.appendChild(status);
  save.addEventListener('click', () => {
    flushSidebarEdits();
    status.textContent = 'dados gravados na cadeia';
  });
  close.addEventListener('click', () => {
    flushSidebarEdits();
    sidebarIndex = null;
    sidebar.hidden = true;
  });
  sidebar.hidden = false;
};

syncData();
const cycleTimer = window.setInterval(() => render(++hop), 3200);
render(0);
chart.onNodeClick = (node) => {
  hop = chain.indexOf(node);
  render(hop);
  openSidebar(hop);
};

// Ao remover o demo: window.clearInterval(cycleTimer); host.remove();
```

Editar um campo próprio atualiza aquele node; editar um campo herdado cria um
override local. Os nodes seguintes herdam o valor mais recente a montante.
Como no demo, os inputs são textuais e os valores salvos tornam-se strings.

## Decisões de layout e styling

- **Ícones via `content`**: o componente não renderiza um elemento de ícone
  próprio — `iconCss` só estiliza uma classe `icon` que você mesmo coloca no
  `content`. O padrão mais direto é embutir o `<img>` no HTML do `content`,
  como acima. Alternativa com Font Awesome: importe o CSS via `cssImports` e
  use `<i class="fa fa-database">` no `content` com `iconCss` apontando para
  a classe (ver [Nodes](../nodes.md)).
- **Espalhamento horizontal**: `x` cresce a cada estágio (100 → 300 → 500 →
  700 → 950) e o `y` do Lambda fica um pouco mais baixo, mostrando que a
  autenticação (Cognito) e a execução (Lambda) são estágios distintos do mesmo
  caminho.
- **`width: 140px` no `nodeCss`** dá espaço para o ícone + rótulo sem
  espremer o texto; o header escuro (`#171E26`) sobre papel branco é o tema
  "planta técnica" do demo.
- **`data` herdado seletivamente**: apenas as chaves em `flowingKeys`
  trafegam. Campos próprios e overrides ficam no node; `syncData()` recalcula
  os dados efetivos após edições usando `setData()`.
- **Fluxo animado**: `animate: true` nas arestas envia pacotes brilhantes por
  cada conexão, e o leitor vê o dado viajando pela arquitetura sem nenhuma
  linha extra de código. A cor do pacote segue o tema (`--vf-packet`, senão
  `--vf-accent`) — ver [Arestas](../edges.md#fluxo-de-dados-animado).

## Reúso

Para adaptar a outro domínio (Kubernetes, GCP, filas internas):

1. Troque os `content`/ícones pelo seu catálogo de serviços — o resto da
   configuração não muda.
2. Se os ícones repetem, extraia um factory como o `awsIcon` acima (o demo
   antigo tinha um `styleAwsNode` que mapeava o texto do `content` para uma
   classe de ícone — hoje ele apenas injeta `iconCss`, que exige o markup
   correspondente no `content`).
3. Para abrir um modal de edição no clique duplo, combine `onNodeClick` com
   `getData()`/`setData()` — o padrão completo está em
   [Callbacks e dados](../callbacks.md).