import { describe, it, expect } from 'vitest';
import { FlowChart } from '../src/components/FlowChart/index';
import { FlowBackground } from '../src/components/Background/index';
import { FlowMiniMap } from '../src/components/MiniMap/index';
import { FlowControls } from '../src/components/Controls/index';
import { FlowPanels } from '../src/components/Panels/index';
import { FlowNodeToolbar } from '../src/components/NodeToolbar/index';

const nodes = [
    { id: 1, x: 100, y: 100, inputs: 0, outputs: 1 },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1 },
    { id: 3, x: 500, y: 200, inputs: 1, outputs: 0 },
];

function createChart(): FlowChart {
    const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [] });
    document.body.appendChild(chart);
    return chart;
}

describe('FlowBackground', () => {
    it('é criado pelo FlowChart quando background está na config', () => {
        const chart = new FlowChart({
            nodes: JSON.parse(JSON.stringify(nodes)),
            edges: [],
            background: 'dots',
        });
        document.body.appendChild(chart);
        const bg = chart.wrapper.querySelector('flow-background') as FlowBackground;
        expect(bg).toBeTruthy();
        const pattern = bg.shadowRoot!.querySelector('.pattern') as HTMLElement;
        expect(pattern.style.backgroundImage).toContain('radial-gradient');
    });

    it('sincroniza a posição do padrão com o viewport', () => {
        const chart = createChart();
        const bg = new FlowBackground();
        chart.wrapper.appendChild(bg);
        chart.setViewport({ x: -50, y: -20 });
        chart.dispatchEvent(new CustomEvent('move', { bubbles: true, composed: true }));
        const pattern = bg.shadowRoot!.querySelector('.pattern') as HTMLElement;
        expect(pattern.style.backgroundPosition).toBe('-50px -20px');
    });

    it('troca o padrão via atributo type', () => {
        const bg = new FlowBackground();
        document.body.appendChild(bg);
        bg.setAttribute('type', 'grid');
        expect(bg.type).toBe('grid');
    });
});

describe('FlowMiniMap', () => {
    it('renderiza um retângulo por node e o retângulo do viewport', () => {
        const chart = createChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mini.shadowRoot!.querySelector('.map') as HTMLElement;
        expect(map.querySelectorAll('.node')).toHaveLength(3);
        const viewport = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        expect(viewport.style.display).toBe('block');
    });

    it('clicar no minimapa centraliza o viewport no ponto clicado', () => {
        const chart = createChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mini.shadowRoot!.querySelector('.map') as HTMLElement;
        map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 150 } as DOMRect);
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100, clientY: 75 }));

        const vp = chart.getViewport();
        // bounds x: 100..600 (fallback width 100 do getNodesBounds); jsdom não mede layout, viewport 0×0
        expect(vp.x).toBe(-350);
        expect(vp.y).toBeCloseTo(-(100 + (75 - 8) * 500 / 184), 6);
    });
});

describe('FlowControls', () => {
    it('botão de zoom in aumenta o zoom do chart', () => {
        const chart = createChart();
        const controls = new FlowControls();
        chart.wrapper.appendChild(controls);
        const buttons = controls.shadowRoot!.querySelectorAll('button');
        (buttons[0] as HTMLButtonElement).click();
        expect(chart.scale).toBeCloseTo(1.2, 5);
    });

    it('botão de fit view ajusta o diagrama ao viewport', () => {
        const chart = createChart();
        Object.defineProperty(chart.wrapper, 'clientWidth', { value: 800, configurable: true });
        Object.defineProperty(chart.wrapper, 'clientHeight', { value: 600, configurable: true });
        const controls = new FlowControls();
        chart.wrapper.appendChild(controls);
        const buttons = controls.shadowRoot!.querySelectorAll('button');
        (buttons[2] as HTMLButtonElement).click();
        expect(chart.getViewport().zoom).toBeGreaterThan(0.1);
        expect(chart.getViewport().zoom).toBeLessThan(3);
    });

    it('botão de lock bloqueia e desbloqueia a interação', () => {
        const chart = createChart();
        const controls = new FlowControls();
        chart.wrapper.appendChild(controls);
        const buttons = controls.shadowRoot!.querySelectorAll('button');
        (buttons[3] as HTMLButtonElement).click();
        expect(chart.wrapper.style.pointerEvents).toBe('none');
        (buttons[3] as HTMLButtonElement).click();
        expect(chart.wrapper.style.pointerEvents).toBe('');
    });
});

describe('FlowPanels', () => {
    it('posiciona conforme o atributo position', () => {
        const panels = new FlowPanels();
        document.body.appendChild(panels);
        panels.setAttribute('position', 'bottom-right');
        expect(panels.style.right).toBe('16px');
        expect(panels.style.bottom).toBe('16px');
    });

    it('expõe um slot para conteúdo custom', () => {
        const panels = new FlowPanels();
        document.body.appendChild(panels);
        expect(panels.shadowRoot!.querySelector('slot')).toBeTruthy();
    });
});

describe('FlowNodeToolbar', () => {
    it('some sem seleção e aparece com seleção', () => {
        const chart = createChart();
        const toolbar = new FlowNodeToolbar();
        chart.wrapper.appendChild(toolbar);
        expect(toolbar.style.display).toBe('none');
        chart.selectNodes([1]);
        expect(toolbar.style.display).not.toBe('none');
        chart.clearSelection();
        expect(toolbar.style.display).toBe('none');
    });

    it('posiciona ancorada ao node selecionado (posições com fallback)', () => {
        const chart = createChart();
        const toolbar = new FlowNodeToolbar();
        chart.wrapper.appendChild(toolbar);
        chart.selectNodes([1]);
        // node 1 em (100, 100); fallbacks 120×60, toolbar 120×36, offset 12
        expect(toolbar.style.left).toBe('100px');
        expect(toolbar.style.top).toBe('52px');
    });
});