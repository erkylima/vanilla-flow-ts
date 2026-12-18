import { describe, it, expect } from 'vitest';
import { FlowChart } from '../src/components/FlowChart/index';
import type { NodeComponent } from '../src/components/NodeComponent/index';

const nodes = [
    { id: 1, x: 100, y: 100, inputs: 1, outputs: 2 },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1 },
    { id: 3, x: 500, y: 100, inputs: 1, outputs: 0 },
];

function createChart(configOverrides: Record<string, any> = {}): FlowChart {
    const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [], ...configOverrides });
    document.body.appendChild(chart);
    return chart;
}

function fakeRects(chart: FlowChart) {
    // jsdom não mede layout: stuba os rects em coordenadas do wrapper
    const sizes: Array<[number, number]> = [[0, 0], [200, 0], [400, 0]];
    chart.getNodeElements().forEach((el, i) => {
        const [left, top] = sizes[i] ?? [0, 0];
        el.getBoundingClientRect = () => ({ left, top, width: 100, height: 60 } as DOMRect);
    });
    const wrapper = chart.wrapper as HTMLElement;
    wrapper.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 600 } as DOMRect);
}

function mouse(type: 'mousedown' | 'mousemove' | 'mouseup', target: EventTarget, init: Partial<MouseEvent> = {}) {
    target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
}

describe('seleção de nodes', () => {
    it('mousedown em um node o seleciona sozinho', () => {
        const chart = createChart();
        const [node1] = chart.getNodeElements() as NodeComponent[];
        mouse('mousedown', node1);
        expect(chart.getSelection().nodes).toEqual([node1]);
        expect(node1.classList.contains('selected')).toBe(true);
    });

    it('shift+clique adiciona e remove da seleção', () => {
        const chart = createChart();
        const [node1, node2] = chart.getNodeElements() as NodeComponent[];
        mouse('mousedown', node1);
        mouse('mousedown', node2, { shiftKey: true });
        expect(chart.getSelection().nodes).toHaveLength(2);
        mouse('mousedown', node1, { shiftKey: true });
        expect(chart.getSelection().nodes).toEqual([node2]);
    });

    it('marquee seleciona nodes que intersecta', () => {
        const chart = createChart();
        fakeRects(chart);
        // nodes em x=0, 200, 400 — marquee de x=150 a x=450 pega os dois últimos
        mouse('mousedown', chart.wrapper, { button: 0, clientX: 150, clientY: 0 });
        mouse('mousemove', chart.wrapper, { clientX: 450, clientY: 200 });
        mouse('mouseup', window, { clientX: 450, clientY: 200 });
        const selected = chart.getSelection().nodes;
        expect(selected).toHaveLength(2);
        expect(selected.map(n => n.props.id)).toEqual([2, 3]);
    });

    it('o click disparado após o mouseup do marquee não apaga a seleção', () => {
        const chart = createChart();
        fakeRects(chart);
        mouse('mousedown', chart.wrapper, { button: 0, clientX: 150, clientY: 0 });
        mouse('mousemove', chart.wrapper, { clientX: 450, clientY: 200 });
        mouse('mouseup', window, { clientX: 450, clientY: 200 });
        // no navegador, o clique pós-soltura borbulha até o document
        document.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const selected = chart.getSelection().nodes;
        expect(selected).toHaveLength(2);
        expect(selected.every(n => n.classList.contains('selected'))).toBe(true);
    });

    it('clique simples em área vazia limpa a seleção', () => {
        const chart = createChart();
        fakeRects(chart);
        mouse('mousedown', chart.getNodeElements()[0] as NodeComponent);
        expect(chart.getSelection().nodes).toHaveLength(1);
        mouse('mousedown', chart.wrapper, { button: 0, clientX: 900, clientY: 500 });
        mouse('mouseup', window, { clientX: 900, clientY: 500 });
        expect(chart.getSelection().nodes).toHaveLength(0);
    });

    it('escape limpa a seleção e ctrl+a seleciona tudo', () => {
        const chart = createChart();
        chart.selectNodes(chart.getNodeElements() as NodeComponent[]);
        expect(chart.getSelection().nodes).toHaveLength(3);
        chart.wrapper.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(chart.getSelection().nodes).toHaveLength(0);
        chart.wrapper.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true, bubbles: true }));
        expect(chart.getSelection().nodes).toHaveLength(3);
        expect(chart.getSelection().edges).toHaveLength(0);
    });

    it('delete remove os nodes selecionados', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2 });
        chart.selectNodes([chart.getNode(1)!, chart.getNode(2)!]);
        chart.wrapper.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
        expect(chart.getNodes()).toHaveLength(1);
        expect(chart.getEdges()).toHaveLength(0);
    });
});

describe('drag', () => {
    it('arrastar node selecionado move o grupo', () => {
        const chart = createChart();
        const [node1, node2] = chart.getNodeElements() as NodeComponent[];
        chart.selectNodes([node1, node2]);
        mouse('mousedown', node1, { clientX: 0, clientY: 0 });
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 50, clientY: 30 }));
        window.dispatchEvent(new MouseEvent('mouseup', {}));
        expect(node1.props.x).toBe(150);
        expect(node1.props.y).toBe(130);
        expect(node2.props.x).toBe(350);
        expect(node2.props.y).toBe(130);
    });

    it('snap-to-grid arredonda a posição do drag', () => {
        const chart = createChart({ snapToGrid: true, snapGrid: [50, 50] });
        const [node1] = chart.getNodeElements() as NodeComponent[];
        mouse('mousedown', node1, { clientX: 0, clientY: 0 });
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 237, clientY: 0 }));
        window.dispatchEvent(new MouseEvent('mouseup', {}));
        expect(node1.props.x).toBe(350); // 100+237=337 → snap 350
        expect(node1.props.x % 50).toBe(0);
    });
});

describe('conexão: validação e reconexão', () => {
    it('validateConnection rejeita adições programáticas e por drag', () => {
        const chart = createChart({ validateConnection: () => false });
        expect(chart.addEdge({ source: 1, target: 2 })).toBeUndefined();

        const [node1, node2] = chart.getNodeElements() as NodeComponent[];
        chart.edgesComponent.startNewEdgeFromNode(node1, 0);
        chart.edgesComponent.endNewEdgeAtNode(node2, 0);
        window.dispatchEvent(new MouseEvent('mouseup', {}));
        expect(chart.getEdges()).toHaveLength(0);
    });

    it('arrastar de uma porta já conectada reconecta a aresta', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2 });
        const [node1, , node3] = chart.getNodeElements() as NodeComponent[];

        chart.edgesComponent.startNewEdgeFromNode(node1, 0);
        chart.edgesComponent.endNewEdgeAtNode(node3, 0);
        window.dispatchEvent(new MouseEvent('mouseup', {}));

        const edges = chart.getEdges();
        expect(edges).toHaveLength(1);
        expect(edges[0].endNode).toBe(node3);
        expect(edges[0].inputTarget).toBe(0);
    });

    it('soltar no vazio restaura a aresta original', () => {
        const chart = createChart();
        const edge = chart.addEdge({ source: 1, target: 2 })!;
        const [node1] = chart.getNodeElements() as NodeComponent[];

        chart.edgesComponent.startNewEdgeFromNode(node1, 0);
        window.dispatchEvent(new MouseEvent('mouseup', {}));

        expect(chart.getEdges()).toHaveLength(1);
        expect(chart.getEdges()[0].endNode).toBe(edge.endNode);
    });

    it('reconexão dispara evento reconnect', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2 });
        const events: string[] = [];
        chart.addEventListener('reconnect', () => events.push('reconnect'));
        const [node1, , node3] = chart.getNodeElements() as NodeComponent[];
        chart.edgesComponent.startNewEdgeFromNode(node1, 0);
        chart.edgesComponent.endNewEdgeAtNode(node3, 0);
        window.dispatchEvent(new MouseEvent('mouseup', {}));
        expect(events).toEqual(['reconnect']);
    });
});

describe('labels e redimensionamento', () => {
    it('label da aresta é renderizada como texto no SVG', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2, label: 'hello' });
        const text = chart.getEdgeElements()[0]?.querySelector('text.edge-label');
        expect(text?.textContent).toBe('hello');
    });

    it('resizer enlarges o node', () => {
        const chart = createChart();
        const [node1] = chart.getNodeElements() as NodeComponent[];
        const resizer = (node1 as any).shadowRoot.querySelector('.resizer') as HTMLElement;
        // jsdom não propaga eventos do shadow root para fora: dispara no host com target forjado
        const down = new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: 0, clientY: 0 });
        Object.defineProperty(down, 'target', { value: resizer });
        node1.dispatchEvent(down);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 60, clientY: 40 }));
        window.dispatchEvent(new MouseEvent('mouseup', {}));
        expect(node1.props.width).toBe(160); // 100 fallback + 60
        expect(node1.props.height).toBe(80); // 40 fallback + 40
    });
});

describe('pinch zoom', () => {
    const chart = createChart();
    const chartWrapper = chart.wrapper;

    it('dois dedos afastam aumentam o zoom', () => {
        const start = new Event('touchstart', { bubbles: true, cancelable: true }) as any;
        Object.defineProperty(start, 'touches', { value: [{ clientX: 0, clientY: 0 }, { clientX: 100, clientY: 0 }] });
        chartWrapper.dispatchEvent(start);

        const move = new Event('touchmove', { bubbles: true, cancelable: true }) as any;
        Object.defineProperty(move, 'touches', { value: [{ clientX: 0, clientY: 0 }, { clientX: 200, clientY: 0 }] });
        chartWrapper.dispatchEvent(move);

        expect(chart.getViewport().zoom).toBeCloseTo(2);
    });

    it('dois dedos aproximam diminuem o zoom', () => {
        chart.setViewport({ zoom: 2 });
        const start = new Event('touchstart', { bubbles: true, cancelable: true }) as any;
        Object.defineProperty(start, 'touches', { value: [{ clientX: 0, clientY: 0 }, { clientX: 200, clientY: 0 }] });
        chartWrapper.dispatchEvent(start);

        const move = new Event('touchmove', { bubbles: true, cancelable: true }) as any;
        Object.defineProperty(move, 'touches', { value: [{ clientX: 0, clientY: 0 }, { clientX: 100, clientY: 0 }] });
        chartWrapper.dispatchEvent(move);

        expect(chart.getViewport().zoom).toBeCloseTo(1);
    });
});