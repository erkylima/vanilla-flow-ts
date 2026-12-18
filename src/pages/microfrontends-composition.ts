import { FlowChart, FlowChartConfig } from 'vanilla-flow';
import { styleAwsNode } from '../utils/node-factory';
import { NodeProps } from '../interfaces/node-props';

export class MicrofrontendsPage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="page-head">
        <h1>Composição de Micro Frontends</h1>
        <p class="lede">Um shell na frente de um API Gateway roteia para serviços independentes, cada um servindo seu próprio frontend.</p>
      </div>
      <div class="frame demo-board" id="chart-host"></div>
    `;

    const baseNodes: NodeProps[] = [
      { id: 1, x: 100, y: 200, inputs: 0, outputs: 2, header: 'API Gateway', content: 'AWS API Gateway' },
      { id: 2, x: 300, y: 100, inputs: 1, outputs: 1, header: 'Products Service', content: 'AWS Lambda' },
      { id: 3, x: 300, y: 300, inputs: 1, outputs: 1, header: 'Cart Service', content: 'AWS Lambda' },
      { id: 4, x: 500, y: 100, inputs: 1, outputs: 0, header: 'Product UI', content: 'Microfrontend A (S3/CloudFront)' },
      { id: 5, x: 500, y: 300, inputs: 1, outputs: 0, header: 'Cart UI', content: 'Microfrontend B (S3/CloudFront)' }
    ];

    const nodesConfig = baseNodes.map(styleAwsNode);

    const edgesConfig = [
      { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
      { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 2, inputTarget: 1 },
      { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
      { startNodeIndex: 3, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 }
    ];

    const config: FlowChartConfig = {
      nodes: nodesConfig,
      edges: edgesConfig,
      nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
      headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;'
    };

    const chart = new FlowChart(config);
    (this.querySelector('#chart-host') as HTMLElement).appendChild(chart);
  }
}

customElements.define('microfrontends-page', MicrofrontendsPage);
