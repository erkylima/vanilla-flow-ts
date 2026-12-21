import { describe, it, expect, vi } from 'vitest';
import { FlowChart } from '../src/components/FlowChart/index';
import type { FlowChartConfig } from '../src/components/FlowChart/index';
import type { NodeComponent } from '../src/components/NodeComponent/index';

const nodes = [
    { id: 1, x: 200, y: 160, inputs: 0, outputs: 2 },
    { id: 2, x: 400, y: 260, inputs: 1, outputs: 1 },
];

const oneEdge: FlowChartConfig['edges'] = [
    { startNodeIndex: 1, endNodeIndex: 2, inputTarget: 1, outputTarget: 1 },
];

describe('FlowChart', () => {
    it('cria os nodes e o componente de arestas a partir da config', () => {
        const chart = new FlowChart({ nodes, edges: oneEdge });
        document.body.appendChild(chart);
        expect(chart.querySelectorAll('node-component')).toHaveLength(2);
        expect(chart.querySelector('edges-component')).not.toBeNull();
    });

    it('retorna a config passada via getConfig', () => {
        const config: FlowChartConfig = { nodes, edges: [] };
        const chart = new FlowChart(config);
        expect(chart.getConfig()).toBe(config);
    });

    it('dispara onNodeClick no duplo clique do node', () => {
        const onNodeClick = vi.fn();
        const chart = new FlowChart({ nodes, edges: [], onNodeClick });
        document.body.appendChild(chart);
        const firstNode = chart.querySelectorAll('node-component')[0];
        firstNode.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        expect(onNodeClick).toHaveBeenCalledTimes(1);
    });

    it('adiciona nodes dinamicamente', () => {
        const chart = new FlowChart({ nodes, edges: [] });
        document.body.appendChild(chart);
        chart.addNode({ id: 99, x: 10, y: 10, inputs: 0, outputs: 0 });
        expect(chart.querySelectorAll('node-component')).toHaveLength(3);
        expect(chart.getNodeElements()).toHaveLength(3);
    });

    it('cria uma aresta ao conectar saída em entrada', () => {
        const chart = new FlowChart({ nodes, edges: [] });
        document.body.appendChild(chart);
        const [nodeA, nodeB] = chart.getNodeElements() as NodeComponent[];
        chart.edgesComponent.startNewEdgeFromNode(nodeA, 0);
        chart.edgesComponent.endNewEdgeAtNode(nodeB, 0);
        expect(chart.getEdgeElements()).toHaveLength(1);
    });

    it('remove a aresta no duplo clique', () => {
        const chart = new FlowChart({ nodes, edges: oneEdge });
        document.body.appendChild(chart);
        expect(chart.getEdgeElements()).toHaveLength(1);
        chart.getEdgeElements()[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        expect(chart.getEdgeElements()).toHaveLength(0);
        expect(chart.getConfig().edges).toHaveLength(0);
    });
});
describe('FlowChart — arrow das edges', () => {
    it('edge com arrow: false é só a linha, sem marker no target', () => {
        const chart = new FlowChart({
            nodes,
            edges: [{ startNodeIndex: 1, endNodeIndex: 2, inputTarget: 1, outputTarget: 1, arrow: false }],
        });
        document.body.appendChild(chart);
        const container = chart.getEdgeElements()[0];
        expect(container.querySelector('path.edge')!.getAttribute('marker-end')).toBeNull();
    });

    it('edge com arrow (padrão) mantém a ponta de seta', () => {
        // oneEdge é esvaziado pelo teste de remoção (removeEdgeById muta
        // config.edges) — edge inline para o teste ser autocontido
        const chart = new FlowChart({
            nodes,
            edges: [{ startNodeIndex: 1, endNodeIndex: 2, inputTarget: 1, outputTarget: 1 }],
        });
        document.body.appendChild(chart);
        const container = chart.getEdgeElements()[0];
        expect(container.querySelector('path.edge')!.getAttribute('marker-end')).toBe('url(#arrow)');
    });

    it('addEdge propaga o arrow da definição', () => {
        const chart = new FlowChart({ nodes, edges: [] });
        document.body.appendChild(chart);
        const [nodeA, nodeB] = chart.getNodeElements() as NodeComponent[];
        const edge = chart.addEdge({ source: nodeA, target: nodeB, arrow: false })!;
        expect(edge.arrow).toBe(false);
        expect(chart.getEdgeElements()[0].querySelector('path.edge')!.getAttribute('marker-end')).toBeNull();
    });
});
