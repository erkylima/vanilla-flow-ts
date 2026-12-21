import { useEffect, useRef } from 'react';
import { translate } from '@docusaurus/Translate';
import type { FlowChartConfig, NodeComponent } from 'vanilla-flow';

export type LiveDemoVariant = 'tema' | 'componentes' | 'aws' | 'batch' | 'microfrontends' | 'streaming' | 'cicd' | 'ports' | 'deploy' | 'edges';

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

// A história dos dados do recipe AWS: cada node tem seus próprios dados —
// um const com os seus valores, sem share por spread. Um punhado de chaves
// trafega pela cadeia (`flowingKeys`): cada node herda o valor mais recente
// do upstream para essas chaves, dinamicamente recalculado a cada edição.
// Os demais campos (auth, route, status…) pertencem só ao seu node —
// editar um campo próprio muda apenas aquele node.
const flowingKeys = ['user', 'trace_id', 'token'];
const nodeOwnData: Array<Record<string, unknown>> = [
  { user: 'erky', trace_id: 'a1b2c3' }, // React App — emissor do payload
  { auth: true, route: '/orders' }, // API Gateway
  { token: 'jwt.eyJhbGciOiJIUzI1NiIsInR5cCI6' }, // Cognito
  { status: 200, ms: 42 }, // Lambda
  { table: 'orders', stored: true }, // DynamoDB
];

const awsIcon = (file: string, label: string) =>
  `<div style="display: flex; flex-direction: column; align-items: center;"><img src="/img/${file}" height="50" alt="${label}"/><span>${label}</span></div>`;

const temaConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 1, header: 'Webhook', content: 'Incoming events', nodeCss: STAGE_NODE_CSS('source') },
    { id: 2, x: 260, y: 160, inputs: 1, outputs: 2, header: 'Router', content: 'Split the workflow', nodeCss: STAGE_NODE_CSS('core') },
    { id: 3, x: 480, y: 60, inputs: 1, outputs: 1, header: 'Validate', content: 'Check the payload', nodeCss: STAGE_NODE_CSS('core') },
    { id: 4, x: 480, y: 260, inputs: 1, outputs: 1, header: 'Enrich', content: 'Add context', nodeCss: STAGE_NODE_CSS('core') },
    { id: 5, x: 700, y: 160, inputs: 2, outputs: 0, header: 'Store', content: 'Save the result', nodeCss: STAGE_NODE_CSS('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, label: 'event', animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, label: 'validate', animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 2, inputTarget: 1, label: 'enrich', animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, label: 'verified', animation: 'ants' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 2, label: 'context', animation: 'ants' },
  ],
  background: 'grid',
  headerCss: AWS_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: CHART_THEME,
};

const componentesConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 140, inputs: 0, outputs: 1, header: 'Webhook', content: 'API Gateway' },
    { id: 2, x: 280, y: 60, inputs: 1, outputs: 1, header: 'Fila', content: 'SQS' },
    { id: 3, x: 280, y: 240, inputs: 1, outputs: 1, header: 'Job', content: 'Lambda' },
    { id: 4, x: 520, y: 150, inputs: 1, outputs: 0, header: 'Banco', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
  ],
  background: 'grid',
  nodeCss: AWS_NODE_CSS,
  headerCss: AWS_HEADER_CSS,
  theme: CHART_THEME,
};

// Arquitetura de microsserviços AWS — o `data` de cada node é o seu const
// próprio; as chaves em `flowingKeys` são herdadas dinamicamente do upstream
// (ver o engine no effect abaixo).
const awsConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, content: awsIcon('aws-cloudfront-icon.jpeg', 'Aplicação React'), data: nodeOwnData[0] },
    { id: 2, x: 300, y: 200, inputs: 1, outputs: 1, content: awsIcon('aws-api-gateway-icon.png', 'AWS API Gateway'), data: nodeOwnData[1] },
    { id: 3, x: 500, y: 150, inputs: 1, outputs: 1, content: awsIcon('aws-cognito-icon.png', 'Amazon Cognito'), data: nodeOwnData[2] },
    { id: 4, x: 700, y: 250, inputs: 1, outputs: 1, content: awsIcon('aws-lambda-icon.png', 'Amazon Lambda'), data: nodeOwnData[3] },
    { id: 5, x: 950, y: 200, inputs: 1, outputs: 0, content: awsIcon('aws-dynamodb-icon.png', 'Amazon DynamoDB'), data: nodeOwnData[4] },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'packet' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'packet' },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'packet' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animation: 'packet' },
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
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animation: 'ants' },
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
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animation: 'ants' },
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
    { startNodeIndex: 1, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 4, endNodeIndex: 6, outputTarget: 2, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 5, endNodeIndex: 7, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 2, animation: 'ants' },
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
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 2, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 2, animation: 'ants' },
    { startNodeIndex: 5, endNodeIndex: 6, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 6, endNodeIndex: 7, outputTarget: 1, inputTarget: 1, animation: 'ants' },
  ],
  background: { type: 'grid' },
  nodeCss: STAGE_NODE_CSS('core'),
  headerCss: STAGE_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: STAGE_THEME,
};

// Ícones do demo de ports — SVG inline (sem dependência externa), traço de
// ícone de interface (zap e database): o renderPort devolve esta string e a
// lib mede o elemento para ancorar as edges. O ícone representa o papel do
// serviço no cenário — o output do API Gateway carrega o zap (endpoint HTTP
// que emite) e o input do DynamoDB carrega o cylinder (grava no banco).
const boltIcon = () =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--vf-demo-accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>`;

const dbIcon = () =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--vf-demo-ink)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 5v14c0 1.66-4 3-9 3s-9-1.34-9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>`;

// Cenário real de ports customizados — API Gateway emite para o Worker e o
// Worker grava no DynamoDB: os ports do emissor e do receptor viram ícones
// do papel de cada serviço (renderPort), o Worker fica com os ports padrão
// coloridos (inputCss/outputCss) e uma edge com arrow: false vira só a
// linha. Todos os nodes horizontais e no mesmo y: o fluxo lê direto da
// esquerda para a direita.
const portsConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 2, header: 'API Gateway', content: 'REST endpoints', nodeCss: STAGE_NODE_CSS('source'), renderPort: boltIcon },
    { id: 2, x: 340, y: 160, inputs: 2, outputs: 1, header: 'Worker', content: 'Processes events', nodeCss: STAGE_NODE_CSS('core'), inputCss: 'background-color: var(--vf-demo-accent);', outputCss: 'background-color: var(--vf-demo-role-sink); width: 16px; height: 16px;' },
    { id: 3, x: 640, y: 160, inputs: 1, outputs: 0, header: 'DynamoDB', content: 'Stores orders', nodeCss: STAGE_NODE_CSS('sink'), renderPort: dbIcon },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, arrow: false },
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 2, inputTarget: 2 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, arrow: false },
  ],
  background: 'grid',
  headerCss: AWS_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: CHART_THEME,
};

// Pipeline de deployment 100% vertical — o workflow desce de cima para
// baixo: cada node emite para o de baixo e os ports seguem a orientação
// vertical (inputs no topo, outputs na base).
const deployConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 220, y: 20, inputs: 0, outputs: 1, header: 'Commit', content: 'git push', orientation: 'vertical', nodeCss: STAGE_NODE_CSS('source') },
    { id: 2, x: 220, y: 200, inputs: 1, outputs: 1, header: 'Build', content: 'Docker image', orientation: 'vertical', nodeCss: STAGE_NODE_CSS('core') },
    { id: 3, x: 220, y: 380, inputs: 1, outputs: 1, header: 'Test', content: 'fast + integration', orientation: 'vertical', nodeCss: STAGE_NODE_CSS('core') },
    { id: 4, x: 220, y: 560, inputs: 1, outputs: 1, header: 'Staging', content: 'canary deploy', orientation: 'vertical', nodeCss: STAGE_NODE_CSS('core') },
    { id: 5, x: 220, y: 740, inputs: 1, outputs: 0, header: 'Production', content: 'blue/green', orientation: 'vertical', nodeCss: STAGE_NODE_CSS('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1, animation: 'ants' },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1, animation: 'ants' },
  ],
  background: { type: 'grid' },
  headerCss: STAGE_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: STAGE_THEME,
};

// Demo de edges — ports padrão e o par paralelo que mostra o contraste:
// uma edge com seta (padrão) e uma edge que é só a linha (arrow: false).
const edgesDemoConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 150, inputs: 0, outputs: 2, header: 'Producer', content: 'Two streams', nodeCss: STAGE_NODE_CSS('source') },
    { id: 2, x: 320, y: 120, inputs: 2, outputs: 1, header: 'Worker', content: 'Merges both', nodeCss: STAGE_NODE_CSS('core') },
    { id: 3, x: 600, y: 150, inputs: 1, outputs: 0, header: 'Store', content: 'Persists', nodeCss: STAGE_NODE_CSS('sink') },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1, arrow: false },
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 2, inputTarget: 2 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
  background: 'grid',
  headerCss: AWS_HEADER_CSS,
  contentCss: STAGE_CONTENT_CSS,
  theme: CHART_THEME,
};

const configs: Record<LiveDemoVariant, FlowChartConfig> = {
  tema: temaConfig,
  componentes: componentesConfig,
  aws: awsConfig,
  batch: batchConfig,
  microfrontends: microfrontendsConfig,
  streaming: streamingConfig,
  cicd: cicdConfig,
  ports: portsConfig,
  deploy: deployConfig,
  edges: edgesDemoConfig,
};

export default function LiveDemo({ variant }: { variant: LiveDemoVariant }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;
    let cycleTimer: number | undefined;
    let fitFrame: number | undefined;

    // Import dinâmico: vanilla-flow registra os custom elements no carregamento
    // do módulo e toca em `customElements`, que não existe no Node durante o
    // SSG do Docusaurus. Carregar só dentro do effect mantém o build seguro.
    import('vanilla-flow').then((lib) => {
      if (disposed || !host) return;
      const { FlowChart, FlowControls, FlowMiniMap, FlowPanels, FlowNodeToolbar } = lib;

      const chart = new FlowChart(variant === 'tema' ? structuredClone(temaConfig) : configs[variant]);
      host.appendChild(chart);

      // Os recipes novos ocupam mais largura que o container da doc — o
      // fitView depois do primeiro frame já mostra o diagrama inteiro.
      if (variant === 'tema' || variant === 'streaming' || variant === 'cicd' || variant === 'ports' || variant === 'deploy' || variant === 'edges') {
        fitFrame = requestAnimationFrame(() => chart.fitView(variant === 'tema' ? { padding: 48, maxZoom: 1 } : undefined));
      }

      if (variant === 'tema' || variant === 'componentes') {
        chart.wrapper.appendChild(new FlowControls({ orientation: 'vertical' }));
        chart.wrapper.appendChild(variant === 'tema' ? new FlowMiniMap({ width: 150, height: 100 }) : new FlowMiniMap());

        const panels = new FlowPanels();
        panels.setAttribute('position', 'top-right');
        chart.wrapper.appendChild(panels);

        const updatePanels = () => {
          const selection = chart.getSelection();
          panels.textContent = variant === 'tema'
            ? selection.nodes.length > 0
              ? translate({ id: 'demo.selection', message: '{count} selected' }, { count: selection.nodes.length })
              : translate({ id: 'demo.selectNode', message: 'Select a node to edit' })
            : selection.nodes.length > 0
              ? `${selection.nodes.length} node(s) selecionado(s)`
              : 'selecione um node';
        };
        updatePanels();
        chart.addEventListener('selectionChange', updatePanels);

        const toolbar = new FlowNodeToolbar();
        const duplicate = document.createElement('button');
        duplicate.dataset.action = 'duplicate';
        duplicate.textContent = variant === 'tema' ? translate({ id: 'demo.duplicate', message: 'Duplicate' }) : 'Duplicar';
        const remove = document.createElement('button');
        remove.dataset.action = 'remove';
        remove.textContent = variant === 'tema' ? translate({ id: 'demo.remove', message: 'Remove' }) : 'Remover';
        toolbar.append(duplicate, remove);
        if (variant === 'tema') {
          toolbar.addEventListener('mousedown', (event) => event.stopPropagation());
          toolbar.addEventListener('touchstart', (event) => event.stopPropagation());
        }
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
        // Card do canto superior direito percorre os dados de cada serviço.
        const panels = new FlowPanels();
        panels.setAttribute('position', 'top-right');
        chart.wrapper.appendChild(panels);

        const chain = chart.getNodeElements() as NodeComponent[];
        const labelOf = (node: NodeComponent) =>
          node.props.header ?? String(node.props.content ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const render = (index: number) => {
          const node = chain[((index % chain.length) + chain.length) % chain.length];
          const data = node.getData();
          panels.textContent = data
            ? `${labelOf(node)} · ${Object.entries(data).map(([key, value]) => `${key}: ${String(value)}`).join(' · ')}`
            : labelOf(node);
        };

        // Hand-over de dados: cada node tem seu const próprio e as chaves
        // em `flowingKeys` (user, trace_id, token) são herdadas do upstream
        // mais próximo que as possui — recalculadas dinamicamente a cada
        // edição. Editar um campo próprio muda só o node; editar um valor
        // herdado cria um override no node editado (a herança recalcula nos
        // seguintes). A sidebar (duplo clique) mostra o payload efetivo em
        // campos editáveis; "Salvar" (ou trocar/fechar a sidebar) consolida
        // os pendentes lidos do DOM no momento.
        const sidebar = document.createElement('aside');
        sidebar.className = 'vf-data-sidebar';
        sidebar.hidden = true;
        host.appendChild(sidebar);

        let sidebarNode: NodeComponent | null = null;

        // Overrides por node: nascem ao editar um valor que não pertence ao
        // seu const (campo de herança ou alheio àquele node).
        const overrides: Array<Record<string, unknown>> = nodeOwnData.map(() => ({}));

        // Payload efetivo de cada node: as chaves em `flowingKeys` herdam o
        // valor mais recente do upstream (walk do índice atual para o 0 —
        // dinâmico, recalculado a cada mudança), e os campos próprios +
        // overrides do node são sobrepostos ao final.
        const effectiveData = (): Record<string, unknown>[] => {
          const source = nodeOwnData.map((own, i) => ({ ...own, ...overrides[i] }));
          return source.map((_, i) => {
            const merged: Record<string, unknown> = {};
            for (const key of flowingKeys) {
              for (let j = i; j >= 0; j -= 1) {
                if (Object.prototype.hasOwnProperty.call(source[j], key)) {
                  merged[key] = source[j][key];
                  break;
                }
              }
            }
            return { ...merged, ...source[i] };
          });
        };

        const syncData = () => {
          const effective = effectiveData();
          chain.forEach((node, i) => node.setData(effective[i]));
          return effective;
        };

        // Roteia a edição: campo do const próprio do node → muda só ele
        // (herdado adiante se a chave trafega); valor herdado ou alheio →
        // override no node editado. Depois recalcula e sincroniza tudo.
        const applyEdit = (index: number, key: string, value: string) => {
          if (Object.prototype.hasOwnProperty.call(nodeOwnData[index], key)) {
            nodeOwnData[index][key] = value;
          } else {
            overrides[index][key] = value;
          }
          syncData();
          render(index); // o card já mostra o novo payload do node
        };

        // O DOM é a fonte de verdade: lê o valor vivo de cada campo da
        // sidebar aberta (mesmo sem blur/change) e grava.
        const flushSidebarEdits = () => {
          const node = sidebarNode;
          if (!node) return;
          const index = chain.indexOf(node);
          sidebar.querySelectorAll('.vf-data-sidebar-row').forEach((row) => {
            const key = row.getAttribute('data-key');
            const input = row.querySelector('input');
            if (key && input) applyEdit(index, key, input.value);
          });
        };

        const openSidebar = (node: NodeComponent) => {
          flushSidebarEdits(); // grava o que ficou pendente no node anterior
          sidebarNode = node;
          sidebar.innerHTML = '';

          const header = document.createElement('div');
          header.className = 'vf-data-sidebar-header';
          const title = document.createElement('span');
          title.className = 'vf-data-sidebar-title';
          title.textContent = labelOf(node);
          const save = document.createElement('button');
          save.type = 'button';
          save.className = 'vf-data-sidebar-save';
          save.textContent = 'Salvar';
          const close = document.createElement('button');
          close.type = 'button';
          close.className = 'vf-data-sidebar-close';
          close.textContent = '×';
          close.setAttribute('aria-label', 'Fechar sidebar de dados');
          close.addEventListener('click', () => {
            flushSidebarEdits();
            sidebarNode = null;
            sidebar.hidden = true;
          });
          header.appendChild(title);
          header.appendChild(save);
          header.appendChild(close);
          sidebar.appendChild(header);

          const data = node.getData();
          if (data) {
            for (const [key, value] of Object.entries(data)) {
              const row = document.createElement('label');
              row.className = 'vf-data-sidebar-row';
              row.dataset.key = key;
              const keyEl = document.createElement('span');
              keyEl.className = 'vf-data-sidebar-key';
              keyEl.textContent = key;
              const input = document.createElement('input');
              input.type = 'text';
              input.value = String(value);
              row.appendChild(keyEl);
              row.appendChild(input);
              sidebar.appendChild(row);
            }
          } else {
            const empty = document.createElement('div');
            empty.className = 'vf-data-sidebar-empty';
            empty.textContent = 'este node não tem dados';
            sidebar.appendChild(empty);
          }

          const status = document.createElement('div');
          status.className = 'vf-data-sidebar-status';
          sidebar.appendChild(status);
          save.addEventListener('click', () => {
            flushSidebarEdits();
            status.textContent = 'dados gravados na cadeia';
          });

          sidebar.hidden = false;
        };

        syncData(); // nodes começam com o payload efetivo (herança já aplicada)
        let hop = -1;
        cycleTimer = window.setInterval(() => {
          hop += 1;
          render(hop);
        }, 3200);
        render(0);

        // onNodeClick dispara no clique duplo (ver docs/callbacks.md)
        chart.onNodeClick = (node: NodeComponent) => {
          hop = chain.indexOf(node);
          render(hop);
          openSidebar(node);
        };
      }
    });

    return () => {
      disposed = true;
      if (cycleTimer !== undefined) window.clearInterval(cycleTimer);
      if (fitFrame !== undefined) window.cancelAnimationFrame(fitFrame);
      host.innerHTML = '';
    };
  }, [variant]);

  return <div ref={hostRef} className={variant === 'tema' ? 'vf-demo vf-demo-showcase' : 'vf-demo'} aria-label={variant === 'tema'
    ? translate({ id: 'demo.label', message: 'Interactive workflow diagram' })
    : 'Diagrama de exemplo interativo'} />;
}