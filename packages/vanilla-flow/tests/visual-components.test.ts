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

    it('o padrão escala com o zoom', () => {
        const chart = createChart();
        const bg = new FlowBackground();
        chart.wrapper.appendChild(bg);
        const pattern = bg.shadowRoot!.querySelector('.pattern') as HTMLElement;
        expect(pattern.style.backgroundSize).toBe('30px 30px');
        chart.setViewport({ zoom: 2 });
        expect(pattern.style.backgroundSize).toBe('60px 60px');
        chart.setViewport({ zoom: 0.5 });
        expect(pattern.style.backgroundSize).toBe('15px 15px');
    });

    it('grid escala as linhas fortes e as menores junto com o zoom', () => {
        const chart = createChart();
        const bg = new FlowBackground({ type: 'grid', size: 10 });
        chart.wrapper.appendChild(bg);
        const pattern = bg.shadowRoot!.querySelector('.pattern') as HTMLElement;
        chart.setViewport({ zoom: 2 });
        // menor 20px e forte 100px (10 * 5 * 2)
        expect(pattern.style.backgroundSize).toContain('100px 100px');
        expect(pattern.style.backgroundSize).toContain('20px 20px');
    });

    it('o fundo padrão do wrapper (sem config) também escala com o zoom', () => {
        const chart = createChart();
        chart.setViewport({ zoom: 2 });
        expect(chart.wrapper.style.backgroundSize).toBe('60px 60px');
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

    it('reflete CRUD de nodes (addNode/deleteNode)', () => {
        const chart = createChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mini.shadowRoot!.querySelector('.map') as HTMLElement;
        chart.addNode({ id: 4, x: 700, y: 300, inputs: 0, outputs: 0 });
        expect(map.querySelectorAll('.node')).toHaveLength(4);
        chart.deleteNode(1);
        expect(map.querySelectorAll('.node')).toHaveLength(3);
    });

    function touchEvent(type: string, x: number, y: number): Event {
        const e = new Event(type, { bubbles: true, cancelable: true }) as Event & {
            touches: { identifier: number; clientX: number; clientY: number }[];
            changedTouches: { identifier: number; clientX: number; clientY: number }[];
        };
        const t = { identifier: 1, clientX: x, clientY: y };
        e.touches = [t];
        e.changedTouches = [t];
        return e;
    }

    function createSizedChartWithMini(): { chart: FlowChart; mini: FlowMiniMap; map: HTMLElement } {
        const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [] });
        Object.defineProperty(chart.wrapper, 'clientWidth', { value: 400, configurable: true });
        Object.defineProperty(chart.wrapper, 'clientHeight', { value: 300, configurable: true });
        const mini = new FlowMiniMap();
        const map = mini.shadowRoot!.querySelector('.map') as HTMLElement;
        map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 150 } as DOMRect);
        document.body.appendChild(chart);
        chart.wrapper.appendChild(mini);
        return { chart, mini, map };
    }

    it('projeta nodes e viewport na mesma escala e inclui ambos no mapa', () => {
        const { mini, map } = createSizedChartWithMini();
        const first = map.querySelector('.node') as HTMLElement;
        const last = map.querySelectorAll<HTMLElement>('.node')[2];
        const rect = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        // União 600×300; viewBox equivalente a 640×480 após ajuste de proporção.
        expect(parseFloat(first.style.left)).toBeCloseTo(37.5);
        expect(parseFloat(first.style.top)).toBeCloseTo(59.375);
        expect(parseFloat(first.style.width)).toBeCloseTo(31.25);
        expect(parseFloat(last.style.left)).toBeCloseTo(162.5);
        expect(parseFloat(rect.style.left)).toBeCloseTo(6.25);
        expect(parseFloat(rect.style.top)).toBeCloseTo(28.125);
        expect(parseFloat(rect.style.width)).toBeCloseTo(125);
        expect(parseFloat(rect.style.height)).toBeCloseTo(93.75);
    });

    it('usa o tamanho interno do mapa também para converter cliques', () => {
        const { chart, mini, map } = createSizedChartWithMini();
        Object.defineProperty(map, 'clientWidth', { value: 198 });
        Object.defineProperty(map, 'clientHeight', { value: 148 });
        map.getBoundingClientRect = () => ({ left: 10, top: 20, width: 198, height: 148 } as DOMRect);
        mini.update();
        const node = map.querySelectorAll<HTMLElement>('.node')[2];
        const x = 10 + parseFloat(node.style.left) + parseFloat(node.style.width) / 2;
        const y = 20 + parseFloat(node.style.top) + parseFloat(node.style.height) / 2;
        map.dispatchEvent(new MouseEvent('mousedown', { clientX: x, clientY: y }));
        expect(chart.getViewport().x).toBeCloseTo(-350);
        expect(chart.getViewport().y).toBeCloseTo(-70);
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('clicar fora do viewport centraliza no ponto do mapa', () => {
        const { chart, map } = createSizedChartWithMini();
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 180, clientY: 75 }));
        expect(chart.getViewport().x).toBeCloseTo(-356);
        expect(chart.getViewport().y).toBeCloseTo(0);
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('arrastar o viewport não salta e continua fora do mapa', () => {
        const { chart, map } = createSizedChartWithMini();
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100, clientY: 75 }));
        expect(chart.getViewport().x).toBe(0);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 120, clientY: 75 }));
        expect(chart.getViewport().x).toBeCloseTo(-64);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 220, clientY: 75 }));
        const moved = chart.getViewport().x;
        expect(moved).toBeLessThan(-275);
        window.dispatchEvent(new MouseEvent('mouseup'));
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 230, clientY: 75 }));
        expect(chart.getViewport().x).toBe(moved);
    });

    it('permite arrastar além dos nodes e inverter a direção', () => {
        const { chart, mini, map } = createSizedChartWithMini();
        chart.setViewport({ x: -300, y: -180, zoom: 2 });
        const rect = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        const x = parseFloat(rect.style.left) + parseFloat(rect.style.width) / 2;
        const y = parseFloat(rect.style.top) + parseFloat(rect.style.height) / 2;
        map.dispatchEvent(new MouseEvent('mousedown', { clientX: x, clientY: y }));
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: x + 500, clientY: y + 500 }));
        const first = chart.getViewport();
        expect(first.x).toBeLessThan(-950);
        expect(first.y).toBeLessThan(-300);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: x + 510, clientY: y + 510 }));
        const second = chart.getViewport();
        expect(second.x).toBeLessThan(first.x);
        expect(second.y).toBeLessThan(first.y);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: x + 500, clientY: y + 500 }));
        expect(chart.getViewport().x).toBeGreaterThan(second.x);
        expect(chart.getViewport().y).toBeGreaterThan(second.y);
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('aproxima o viewport das bordas verticais ao mover para longe dos nodes', () => {
        const { chart, mini, map } = createSizedChartWithMini();
        chart.setViewport({ x: -300, y: -180, zoom: 2 });
        const rect = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        const x = parseFloat(rect.style.left) + parseFloat(rect.style.width) / 2;
        const y = parseFloat(rect.style.top) + parseFloat(rect.style.height) / 2;
        map.dispatchEvent(new MouseEvent('mousedown', { clientX: x, clientY: y }));
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: -10000 }));
        expect(parseFloat(rect.style.top)).toBeLessThan(6);
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: x, clientY: 10000 }));
        expect(parseFloat(rect.style.top) + parseFloat(rect.style.height)).toBeGreaterThan(144);
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('permite movimento quando o viewport é maior que os nodes', () => {
        const { chart, mini, map } = createSizedChartWithMini();
        chart.setViewport({ x: 0, y: 0, zoom: 0.5 });
        const rect = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        const x = parseFloat(rect.style.left) + parseFloat(rect.style.width) / 2;
        const y = parseFloat(rect.style.top) + parseFloat(rect.style.height) / 2;
        map.dispatchEvent(new MouseEvent('mousedown', { clientX: x, clientY: y }));
        window.dispatchEvent(new MouseEvent('mousemove', { clientX: 10000, clientY: 10000 }));
        expect(chart.getViewport().x).toBeLessThan(-12.5);
        expect(chart.getViewport().y).toBeLessThan(-20);
        window.dispatchEvent(new MouseEvent('mouseup'));
    });

    it('toque arrasta o viewport e para no touchend', () => {
        const { chart, map } = createSizedChartWithMini();
        map.dispatchEvent(touchEvent('touchstart', 100, 75));
        window.dispatchEvent(touchEvent('touchmove', 120, 75));
        expect(chart.getViewport().x).toBeCloseTo(-64);
        window.dispatchEvent(touchEvent('touchmove', 10000, 75));
        const moved = chart.getViewport().x;
        expect(moved).toBeLessThan(-275);
        window.dispatchEvent(touchEvent('touchend', 10000, 75));
        window.dispatchEvent(touchEvent('touchmove', 140, 75));
        expect(chart.getViewport().x).toBe(moved);
    });

    it('zoom altera a área visível e pan distante mantém tudo no mapa', () => {
        const { chart, mini, map } = createSizedChartWithMini();
        const rect = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        const initialWidth = parseFloat(rect.style.width);
        chart.setViewport({ zoom: 2 });
        expect(parseFloat(rect.style.width)).toBeLessThan(initialWidth);
        chart.setViewport({ zoom: 0.5 });
        expect(parseFloat(rect.style.width)).toBeGreaterThan(initialWidth);
        chart.setViewport({ zoom: 0.1, x: -5000, y: -5000 });
        const left = parseFloat(rect.style.left);
        const top = parseFloat(rect.style.top);
        const width = parseFloat(rect.style.width);
        const height = parseFloat(rect.style.height);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(top).toBeGreaterThanOrEqual(0);
        expect(left + width).toBeLessThanOrEqual(200);
        expect(top + height).toBeLessThanOrEqual(150);
        expect(width / height).toBeCloseTo(4 / 3);
        for (const node of map.querySelectorAll<HTMLElement>('.node')) {
            expect(parseFloat(node.style.left)).toBeGreaterThanOrEqual(0);
            expect(parseFloat(node.style.top)).toBeGreaterThanOrEqual(0);
            expect(parseFloat(node.style.left) + parseFloat(node.style.width)).toBeLessThanOrEqual(200);
            expect(parseFloat(node.style.top) + parseFloat(node.style.height)).toBeLessThanOrEqual(150);
        }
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
        expect(chart.locked).toBe(true);
        (buttons[3] as HTMLButtonElement).click();
        expect(chart.wrapper.style.pointerEvents).toBe('');
        expect(chart.locked).toBe(false);
    });

    it('lock também bloqueia o teclado (Delete não remove a seleção)', () => {
        const chart = createChart();
        const controls = new FlowControls();
        chart.wrapper.appendChild(controls);
        const buttons = controls.shadowRoot!.querySelectorAll('button');
        chart.selectNodes([1]);
        (buttons[3] as HTMLButtonElement).click();
        chart.wrapper.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
        expect(chart.getNodes()).toHaveLength(3);
        expect(chart.getSelection().nodes).toHaveLength(1);
        (buttons[3] as HTMLButtonElement).click();
        chart.wrapper.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
        expect(chart.getNodes()).toHaveLength(2);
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

describe('temas via CSS custom properties', () => {
    it('componentes visuais usam --vf-* com os defaults da identidade atual', () => {
        const controls = new FlowControls();
        document.body.appendChild(controls);
        const controlsCss = controls.shadowRoot!.querySelector('style')!.textContent!;
        expect(controlsCss).toContain('var(--vf-surface, #FAFAF7)');
        expect(controlsCss).toContain('var(--vf-ink, #1D2530)');
        expect(controlsCss).toContain('var(--vf-accent, #E38B29)');

        const panels = new FlowPanels();
        document.body.appendChild(panels);
        const panelsCss = panels.shadowRoot!.querySelector('style')!.textContent!;
        expect(panelsCss).toContain('var(--vf-surface, #FAFAF7)');
        expect(panelsCss).toContain('var(--vf-font, ui-monospace');

        const toolbar = new FlowNodeToolbar();
        document.body.appendChild(toolbar);
        const toolbarCss = toolbar.shadowRoot!.querySelector('style')!.textContent!;
        expect(toolbarCss).toContain('var(--vf-ink, #1D2530)');
        expect(toolbarCss).toContain('var(--vf-accent, #E38B29)');
    });

    it('MiniMap e Background aceitam tema via variáveis', () => {
        const mini = new FlowMiniMap();
        document.body.appendChild(mini);
        const miniCss = mini.shadowRoot!.querySelector('style')!.textContent!;
        expect(miniCss).toContain('var(--vf-node-color, #1D2530)');
        expect(miniCss).toContain('.node.selected { background: var(--vf-selected-color, #E38B29); }');

        const chart = createChart();
        const bg = new FlowBackground();
        chart.wrapper.appendChild(bg);
        const pattern = bg.shadowRoot!.querySelector('.pattern') as HTMLElement;
        expect(pattern.style.backgroundImage).toContain('var(--vf-background-color, rgba(29, 37, 48, 0.35))');
    });

    it('config theme aplica --vf-* no host do diagrama', () => {
        const chart = new FlowChart({
            nodes: JSON.parse(JSON.stringify(nodes)),
            edges: [],
            theme: { ink: '#0f172a', '--vf-accent': '#2563eb' },
        });
        document.body.appendChild(chart);
        expect(chart.style.getPropertyValue('--vf-ink')).toBe('#0f172a');
        expect(chart.style.getPropertyValue('--vf-accent')).toBe('#2563eb');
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