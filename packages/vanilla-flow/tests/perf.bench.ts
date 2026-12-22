import { bench, describe } from 'vitest';
import { FlowChart } from '../src/components/FlowChart/index';
import type { NodeComponent } from '../src/components/NodeComponent/index';

const NODE_COUNT = 40;
const TIME = 1000;

function buildChart(): FlowChart {
    const nodes = Array.from({ length: NODE_COUNT }, (_, i) => ({
        id: i + 1,
        x: (i % 8) * 160,
        y: Math.floor(i / 8) * 140,
        inputs: i > 0 ? 1 : 0,
        outputs: 1,
    }));
    const chart = new FlowChart({ nodes, edges: [] });
    for (let i = 2; i <= NODE_COUNT; i++) chart.addEdge({ source: i - 1, target: i });
    Object.defineProperty(chart.wrapper, 'clientWidth', { value: 1200, configurable: true });
    Object.defineProperty(chart.wrapper, 'clientHeight', { value: 800, configurable: true });
    document.body.appendChild(chart);
    return chart;
}

describe('drag — updateNode em node com edges', () => {
    const chart = buildChart();
    const node = chart.getNode(20)!;
    const baseX = node.props.x;
    let dir = 1;
    let x = baseX;
    bench('mover 1px por atualização', () => {
        x += dir;
        if (x > baseX + 300 || x < baseX) dir = -dir;
        chart.updateNode(20, { x, y: baseX === node.props.x ? node.props.y : 200 });
    }, { time: TIME });
});

describe('pan — setViewport com coordenadas novas', () => {
    const chart = buildChart();
    let n = 0;
    bench('pan de 3px por evento', () => {
        n += 3;
        chart.setViewport({ x: n % 600, y: 0, zoom: 1 });
    }, { time: TIME });
});

describe('zoom — zoomTo alternado', () => {
    const chart = buildChart();
    let z = 1;
    bench('alternar zoom 1 ↔ 1.4', () => {
        z = z === 1 ? 1.4 : 1;
        chart.zoomTo(z);
    }, { time: TIME });
});

describe('eventos redundantes — setViewport com os mesmos valores', () => {
    const chart = buildChart();
    chart.setViewport({ x: 100, y: 100, zoom: 1 });
    bench('repetir viewport idêntico', () => {
        chart.setViewport({ x: 100, y: 100, zoom: 1 });
    }, { time: TIME });
});

describe('relayout — updateNode em todos os nodes', () => {
    const chart = buildChart();
    const all = chart.getNodes();
    let base = 0;
    bench('mover os 40 nodes', () => {
        base += 1;
        all.forEach((node, idx) => chart.updateNode(node, { x: 100 + idx * 5 + base, y: node.props.y }));
    }, { time: TIME });
});

describe('lote (API nova, quando disponível)', () => {
    const chart = buildChart() as FlowChart & {
        updateNodes?: (updates: Array<{ idOrElement: number; x?: number; y?: number }>) => number;
        batch?: (fn: () => void) => void;
    };
    const all = chart.getNodes();
    let base = 0;
    if (typeof chart.updateNodes === 'function') {
        bench('updateNodes — lote de 40 num só flush', () => {
            base += 1;
            chart.updateNodes!(all.map((node, idx) => ({ idOrElement: node.props.id ?? idx + 1, x: 100 + idx * 5 + base, y: node.props.y })));
        }, { time: TIME });
    }
    if (typeof chart.batch === 'function') {
        bench('chart.batch com 40 updateNode', () => {
            base += 1;
            chart.batch!(() => {
                all.forEach((node, idx) => chart.updateNode!(node, { x: 100 + idx * 5 + base, y: node.props.y }));
            });
        }, { time: TIME });
    }
});