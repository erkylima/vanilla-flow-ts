---
title: Pipeline CI/CD
sidebar_position: 5
description: Recipe de reúso — pipeline com lanes de teste paralelas convergindo no build, no design de tema "estação"
---

# Pipeline CI/CD

Um pipeline de entrega desenhado como diagrama: o commit abre a linha, o lint
divide em duas lanes de teste paralelas que convergem no build, e staging +
produção fecham. Assim como o recipe de
[pipeline de eventos](./event-streaming.md), usa o design "estação" —
borda pintada pelo papel — e acompanha o tema light/dark do site por variáveis
CSS.

## O diagrama ao vivo

import LiveDemo from '@site/src/components/LiveDemo';

<LiveDemo variant="cicd" />

<p className="vf-caption">Duas lanes de teste rodam em paralelo e convergem no Build &amp; Push — as lanes lêem como paralelas porque estão em <code>y</code> diferentes.</p>

## Por que um diagrama para um pipeline?

Pipelines moram em YAML, mas YAML não mostra *forma*: lanes paralelas, pontos
de convergência e (na vida real) caminhos de retry/rollback. Desenhar o
pipeline transforma a config em algo que stakeholders conseguem ler — e porque
o diagrama é interativo, o mesmo desenho vira um canvas de what-if (mova um
estágio, divida uma lane, ligue um rollback).

## A configuração completa

As variáveis CSS estão definidas no recipe de
[pipeline de eventos](./event-streaming.md#o-design-tema-estação).

```ts
import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const stageCss = (role: 'source' | 'core' | 'sink') =>
  `background-color: var(--vf-demo-node-bg); border: 1px solid var(--vf-demo-role-${role});
   border-radius: 6px; width: 150px; box-shadow: var(--vf-demo-shadow);`;

const config: FlowChartConfig = {
  nodes: [
    { id: 1, x: 60,   y: 220, inputs: 0, outputs: 1, header: 'Commit',      content: 'git push',        nodeCss: stageCss('source') },
    { id: 2, x: 300,  y: 220, inputs: 1, outputs: 2, header: 'Lint & Types', content: 'CI job',         nodeCss: stageCss('core') },
    { id: 3, x: 540,  y: 100, inputs: 1, outputs: 1, header: 'Unit Tests',  content: 'fast suite',     nodeCss: stageCss('core') },
    { id: 4, x: 540,  y: 340, inputs: 1, outputs: 1, header: 'Integration', content: 'test containers', nodeCss: stageCss('core') },
    { id: 5, x: 780,  y: 220, inputs: 2, outputs: 1, header: 'Build & Push', content: 'Docker image',   nodeCss: stageCss('core') },
    { id: 6, x: 1020, y: 220, inputs: 1, outputs: 1, header: 'Staging',     content: 'canary deploy',   nodeCss: stageCss('core') },
    { id: 7, x: 1260, y: 220, inputs: 1, outputs: 0, header: 'Production',  content: 'blue/green',      nodeCss: stageCss('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    // o lint faz fan-out nas duas lanes
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 2, inputTarget: 1 },
    // as lanes convergem no build
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 2 },
    { startNodeIndex: 5, endNodeIndex: 6, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 1 },
  ],
  background: { type: 'grid' },
  nodeCss: stageCss('core'),
  headerCss:
    'background-color: transparent; color: var(--vf-demo-header-color);' +
    ' font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase;' +
    ' font-weight: 700; padding: 8px 10px 4px;',
  contentCss: 'padding: 4px 10px 12px; font-size: 13px; color: var(--vf-demo-ink);',
  theme: {
    ink: 'var(--vf-demo-ink)',
    accent: 'var(--vf-demo-accent)',
    'background-color': 'var(--vf-demo-grid)',
  },
};

const chart = new FlowChart(config);
document.body.appendChild(chart);
requestAnimationFrame(() => chart.fitView());
```

## Decisões de layout e styling

- **Lanes paralelas por `y`**: as duas suítes de teste ficam em `y: 100` e
  `y: 340` enquanto o resto do pipeline segura `y: 220` — a divisão das lanes
  é visível como geometria, não como anotação. `Lint & Types` declara
  `outputs: 2` e `Build & Push` declara `inputs: 2`, então as portas contam a
  história do fan-out/fan-in (alvos 1-based — ver [Arestas](../edges.md)).
- **Cores de papel**: o commit (source) entra azul, tudo no meio (core)
  carrega o acento, a produção (sink) fecha em tinta. Mesmo vocabulário do
  recipe de [pipeline de eventos](./event-streaming.md) — os dois demos
  compartilham a linguagem visual de propósito.
- **Linha longa, fit na montagem**: sete estágios spans ~1300px; o demo chama
  `chart.fitView()` após o primeiro frame para o pipeline inteiro ficar
  visível, e o usuário pode zoomar em uma lane com a roda do mouse.

## Reúso

- **Caminho de rollback**: desenhe como uma aresta de volta da Produção para
  o Staging — `chart.addEdge({ source: 7, target: 6, label: 'rollback' })`. A
  curva bezier resolve a curva para trás; o label documenta o contrato.
- **Jobs em matrix**: um fan-out com `outputs: N` é exatamente uma matrix de
  testes — um dispatcher, N workers, um collector (o padrão da seção de reúso
  do recipe de [batch](./batch-processing.md)).
- **Status de execução**: dirija o desenho pelo seu CI —
  `chart.updateNode(id, { data: { status: 'failed' } })` na falha e pinte o
  node com `nodeActiveCss` ou uma classe de papel em `data.status`.
- **Validar o fluxo**: `validateConnection` pode impor as regras do pipeline
  (ex.: produção só recebe arestas do staging) para os drags do usuário e para
  o `chart.addEdge()` — ver [Interações](../interactions.md).