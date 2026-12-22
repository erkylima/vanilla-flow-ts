import { describe, it, expect, vi } from 'vitest';
import { FlowChart } from '../src/components/FlowChart/index';
import type { NodeComponent } from '../src/components/NodeComponent/index';

const nodes = [
    { id: 1, x: 200, y: 160, inputs: 0, outputs: 2 },
    { id: 2, x: 400, y: 260, inputs: 1, outputs: 1 },
    { id: 3, x: 600, y: 160, inputs: 1, outputs: 0 },
];

function createChart(): FlowChart {
    const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [] });
    document.body.appendChild(chart);
    return chart;
}

function mockWrapperSize(chart: FlowChart, width: number, height: number) {
    Object.defineProperty(chart.wrapper, 'clientWidth', { value: width, configurable: true });
    Object.defineProperty(chart.wrapper, 'clientHeight', { value: height, configurable: true });
}

describe('API imperativa — nodes', () => {
    it('getNodes e getNode resolvem por id, elemento e número', () => {
        const chart = createChart();
        expect(chart.getNodes()).toHaveLength(3);
        expect(chart.getNode(2)).toBe(chart.getNode(2));
        expect(chart.getNode('1')).toBe(chart.getNode(1));
        expect(chart.getNode(chart.getNodeElements()[2] as NodeComponent)).toBeDefined();
        expect(chart.getNode(999)).toBeUndefined();
    });

    it('addNodes adiciona múltiplos nodes', () => {
        const chart = createChart();
        chart.addNodes([
            { id: 10, x: 10, y: 10, inputs: 0, outputs: 0 },
            { id: 11, x: 20, y: 20, inputs: 0, outputs: 0 }
        ]);
        expect(chart.getNodes()).toHaveLength(5);
        expect(chart.getNode(11)).toBeDefined();
    });

    it('updateNode move o node e mantém as props', () => {
        const chart = createChart();
        chart.updateNode(1, { x: 500, y: 600 });
        const node = chart.getNode(1)!;
        expect(node.props.x).toBe(500);
        expect(node.style.transform).toBe('translate(500px, 600px)');
    });

    it('updateNode com id inexistente retorna false', () => {
        const chart = createChart();
        expect(chart.updateNode(999, { x: 0, y: 0 })).toBe(false);
    });

    it('deleteNode remove o node e as arestas conectadas', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2 });
        chart.addEdge({ source: 2, target: 3 });
        expect(chart.getEdges()).toHaveLength(2);

        expect(chart.deleteNode(2)).toBe(true);
        expect(chart.getNodes()).toHaveLength(2);
        expect(chart.getEdges()).toHaveLength(0);
        expect(chart.deleteNode(2)).toBe(false);
    });
});

describe('API imperativa — edges', () => {
    it('addEdge cria aresta entre nodes por id', () => {
        const chart = createChart();
        const edge = chart.addEdge({ source: 1, target: 2, type: 'smoothstep' });
        expect(edge).toBeDefined();
        expect(edge!.id).toBe('1-0-2-0');
        expect(edge!.type).toBe('smoothstep');
        expect(chart.getEdges()).toHaveLength(1);
        expect(chart.getEdge('1-0-2-0')).toBe(edge);
    });

    it('addEdge rejeita handle fora do range e self-loop', () => {
        const chart = createChart();
        expect(chart.addEdge({ source: 1, target: 2, sourceHandle: 5 })).toBeUndefined();
        expect(chart.addEdge({ source: 1, target: 1 })).toBeUndefined();
        expect(chart.getEdges()).toHaveLength(0);
    });

    it('addEdge é idempotente para a mesma conexão', () => {
        const chart = createChart();
        const first = chart.addEdge({ source: 1, target: 2 });
        const second = chart.addEdge({ source: 1, target: 2 });
        expect(second).toBe(first);
        expect(chart.getEdges()).toHaveLength(1);
    });

    it('deleteEdge e deleteEdges removem arestas', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2 });
        chart.addEdge({ source: 2, target: 3 });
        expect(chart.deleteEdge('1-0-2-0')).toBe(true);
        expect(chart.deleteEdges(['2-0-3-0', 'inexistente'])).toBe(1);
        expect(chart.getEdges()).toHaveLength(0);
    });

    it('não anima arestas de configurações antigas com animate', () => {
        const requestFrame = vi.spyOn(window, 'requestAnimationFrame');
        const chart = new FlowChart({
            nodes: JSON.parse(JSON.stringify(nodes)),
            edges: JSON.parse('[{"startNodeIndex":1,"endNodeIndex":2,"outputTarget":1,"inputTarget":1,"animate":true}]'),
        });
        try {
            document.body.appendChild(chart);
            expect(chart.getEdges()).toHaveLength(1);
            expect(chart.querySelector('.edge-packet')).toBeNull();
            expect(requestFrame).not.toHaveBeenCalled();
        } finally {
            chart.remove();
            requestFrame.mockRestore();
        }
    });

    it('animation packet cria as bolinhas e liga o loop', () => {
        const requestFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
        const chart = new FlowChart({
            nodes: JSON.parse(JSON.stringify(nodes)),
            edges: JSON.parse('[{"startNodeIndex":1,"endNodeIndex":2,"outputTarget":1,"inputTarget":1,"animation":"packet"}]'),
        });
        try {
            document.body.appendChild(chart);
            // as animações só ligam depois que o board estabiliza; o viewportChange
            // (disparado pelo fitView ao aplicar o transform do board) é o sinal disso
            chart.dispatchEvent(new CustomEvent('viewportChange', { bubbles: true, composed: true }));
            expect(chart.edgesComponent.querySelectorAll('.edge-packet')).toHaveLength(2);
            expect(requestFrame).toHaveBeenCalled();
        } finally {
            chart.remove();
            requestFrame.mockRestore();
        }
    });

    it('animation ants marca o path com o tracejado marchando', () => {
        const chart = createChart();
        const edge = chart.addEdge({ source: 1, target: 2, animation: 'ants' });
        expect(edge?.animation).toBe('ants');
        expect(chart.edgesComponent.querySelector('.edge-ants')).not.toBeNull();
    });

    it('remover aresta com pacotes limpa os dots e desliga o loop', () => {
        const requestFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
        const cancelFrame = vi.spyOn(window, 'cancelAnimationFrame');
        const chart = new FlowChart({
            nodes: JSON.parse(JSON.stringify(nodes)),
            edges: JSON.parse('[{"startNodeIndex":1,"endNodeIndex":2,"outputTarget":1,"inputTarget":1,"animation":"packet"}]'),
        });
        try {
            document.body.appendChild(chart);
            // liga as animações via estabilização do board (viewportChange)
            chart.dispatchEvent(new CustomEvent('viewportChange', { bubbles: true, composed: true }));
            expect(chart.deleteEdge('1-0-2-0')).toBe(true);
            expect(chart.edgesComponent.querySelectorAll('.edge-packet')).toHaveLength(0);
            expect(cancelFrame).toHaveBeenCalled();
        } finally {
            chart.remove();
            requestFrame.mockRestore();
            cancelFrame.mockRestore();
        }
    });
});

describe('API imperativa — viewport', () => {
    it('getViewport retorna o estado inicial', () => {
        const chart = createChart();
        expect(chart.getViewport()).toEqual({ x: 0, y: 0, zoom: 1 });
    });

    it('setViewport aplica translate e zoom', () => {
        const chart = createChart();
        chart.setViewport({ x: 10, y: 20, zoom: 2 });
        expect(chart.getViewport()).toEqual({ x: 10, y: 20, zoom: 2 });
        expect(getComputedStyle(chart.board).transformOrigin).toBe('0 0');
    });

    it('setViewport limita o zoom entre 0.1 e 3', () => {
        const chart = createChart();
        chart.setViewport({ zoom: 100 });
        expect(chart.getViewport().zoom).toBe(3);
        chart.setViewport({ zoom: 0.001 });
        expect(chart.getViewport().zoom).toBe(0.1);
    });

    it('zoomTo mantém o centro do viewport fixo', () => {
        const chart = createChart();
        mockWrapperSize(chart, 1000, 500);
        chart.setViewport({ x: 100, y: 100, zoom: 1 });
        chart.zoomTo(2);
        const vp = chart.getViewport();
        expect(vp.zoom).toBe(2);
        // centro do viewport antes do zoom: flow ((500-100)/1, (250-100)/1) = (400, 150)
        // depois de zoomTo(2), esse ponto de flow deve continuar no centro da tela
        expect(vp.x).toBe(500 - 400 * 2);
        expect(vp.y).toBe(250 - 150 * 2);
    });

    it('zoomIn e zoomOut escalam por fator padrão', () => {
        const chart = createChart();
        mockWrapperSize(chart, 1000, 500);
        chart.zoomIn();
        expect(chart.getViewport().zoom).toBeCloseTo(1.2);
        chart.zoomOut();
        expect(chart.getViewport().zoom).toBeCloseTo(1);
    });

    it('fitBounds centraliza e ajusta o zoom com padding', () => {
        const chart = createChart();
        mockWrapperSize(chart, 1000, 500);
        const ok = chart.fitBounds({ x: 0, y: 0, width: 500, height: 250 }, { padding: 0 });
        expect(ok).toBe(true);
        const vp = chart.getViewport();
        expect(vp.zoom).toBe(2);
        expect(vp.x).toBe(500 - 250 * 2);
        expect(vp.y).toBe(250 - 125 * 2);
    });

    it('fitView usa o bounds dos nodes e falha sem nodes', () => {
        const chart = createChart();
        mockWrapperSize(chart, 1000, 500);
        expect(chart.fitView()).toBe(true);
        expect(chart.getViewport().zoom).toBeGreaterThan(0.1);

        const empty = new FlowChart({ nodes: [], edges: [] });
        expect(empty.fitView()).toBe(false);
    });

    it('getNodesBounds calcula a caixa dos nodes', () => {
        const chart = createChart();
        const bounds = chart.getNodesBounds()!;
        expect(bounds.x).toBe(200);
        expect(bounds.width).toBeGreaterThanOrEqual(400);
        expect(bounds.height).toBeGreaterThan(0);
    });

    it('screenToFlowPosition e flowToScreenPosition são inversos', () => {
        const chart = createChart();
        chart.setViewport({ x: 50, y: 60, zoom: 1.5 });
        const flow = chart.screenToFlowPosition({ x: 200, y: 300 });
        const back = chart.flowToScreenPosition(flow);
        expect(back.x).toBeCloseTo(200);
        expect(back.y).toBeCloseTo(300);
    });

    it('setCenter posiciona o ponto de flow no centro da tela', () => {
        const chart = createChart();
        mockWrapperSize(chart, 1000, 500);
        chart.setCenter(300, 400, 1);
        expect(chart.getViewport().x).toBe(500 - 300);
        expect(chart.getViewport().y).toBe(250 - 400);
    });
});

describe('eventos estruturais e de viewport', () => {
    it('dispara nodesChange no CRUD de nodes', () => {
        const chart = createChart();
        const received: string[] = [];
        chart.addEventListener('nodesChange', () => received.push('nodesChange'));
        chart.addNode({ id: 10, x: 10, y: 10, inputs: 0, outputs: 0 });
        chart.updateNode(10, { x: 50 });
        chart.deleteNode(10);
        expect(received).toEqual(['nodesChange', 'nodesChange', 'nodesChange']);
    });

    it('deleteNode de node selecionado dispara selectionChange', () => {
        const chart = createChart();
        const received: string[] = [];
        chart.addEventListener('selectionChange', () => received.push('selectionChange'));
        chart.selectNodes([1]);
        received.length = 0;
        chart.deleteNode(1);
        expect(received).toEqual(['selectionChange']);
        expect(chart.getSelection().nodes).toHaveLength(0);
    });

    it('dispara viewportChange em mudanças de viewport (setViewport e zoom)', () => {
        const chart = createChart();
        const received: string[] = [];
        chart.addEventListener('viewportChange', () => received.push('viewportChange'));
        chart.setViewport({ zoom: 1.5 });
        chart.zoomIn();
        chart.zoomTo(1);
        expect(received).toEqual(['viewportChange', 'viewportChange', 'viewportChange']);
    });

    it('wheel no wrapper dispara viewportChange', () => {
        const chart = createChart();
        const received: string[] = [];
        chart.addEventListener('viewportChange', () => received.push('viewportChange'));
        const wheel = new Event('wheel', { bubbles: true, cancelable: true }) as any;
        Object.defineProperty(wheel, 'deltaY', { value: -100 });
        Object.defineProperty(wheel, 'offsetX', { value: 100 });
        Object.defineProperty(wheel, 'offsetY', { value: 100 });
        chart.wrapper.dispatchEvent(wheel);
        expect(chart.getViewport().zoom).toBeCloseTo(1.1);
        expect(received).toEqual(['viewportChange']);
    });
});

describe('eventos padronizados', () => {
    it('dispara connect com onConnect ao arrastar conexão', () => {
        const onConnect = vi.fn();
        const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [], onConnect });
        document.body.appendChild(chart);
        const events: string[] = [];
        ['connectStart', 'connect', 'connectEnd'].forEach(name =>
            chart.addEventListener(name, () => events.push(name)));

        const [a, b] = chart.getNodeElements() as NodeComponent[];
        chart.edgesComponent.startNewEdgeFromNode(a, 0);
        chart.edgesComponent.endNewEdgeAtNode(b, 0);
        window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));

        expect(onConnect).toHaveBeenCalledWith({ source: a, target: b, sourceHandle: 0, targetHandle: 0 });
        expect(events).toEqual(['connectStart', 'connect', 'connectEnd']);
    });

    it('dispara nodeDragStart/nodeDragEnd ao arrastar um node', () => {
        const chart = createChart();
        const received: string[] = [];
        ['nodeDragStart', 'nodeDragEnd'].forEach(name =>
            chart.addEventListener(name, () => received.push(name)));

        const node = chart.getNodeElements()[0];
        node.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        node.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));

        expect(received).toEqual(['nodeDragStart', 'nodeDragEnd']);
    });

    it('dispara moveStart/move/moveEnd durante o pan', () => {
        const chart = createChart();
        const received: string[] = [];
        ['moveStart', 'move', 'moveEnd'].forEach(name =>
            chart.addEventListener(name, () => received.push(name)));

        chart.wrapper.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true }));
        window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
        window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));

        expect(received).toEqual(['moveStart', 'move', 'moveEnd']);
    });
});

describe('auto-attach de conexões', () => {
    // no jsdom os getBoundingClientRect são zerados: o offset do port vem
    // {x: 0, y: 0} e o port de entrada ancora em (node.props.x, node.props.y)
    it('mouseup perto de um port de entrada cria a edge', () => {
        const chart = createChart();
        const events: string[] = [];
        ['connectStart', 'connect', 'connectEnd'].forEach(name =>
            chart.addEventListener(name, () => events.push(name)));

        const [a, b] = chart.getNodeElements() as NodeComponent[];
        chart.edgesComponent.startNewEdgeFromNode(a, 0);
        // soltando a ~14px do port de b (raio do auto-attach é 30px)
        window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: b.props.x + 10, clientY: b.props.y + 10 }));

        expect(chart.getEdges()).toHaveLength(1);
        expect(events).toEqual(['connectStart', 'connect', 'connectEnd']);
    });

    it('mouseup longe do port descarta o gesto', () => {
        const chart = createChart();
        const [a] = chart.getNodeElements() as NodeComponent[];
        chart.edgesComponent.startNewEdgeFromNode(a, 0);
        window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: a.props.x + 500, clientY: a.props.y + 500 }));

        expect(chart.getEdges()).toHaveLength(0);
    });

    it('reconexão: mouseup perto de outro port move a edge', () => {
        const chart = createChart();
        chart.addEdge({ source: 1, target: 2 });
        const [a, , c] = chart.getNodeElements() as NodeComponent[];
        // output de a já conectado → o gesto vira reconexão
        chart.edgesComponent.startNewEdgeFromNode(a, 0);
        window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: c.props.x + 5, clientY: c.props.y + 5 }));

        expect(chart.getEdges()).toHaveLength(1);
        expect(chart.getEdges()[0].endNode).toBe(c);
    });
});

describe('lotes e API reativa pública', () => {
    it('updateNodes aplica o lote, ignora ids inválidos e dispara nodechange por node', () => {
        const chart = createChart();
        const n1 = chart.getNode(1)!;
        const n3 = chart.getNode(3)!;
        const changed: NodeComponent[] = [];
        chart.addEventListener('nodechange', (e: Event) => {
            changed.push((e as CustomEvent<{ node: NodeComponent }>).detail.node);
        });
        const applied = chart.updateNodes([
            { idOrElement: 1, x: 500, y: 600 },
            { idOrElement: 999, x: 0, y: 0 },
            { idOrElement: 3, data: { status: 'ok' } },
        ]);
        expect(applied).toBe(2);
        expect(n1.props.x).toBe(500);
        expect(n1.style.transform).toBe('translate(500px, 600px)');
        expect(n3.props.data).toEqual({ status: 'ok' });
        expect(changed[0]).toBe(n1);
        expect(changed[1]).toBe(n3);
        expect(changed).toHaveLength(2);
    });

    it('updateNodes dispara nodesChange uma única vez para o lote', () => {
        const chart = createChart();
        let count = 0;
        chart.addEventListener('nodesChange', () => count++);
        chart.updateNodes([
            { idOrElement: 1, x: 500 },
            { idOrElement: 2, y: 300 },
        ]);
        expect(count).toBe(1);
    });

    it('updateNode também dispara nodechange', () => {
        const chart = createChart();
        const n2 = chart.getNode(2)!;
        const changes: NodeComponent[] = [];
        chart.addEventListener('nodechange', (e: Event) => {
            changes.push((e as CustomEvent<{ node: NodeComponent }>).detail.node);
        });
        chart.updateNode(2, { x: 420 });
        expect(changes).toHaveLength(1);
        expect(changes[0]).toBe(n2);
    });

    it('chart.batch coalesceia mutações num único flush', () => {
        const chart = createChart();
        chart.batch(() => {
            chart.updateNode(1, { x: 500 });
            chart.updateNode(2, { x: 100 });
        });
        expect(chart.getNode(1)!.props.x).toBe(500);
        expect(chart.getNode(2)!.props.x).toBe(100);
    });
});