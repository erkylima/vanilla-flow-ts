---
title: Composição de micro frontends
sidebar_position: 3
description: Recipe de reúso — fan-out de um gateway para serviços independentes, cada um servindo seu próprio frontend
---

# Composição de micro frontends

Um shell na frente de um API Gateway roteia para serviços independentes, cada
um servindo seu próprio frontend. O diagrama é um **fan-out**: um node com
múltiplas saídas conectando caminhos paralelos — o padrão mais útil do
recipe, porque todo diagrama de "um hub, N spokes" herda a mesma configuração.

## O diagrama ao vivo

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="microfrontends" />

<p className="vf-caption">O Gateway tem <code>outputs: 2</code> e cada conexão declara qual porta usa.</p>

## A configuração completa

As cores usam variáveis CSS do site (ver
[pipeline de eventos](./event-streaming.md#o-design-tema-estação)); defina
variáveis equivalentes na sua aplicação.

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 2, header: 'API Gateway',     content: 'AWS API Gateway' },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1, header: 'Products Service', content: 'AWS Lambda' },
    { id: 3, x: 300, y: 300, inputs: 1, outputs: 1, header: 'Cart Service',    content: 'AWS Lambda' },
    { id: 4, x: 500, y: 100, inputs: 1, outputs: 0, header: 'Product UI', content: 'Microfrontend A (S3/CloudFront)' },
    { id: 5, x: 500, y: 300, inputs: 1, outputs: 0, header: 'Cart UI',    content: 'Microfrontend B (S3/CloudFront)' },
  ],
  edges: [
    // porta 1 do gateway → products; porta 2 → cart
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-node-border); width: 140px;',
  headerCss: 'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;',
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
```

## Decisões de layout e styling

- **Portas nomeadas pelo índice**: o gateway declara `outputs: 2` e cada
  aresta escolhe a porta com `outputTarget` (1 = superior, 2 = inferior).
  O leiaute em duas linhas (`y: 100` e `y: 300`) casa visualmente com as
  duas portas — o desenho conta o roteamento sem anotações.
- **Colunas por camada**: gateway (x 100), serviços (x 300) e frontends
  (x 500). Camadas verticais = responsabilidades; é o mesmo truque do recipe
  de microsserviços, só com dois caminhos paralelos.
- **`outputTarget`/`inputTarget` são 1-based** e referenciam as portas na
  ordem de criação (ver [Arestas](../edges.md) e
  [API imperativa](../imperative-api.md), onde as handles são 0-based).

## Reúso

- **N spokes**: para 3+ serviços, aumente `outputs` do hub e repita o par
  (service → UI) com `y` em passos de 100px. O marquee e a seleção em grupo
  (ver [Interações](../interactions.md)) deixam o usuário reorganizar os
  spokes sem editar config.
- **Adicionar um frontend em runtime**:

```ts
chart.addNode({ id: 6, x: 300, y: 500, inputs: 1, outputs: 1, header: 'Orders Service', content: 'AWS Lambda' });
chart.addNode({ id: 7, x: 500, y: 500, inputs: 1, outputs: 0, header: 'Orders UI', content: 'Microfrontend C (S3/CloudFront)' });
chart.addEdge({ source: 1, target: 6, sourceHandle: 2, label: 'orders' });
chart.addEdge({ source: 6, target: 7 });
```

- **Roteamento condicional**: `validateConnection` pode recusar portas já
  usadas (cada porta = uma rota), e o evento `connect` registra a escolha
  para um backend de roteamento real — ver [Eventos](../events.md).