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

    // bounds dos nodes no fixture: x 100..600, y 100..240 (fallbacks 100×40 do getNodesBounds)
    function createSizedChart(): FlowChart {
        const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [] });
        Object.defineProperty(chart.wrapper, 'clientWidth', { value: 400, configurable: true });
        Object.defineProperty(chart.wrapper, 'clientHeight', { value: 300, configurable: true });
        document.body.appendChild(chart);
        return chart;
    }

    function mockMapRect(mini: FlowMiniMap): HTMLElement {
        const map = mini.shadowRoot!.querySelector('.map') as HTMLElement;
        map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 150 } as DOMRect);
        return map;
    }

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

    // o extent do mapa é a união dos bounds com a área visível do viewport:
    // aqui, bounds x 100..600 / y 100..240 + view 0..400 / 0..300 →
    // extent x 0..600 / y 0..300 (scale = 184/600 = 23/75).
    it('clicar no minimapa centraliza o viewport no ponto clicado', () => {
        const chart = createSizedChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mockMapRect(mini);
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100, clientY: 75 }));

        const vp = chart.getViewport();
        // clique no centro do mapa → centro do extent (300, 150):
        // o ponto clicado vira o centro do viewport (mapeamento fiel)
        expect(vp.x).toBe(400 / 2 - 300);
        expect(vp.y).toBe(300 / 2 - 150);
    });

    it('clicar nas bordas mantém o retângulo do viewport dentro do extent', () => {
        const chart = createSizedChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mockMapRect(mini);
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 200, clientY: 150 }));

        const vp = chart.getViewport();
        // canto inferior direito: x preso ao canto direito do extent
        // (centro máximo = 600 - 400/2 = 400); y centraliza em 150
        // (view 300 = extent 300 em y)
        expect(vp.x).toBe(400 / 2 - 400);
        expect(vp.y).toBe(300 / 2 - 150);
    });

    it('arrastar para fora do minimapa não ultrapassa os limites do conteúdo', () => {
        const chart = createSizedChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mockMapRect(mini);
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100, clientY: 75 }));
        window.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: 9999, clientY: 9999 }));

        const vp = chart.getViewport();
        expect(vp.x).toBe(400 / 2 - 400); // preso à borda direita do extent
        expect(vp.y).toBe(300 / 2 - 150);
    });

    it('toque arrasta o viewport e para no touchend', () => {
        const chart = createSizedChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);
        const map = mockMapRect(mini);

        map.dispatchEvent(touchEvent('touchstart', 100, 75));
        const mid = chart.getViewport();
        expect(mid.x).toBe(400 / 2 - 300);

        window.dispatchEvent(touchEvent('touchmove', 9999, 75));
        const edge = chart.getViewport();
        expect(edge.x).toBe(400 / 2 - 400); // preso à borda mesmo com toque fora do mapa

        window.dispatchEvent(touchEvent('touchend', 9999, 75));
        window.dispatchEvent(touchEvent('touchmove', 10, 10));
        expect(chart.getViewport().x).toBe(edge.x); // sem toque ativo, não move
    });

    // o espaço do mapa é a união dos bounds com a área visível do viewport,
    // então o retângulo laranja representa fielmente a view do flow: com a
    // proporção da área visível, sem corte pelo overflow do mapa.
    it('o retângulo do viewport nunca sai do espaço do minimapa', () => {
        const chart = createSizedChart();
        const mini = new FlowMiniMap();
        chart.wrapper.appendChild(mini);

        // pan para fora dos bounds: o retângulo não pode ir para negativo
        chart.setViewport({ x: -5000, y: -5000 });
        mini.update();
        const vp = mini.shadowRoot!.querySelector('.viewport') as HTMLElement;
        const left = parseFloat(vp.style.left);
        const top = parseFloat(vp.style.top);
        expect(left).toBeGreaterThanOrEqual(8); // PAD
        expect(top).toBeGreaterThanOrEqual(8);

        // zoom que deixa o viewport maior que os bounds em x e y
        chart.setViewport({ zoom: 0.1 });
        mini.update();
        const left2 = parseFloat(vp.style.left);
        const top2 = parseFloat(vp.style.top);
        expect(left2).toBeGreaterThanOrEqual(8);
        expect(top2).toBeGreaterThanOrEqual(8);
        // e o retângulo não ultrapassa o limite do mapa (200×150)
        expect(left2 + parseFloat(vp.style.width)).toBeLessThanOrEqual(200 - 8);
        expect(top2 + parseFloat(vp.style.height)).toBeLessThanOrEqual(150 - 8);

        // proporção fiel: o retângulo tem a mesma proporção da área visível
        // do flow (view 4000×3000 em zoom 0.1 → 4/3)
        const w = parseFloat(vp.style.width);
        const h = parseFloat(vp.style.height);
        expect(w / h).toBeCloseTo(4000 / 3000, 2);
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