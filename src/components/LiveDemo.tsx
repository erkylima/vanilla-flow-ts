import { useEffect, useRef } from 'react';
import type { FlowChartConfig, NodeComponent } from 'vanilla-flow';

export type LiveDemoVariant = 'tema' | 'componentes' | 'aws' | 'batch' | 'microfrontends' | 'streaming' | 'cicd';

// As cores dos demos vêm de variáveis CSS definidas em src/css/custom.css
// (:root e [data-theme='dark']), então os diagramas acompanham o tema do
// site sem nenhum JS de detecção. Os valores em light batem exatamente com
// os padrões hardcoded da lib — o look claro não muda.
const NODE_BG = 'var(--vf-demo-node-bg)';
const NODE_BORDER = 'var(--vf-demo-node-border)';

const AWS_NODE_CSS = `background-color: ${NODE_BG}; border: 1px solid ${NODE_BORDER}; width: 140px;`;
const AWS_HEADER_CSS =
  'background-color: var(--vf-demo-header-bg); color: var(--vf-demo-header-color); font-size: 12px;';

// Tema dos componentes visuais (Controls, MiniMap, Panels, NodeToolbar) e
// do padrão de fundo — mapeia as variáveis --vf-* do site. Em light os
// valores são idênticos aos defaults da lib; em dark, painéis escuros com
// tinta clara.
const CHART_THEME: Record<string, string> = {
  ink: 'var(--vf-demo-ink)',
  surface: 'var(--vf-demo-panel-bg)',
  accent: 'var(--vf-demo-accent)',
  'hover-bg': 'var(--vf-demo-hover-bg)',
  shadow: 'var(--vf-demo-shadow)',
  'shadow-strong': 'var(--vf-demo-shadow-strong)',
  'map-background': 'var(--vf-demo-panel-bg)',
  'node-color': 'var(--vf-demo-ink)',
  'selected-color': 'var(--vf-demo-accent)',
  'selected-bg': 'var(--vf-demo-selected-bg)',
  'background-color': 'var(--vf-demo-grid)',
};

// Design "estação" dos novos recipes: node em papel com borda colorida pelo
// papel no fluxo (source → core → sink) e header em caixa alta com tracking.
const STAGE_NODE_CSS = (role: 'source' | 'core' | 'sink') =>
  `background-color: ${NODE_BG}; border: 1px solid var(--vf-demo-role-${role}); border-radius: 6px; width: 150px; box-shadow: var(--vf-demo-shadow);`;

const STAGE_HEADER_CSS =
  'background-color: transparent; color: var(--vf-demo-header-color); font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 700; padding: 8px 10px 4px;';

const STAGE_CONTENT_CSS = 'padding: 4px 10px 12px; font-size: 13px; color: var(--vf-demo-ink);';

const STAGE_THEME: Record<string, string> = {
  ink: 'var(--vf-demo-ink)',
  accent: 'var(--vf-demo-accent)',
  'background-color': 'var(--vf-demo-grid)',
};

const awsIcon = (file: string, label: string) =>
  `<div style="display: flex; flex-direction: column; align-items: center;"><img src="/img/${file}" height="50" alt="${label}"/><span>${label}</span></div>`;

const temaConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 1, header: 'Evento', content: 'SQS' },
    { id: 2, x: 260, y: 160, inputs: 1, outputs: 1, header: 'Consumer', content: 'Lambda' },
    { id: 3, x: 480, y: 160, inputs: 1, outputs: 0, header: 'Reserva', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: AWS_NODE_CSS,
  headerCss: AWS_HEADER_CSS,
};

const componentesConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 140, inputs: 0, outputs: 1, header: 'Webhook', content: 'API Gateway' },
    { id: 2, x: 280, y: 60, inputs: 1, outputs: 1, header: 'Fila', content: 'SQS' },
    { id: 3, x: 280, y: 240, inputs: 1, outputs: 1, header: 'Job', content: 'Lambda' },
    { id: 4, x: 520, y: 150, inputs: 1, outputs: 0, header: 'Banco', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
  ],
  background: 'grid',
  nodeCss: AWS_NODE_CSS,
  headerCss: AWS_HEADER_CSS,
  theme: CHART_THEME,
};

// Arquitetura de microsserviços AWS — portada do demo antigo
const awsConfig: FlowChartConfig = {
  nodes: [
    {
      id: 1, x: 100, y: 200, inputs: 0, outputs: 1,
      content: awsIcon('aws-cloudfront-icon.jpeg', 'Aplicação React'),
      data: { auth: true, connection_interface: 'arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_aBcDeFGHi' },
    },
    {
      id: 2, x: 300, y: 200, inputs: 1, outputs: 1,
      content: awsIcon('aws-api-gateway-icon.png', 'AWS API Gateway'),
      data: { auth: true, connection_interface: 'arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_aBcDeFGHi' },
    },
    {
      id: 3, x: 500, y: 150, inputs: 1, outputs: 1,
      content: awsIcon('aws-cognito-icon.png', 'Amazon Cognito'),
      data: { auth: true, connection_interface: 'arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_aBcDeFGHi' },
    },
    {
      id: 4, x: 700, y: 250, inputs: 1, outputs: 1,
      content: awsIcon('aws-lambda-icon.png', 'Amazon Lambda'),
      data: { auth: true, connection_interface: 'arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_aBcDeFGHi' },
    },
    {
      id: 5, x: 950, y: 200, inputs: 1, outputs: 0,
      content: awsIcon('aws-dynamodb-icon.png', 'Amazon DynamoDB'),
      data: { auth: true, connection_interface: 'arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_aBcDeFGHi' },
    },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: AWS_NODE_CSS,
  headerCss: AWS_HEADER_CSS,
  theme: {
    ink: 'var(--vf-demo-ink)',
    surface: 'var(--vf-demo-panel-bg)',
    accent: 'var(--vf-demo-accent)',
    shadow: 'var(--vf-demo-shadow)',
  },
};

// Pipeline batch em lotes — portado do demo antigo
const batchConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Raw Data', content: 'Amazon S3 Bucket' },
    { id: 2, x: 300, y: 200, inputs: 1, outputs: 1, header: 'ETL Job', content: 'AWS Glue Job' },
    { id: 3, x: 500, y: 200, inputs: 1, outputs: 1, header: 'Batch Compute', content: 'AWS Batch' },
    { id: 4, x: 700, y: 200, inputs: 1, outputs: 1, header: 'Processed Data', content: 'Amazon S3 (Processed)' },
    { id: 5, x: 900, y: 200, inputs: 1, outputs: 0, header: 'Warehouse', content: 'Amazon Redshift' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: AWS_NODE_CSS,
  headerCss: AWS_HEADER_CSS,
};

// Composição de micro frontends — portado do demo antigo
const microfrontendsConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 2, header: 'API Gateway', content: 'AWS API Gateway' },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1, header: 'Products Service', content: 'AWS Lambda' },
    { id: 3, x: 300, y: 300, inputs: 1, outputs: 1, header: 'Cart Service', content: 'AWS Lambda' },
    { id: 4, x: 500, y: 100, inputs: 1, outputs: 0, header: 'Product UI', content: 'Microfrontend A (S3/CloudFront)' },
    { id: 5, x: 500, y: 300, inputs: 1, outputs: 0, header: 'Cart UI', content: 'Microfrontend B (S3/CloudFront)' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: AWS_NODE_CSS,
  headerCss: AWS_HEADER_CSS,
};

// Pipeline de eventos em tempo real — três fontes convergem em um event bus
// que faz fan-out para dois processadores; o dashboard fecha o ciclo com
// duas entradas. O design "estação" pinta a borda de cada node pelo papel
// no fluxo (source, core, sink).
const streamingConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 60, y: 100, inputs: 0, outputs: 1, header: 'Webhook', content: 'HTTP ingress', nodeCss: STAGE_NODE_CSS('source') },
    { id: 2, x: 60, y: 300, inputs: 0, outputs: 1, header: 'IoT Sensors', content: 'MQTT stream', nodeCss: STAGE_NODE_CSS('source') },
    { id: 3, x: 60, y: 500, inputs: 0, outputs: 1, header: 'Mobile App', content: 'SDK events', nodeCss: STAGE_NODE_CSS('source') },
    { id: 4, x: 340, y: 300, inputs: 1, outputs: 2, header: 'Event Bus', content: 'Kafka topic', nodeCss: STAGE_NODE_CSS('core') },
    { id: 5, x: 620, y: 100, inputs: 1, outputs: 1, header: 'Fraud Detection', content: 'Stream processor', nodeCss: STAGE_NODE_CSS('core') },
    { id: 6, x: 620, y: 500, inputs: 1, outputs: 1, header: 'Enrichment', content: 'Join & enrich', nodeCss: STAGE_NODE_CSS('core') },
    { id: 7, x: 900, y: 300, inputs: 2, outputs: 0, header: 'Dashboard', content: 'Real-time UI', nodeCss: STAGE_NODE_CSS('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 6, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 5, endNodeIndex: 7, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 2 },
  ],
  background: { type: 'grid' },
  nodeCss: STAGE_NODE_CSS('core'),
  headerCss: STAGE_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: STAGE_THEME,
};

// Pipeline CI/CD com lanes paralelas: lint abre duas suítes de teste que
// convergem no build; staging e produção fecham a linha. Mesma linguagem
// visual do recipe de eventos (borda pelo papel no fluxo).
const cicdConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 60, y: 220, inputs: 0, outputs: 1, header: 'Commit', content: 'git push', nodeCss: STAGE_NODE_CSS('source') },
    { id: 2, x: 300, y: 220, inputs: 1, outputs: 2, header: 'Lint & Types', content: 'CI job', nodeCss: STAGE_NODE_CSS('core') },
    { id: 3, x: 540, y: 100, inputs: 1, outputs: 1, header: 'Unit Tests', content: 'fast suite', nodeCss: STAGE_NODE_CSS('core') },
    { id: 4, x: 540, y: 340, inputs: 1, outputs: 1, header: 'Integration', content: 'test containers', nodeCss: STAGE_NODE_CSS('core') },
    { id: 5, x: 780, y: 220, inputs: 2, outputs: 1, header: 'Build & Push', content: 'Docker image', nodeCss: STAGE_NODE_CSS('core') },
    { id: 6, x: 1020, y: 220, inputs: 1, outputs: 1, header: 'Staging', content: 'canary deploy', nodeCss: STAGE_NODE_CSS('core') },
    { id: 7, x: 1260, y: 220, inputs: 1, outputs: 0, header: 'Production', content: 'blue/green', nodeCss: STAGE_NODE_CSS('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 2 },
    { startNodeIndex: 5, endNodeIndex: 6, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 1 },
  ],
  background: { type: 'grid' },
  nodeCss: STAGE_NODE_CSS('core'),
  headerCss: STAGE_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: STAGE_THEME,
};

const configs: Record<LiveDemoVariant, FlowChartConfig> = {
  tema: temaConfig,
  componentes: componentesConfig,
  aws: awsConfig,
  batch: batchConfig,
  microfrontends: microfrontendsConfig,
  streaming: streamingConfig,
  cicd: cicdConfig,
};

export default function LiveDemo({ variant }: { variant: LiveDemoVariant }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;

    // Import dinâmico: vanilla-flow registra os custom elements no carregamento
    // do módulo e toca em `customElements`, que não existe no Node durante o
    // SSG do Docusaurus. Carregar só dentro do effect mantém o build seguro.
    import('vanilla-flow').then((lib) => {
      if (disposed || !host) return;
      const { FlowChart, FlowControls, FlowMiniMap, FlowPanels, FlowNodeToolbar } = lib;

      const chart = new FlowChart(configs[variant]);
      host.appendChild(chart);

      // Os recipes novos ocupam mais largura que o container da doc — o
      // fitView depois do primeiro frame já mostra o diagrama inteiro.
      if (variant === 'streaming' || variant === 'cicd') {
        requestAnimationFrame(() => chart.fitView());
      }

      if (variant === 'componentes') {
        chart.wrapper.appendChild(new FlowControls({ orientation: 'vertical' }));
        chart.wrapper.appendChild(new FlowMiniMap());

        const panels = new FlowPanels();
        panels.setAttribute('position', 'top-right');
        chart.wrapper.appendChild(panels);

        const updatePanels = () => {
          const selection = chart.getSelection();
          panels.textContent =
            selection.nodes.length > 0
              ? `${selection.nodes.length} node(s) selecionado(s)`
              : 'selecione um node';
        };
        updatePanels();
        chart.addEventListener('selectionChange', updatePanels);

        const toolbar = new FlowNodeToolbar();
        toolbar.innerHTML =
          '<button data-action="duplicate">Duplicar</button>' +
          '<button data-action="remove">Remover</button>';
        toolbar.addEventListener('click', (event) => {
          const action = (event.target as HTMLElement).closest('button')?.dataset.action;
          const selection = chart.getSelection().nodes;
          if (!action || selection.length === 0) return;
          if (action === 'remove') {
            chart.deleteSelection();
            return;
          }
          selection.forEach((node) => {
            chart.addNode({
              ...node.props,
              id: Date.now() + Math.floor(Math.random() * 1e6),
              x: node.props.x + 40,
              y: node.props.y + 40,
            });
          });
        });
        chart.wrapper.appendChild(toolbar);
        return;
      }

      if (variant === 'aws') {
        // onNodeClick dispara no clique duplo (ver docs/callbacks.md)
        const panels = new FlowPanels();
        panels.setAttribute('position', 'top-right');
        chart.wrapper.appendChild(panels);
        panels.textContent = 'clique duplo em um node para ver os dados';

        chart.onNodeClick = (node: NodeComponent) => {
          const label = node.props.header ?? String(node.props.content ?? '').replace(/<[^>]+>/g, '').trim();
          const keys = Object.keys(node.props.data ?? {});
          panels.textContent = `${label}${keys.length ? ` · ${keys.join(', ')}` : ''}`;
        };
      }
    });

    return () => {
      disposed = true;
      host.innerHTML = '';
    };
  }, [variant]);

  return <div ref={hostRef} className="vf-demo" aria-label="Diagrama de exemplo interativo" />;
}