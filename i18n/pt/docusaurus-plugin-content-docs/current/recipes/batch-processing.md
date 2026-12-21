---
title: Processamento batch com workers
sidebar_position: 2
description: Recipe de reúso — pipeline em lotes (S3, Glue, Batch, Redshift) com nodes rotulados por header e content
---

# Processamento batch com workers

Um pipeline em lotes: dados caem no S3, o Glue transforma, o Batch processa em
paralelo e o resultado vai para o Redshift. É o recipe mais simples dos três —
e o melhor ponto de partida quando o seu diagrama é um **pipeline linear** com
estágios nomeados.

## O diagrama ao vivo

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="batch" />

<p className="vf-caption">Pipeline linear: cada node é um estágio do lote, do bucket raw ao warehouse.</p>

## A configuração completa

As cores usam variáveis CSS do site (ver
[pipeline de eventos](./event-streaming.md#o-design-tema-estação)); defina
variáveis equivalentes na sua aplicação.

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Raw Data',      content: 'Amazon S3 Bucket' },
    { id: 2, x: 300, y: 200, inputs: 1, outputs: 1, header: 'ETL Job',       content: 'AWS Glue Job' },
    { id: 3, x: 500, y: 200, inputs: 1, outputs: 1, header: 'Batch Compute', content: 'AWS Batch' },
    { id: 4, x: 700, y: 200, inputs: 1, outputs: 1, header: 'Processed Data', content: 'Amazon S3 (Processed)' },
    { id: 5, x: 900, y: 200, inputs: 1, outputs: 0, header: 'Warehouse',     content: 'Amazon Redshift' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-node-border); width: 140px;',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
```

## Decisões de layout e styling

- **`header` + `content` com papéis fixos**: o header é o *papel* do estágio
  (Raw Data, ETL Job…) e o content é o *serviço* que executa (S3, Glue…).
  Esse par vira um mini-DDL de leitura: todo node do pipeline conta a mesma
  história em duas linhas.
- **Pipeline linear**: todos os nodes em `y: 200`, `x` crescente e uma única
  aresta entre estágios consecutivos — o desenho fica legível sem overlays.
  Para um leiaute mais alto, use o grid de snap (`snapToGrid`) e posicione em
  múltiplas linhas.
- **Sem ícones**: pipeline linear se lê bem só com texto; os ícones do recipe
  de microsserviços só se justificam quando o catálogo de serviços é visual.
- **Espaçamento de 200px** entre estágios dá respiração para as arestas
  `bezier` (padrão) e para rótulos, se você adicionar `label` neles.

## Reúso

- **Paralelismo de workers**: troque o estágio único por um leiaute em
  colunas — um node "Dispatch" com `outputs: N` conectando N workers iguais e
  um "Collect" com `inputs: N` (o padrão de fan-out está em
  [Arestas](../edges.md) e no recipe de
  [micro frontends](./microfrontends.md)).
- **Progresso do lote**: ouça `nodesChange`/`selectionChange` e marque o
  estágio atual via `chart.updateNode(id, { data: { status: 'running' } })` —
  ver [API imperativa](../imperative-api.md).
- **Labels nas arestas**: `chart.addEdge({ source: 1, target: 2, label: 'lote diário' })`
  documenta o contrato entre estágios direto no diagrama.