import { describe, it } from 'vitest';
import { FlowChart } from '../src/components/FlowChart/index';
import { FlowMiniMap } from '../src/components/MiniMap/index';

const nodes = [
    { id: 1, x: 100, y: 100, inputs: 0, outputs: 1 },
    { id: 2, x: 300, y: 100, inputs: 1, outputs: 1 },
    { id: 3, x: 500, y: 200, inputs: 1, outputs: 0 },
];

describe('debug', () => {
    it('dump dos inputs do update com fórmula', () => {
        const chart = new FlowChart({ nodes: JSON.parse(JSON.stringify(nodes)), edges: [] });
        Object.defineProperty(chart.wrapper, 'clientWidth', { value: 400, configurable: true });
        Object.defineProperty(chart.wrapper, 'clientHeight', { value: 300, configurable: true });
        const mini = new FlowMiniMap();
        const map = mini.shadowRoot!.querySelector('.map') as HTMLElement;
        map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 150 } as DOMRect);
        document.body.appendChild(chart);
        chart.wrapper.appendChild(mini);
        const bounds = chart.getNodesBounds()!;
        const vp = chart.getViewport();
        const size = chart.getViewportSize();
        const view = { x: -vp.x / vp.zoom, y: -vp.y / vp.zoom, width: size.width / vp.zoom, height: size.height / vp.zoom };
        console.log('bounds:', JSON.stringify(bounds), 'view:', JSON.stringify(view), 'size:', size, 'vp:', vp);
        const x0 = Math.min(bounds.x, view.x), y0 = Math.min(bounds.y, view.y);
        const x1 = Math.max(bounds.x + bounds.width, view.x + view.width), y1 = Math.max(bounds.y + bounds.height, view.y + view.height);
        const sampleW = x1 - x0, sampleH = y1 - y0;
        const viewScale = Math.max(200 / sampleW, 150 / sampleH);
        const off = 5 * viewScale;
        const viewW = viewScale * 200, viewH = viewScale * 150;
        const originX = x0 - (viewW - sampleW) / 2 - off, originY = y0 - (viewH - sampleH) / 2 - off;
        console.log('sample:', sampleW, sampleH, 'viewScale:', viewScale, 'origin:', originX, originY, 'box:', viewW + off * 2, viewH + off * 2);
        mini.update();
        const anyMini = mini as unknown as { bounds: unknown; viewScale: number };
        console.log('bounds interno:', JSON.stringify(anyMini.bounds), 'viewScale:', anyMini.viewScale);
        map.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 100, clientY: 75 }));
        console.log('after click:', chart.getViewport());
    });
});
