import { FlowChart, FlowChartConfig } from 'vanilla-flow';
import { styleAwsNode } from '../utils/node-factory';
import { NodeProps } from '../interfaces/node-props';

export class BatchProcessingPage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="page-head">
        <h1>Processamento Batch com Workers</h1>
        <p class="lede">Um pipeline em lotes: dados caem no S3, o Glue transforma, o Batch processa em paralelo e o resultado vai para o Redshift.</p>
      </div>
      <div class="frame demo-board" id="chart-host"></div>
    `;

    const baseNodes: NodeProps[] = [
      { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Raw Data', content: 'Amazon S3 Bucket' },
      { id: 2, x: 300, y: 200, inputs: 1, outputs: 1, header: 'ETL Job', content: 'AWS Glue Job' },
      { id: 3, x: 500, y: 200, inputs: 1, outputs: 1, header: 'Batch Compute', content: 'AWS Batch' },
      { id: 4, x: 700, y: 200, inputs: 1, outputs: 1, header: 'Processed Data', content: 'Amazon S3 (Processed)' },
      { id: 5, x: 900, y: 200, inputs: 1, outputs: 0, header: '', content: 'Amazon Redshift' }
    ];

    const nodesConfig = baseNodes.map(styleAwsNode);

    const edgesConfig = [
      { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
      { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
      { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
      { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 }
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

customElements.define('batch-processing-page', BatchProcessingPage);
