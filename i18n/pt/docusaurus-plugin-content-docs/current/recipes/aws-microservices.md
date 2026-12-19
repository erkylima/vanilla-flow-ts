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

Clique duplo em um node para ver o painel com os dados dele (padrão do demo
antigo, adaptado para um painel em vez de modal):

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="aws" />

<p className="vf-caption">Nodes com ícone em <code>content</code> (HTML) e dados por serviço em <code>data</code>.</p>

## A configuração completa

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

// O content de cada node aceita HTML — é por aí que entram os ícones.
// Os arquivos de imagem são assets estáticos (neste site: /img/aws-*.png).
const awsIcon = (file: string, label: string) =>
  `<div style="display: flex; flex-direction: column; align-items: center;">
     <img src="/img/${file}" height="50" alt="${label}"/>
     <span>${label}</span>
   </div>`;

const nodes = [
  { id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
    content: awsIcon('aws-cloudfront-icon.jpeg', 'Aplicação React'),
    data: { auth: true, connection_interface: 'arn:aws:cognito-idp:...:userpool/us-east-1_aBcDeFGHi' } },
  { id: 2, x: 300, y: 200, inputs: 1, outputs: 1,
    content: awsIcon('aws-api-gateway-icon.png', 'AWS API Gateway'),
    data: { auth: true } },
  { id: 3, x: 500, y: 150, inputs: 1, outputs: 1,
    content: awsIcon('aws-cognito-icon.png', 'Amazon Cognito'),
    data: { auth: true } },
  { id: 4, x: 700, y: 250, inputs: 1, outputs: 1,
    content: awsIcon('aws-lambda-icon.png', 'Amazon Lambda'),
    data: { auth: true } },
  { id: 5, x: 950, y: 200, inputs: 1, outputs: 0,
    content: awsIcon('aws-dynamodb-icon.png', 'Amazon DynamoDB'),
    data: { auth: true } },
];

const edges = [
  { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
  { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
  { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
];

const config: FlowChartConfig = {
  nodes,
  edges,
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
  // onNodeClick dispara no clique duplo (ver docs/callbacks.md)
  onNodeClick: (node) => console.log(node.props.data),
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
```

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
- **`data` por node**: cada serviço carrega seus metadados (ARNs, flags). O
  callback lê com `node.getData()` — o mesmo padrão serve para um modal de
  edição (ver [Callbacks e dados](../callbacks.md)).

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