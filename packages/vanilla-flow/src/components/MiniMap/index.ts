import type { FlowChart } from '../FlowChart/index';

export type MiniMapPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface MiniMapOptions {
    width?: number;
    height?: number;
    nodeColor?: string;
    selectedColor?: string;
    mapBackground?: string;
    position?: MiniMapPosition;
}

const SYNC_EVENTS = ['move', 'moveEnd', 'wheel', 'touchmove', 'viewportChange', 'nodeDrag', 'nodeResizeEnd', 'selectionChange', 'nodesChange'];
const PAD = 8;

const DEFAULT_NODE_COLOR = '#1D2530';
const DEFAULT_SELECTED_COLOR = '#E38B29';
const DEFAULT_MAP_BACKGROUND = '#FAFAF7';

export class FlowMiniMap extends HTMLElement {
    static observedAttributes = ['position'];

    public width: number = 200;
    public height: number = 150;
    public nodeColor: string = '#1D2530';
    public selectedColor: string = '#E38B29';
    public mapBackground: string = '#FAFAF7';
    public position: MiniMapPosition = 'bottom-right';

    private readonly shadow: ShadowRoot;
    private readonly map: HTMLElement;
    private chart: FlowChart | null = null;
    private nodeEls: HTMLElement[] = [];
    private viewportRect: HTMLElement | null = null;
    private bounds: { x: number; y: number; width: number; height: number } | null = null;
    private extent: { x: number; y: number; width: number; height: number } | null = null;
    private scaleFactor: number = 1;
    private dragging: boolean = false;
    private readonly onEvent: () => void;
    private readonly onWindowMove: (e: MouseEvent) => void;
    private readonly onWindowTouchMove: (e: TouchEvent) => void;
    private readonly onWindowUp: () => void;

    constructor(options: MiniMapOptions = {}) {
        super();
        if (options.width !== undefined) this.width = options.width;
        if (options.height !== undefined) this.height = options.height;
        if (options.nodeColor !== undefined) this.nodeColor = options.nodeColor;
        if (options.selectedColor !== undefined) this.selectedColor = options.selectedColor;
        if (options.mapBackground !== undefined) this.mapBackground = options.mapBackground;
        if (options.position !== undefined) this.position = options.position;

        this.shadow = this.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = `
            :host {
                display: block;
                border: 1px solid var(--vf-ink, #1D2530);
                border-radius: 6px;
                overflow: hidden;
                background: var(--vf-map-background, #FAFAF7);
                box-shadow: var(--vf-shadow, 0 1px 4px rgba(29, 37, 48, 0.18));
                font-family: var(--vf-font, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
            }
            .map { position: relative; width: 100%; height: 100%; cursor: pointer; touch-action: none; }
            .node { position: absolute; border-radius: 2px; background: var(--vf-node-color, #1D2530); }
            .node.selected { background: var(--vf-selected-color, #E38B29); }
            .viewport {
                position: absolute;
                border: 1.5px solid var(--vf-selected-color, #E38B29);
                background: var(--vf-selected-bg, rgba(227, 139, 41, 0.12));
                pointer-events: none;
            }
        `;
        this.shadow.appendChild(style);
        this.map = document.createElement('div');
        this.map.className = 'map';
        this.viewportRect = document.createElement('div');
        this.viewportRect.className = 'viewport';
        this.shadow.appendChild(this.map);
        this.shadow.appendChild(this.viewportRect);

        this.onEvent = () => this.update();
        this.onWindowMove = (e) => { if (this.dragging) this.moveTo(e.clientX, e.clientY); };
        this.onWindowTouchMove = (e) => {
            if (!this.dragging) return;
            e.preventDefault();
            const t = e.touches[0];
            if (t) this.moveTo(t.clientX, t.clientY);
        };
        this.onWindowUp = () => { this.dragging = false; };
    }

    connectedCallback(): void {
        this.chart = this.closest('flow-chart');
        if (!this.chart) return;
        this.applyStyles();
        this.update();
        SYNC_EVENTS.forEach(event => {
            this.chart!.addEventListener(event, this.onEvent);
        });
        this.map.addEventListener('mousedown', (e: MouseEvent) => {
            e.stopPropagation();
            e.preventDefault();
            this.dragging = true;
            this.moveTo(e.clientX, e.clientY);
        });
        // touch-action: none no CSS + preventDefault aqui evitam que o toque
        // comece um scroll da página em vez de arrastar o minimapa
        this.map.addEventListener('touchstart', (e: TouchEvent) => {
            e.stopPropagation();
            e.preventDefault();
            this.dragging = true;
            const t = e.touches[0];
            if (t) this.moveTo(t.clientX, t.clientY);
        }, { passive: false });
        window.addEventListener('mousemove', this.onWindowMove);
        window.addEventListener('touchmove', this.onWindowTouchMove, { passive: false });
        window.addEventListener('mouseup', this.onWindowUp);
        window.addEventListener('touchend', this.onWindowUp);
    }

    disconnectedCallback(): void {
        if (this.chart) {
            SYNC_EVENTS.forEach(event => {
                this.chart!.removeEventListener(event, this.onEvent);
            });
        }
        window.removeEventListener('mousemove', this.onWindowMove);
        window.removeEventListener('touchmove', this.onWindowTouchMove);
        window.removeEventListener('mouseup', this.onWindowUp);
        window.removeEventListener('touchend', this.onWindowUp);
        this.chart = null;
    }

    attributeChangedCallback(name: string, _oldValue: string | null, value: string | null): void {
        if (name === 'position' && value && (
            value === 'top-left' || value === 'top-right' || value === 'bottom-left' || value === 'bottom-right'
        )) {
            this.position = value;
            this.applyStyles();
        }
    }

    public update(): void {
        const chart = this.chart;
        if (!chart) return;

        const bounds = chart.getNodesBounds();
        if (!bounds) {
            this.map.querySelectorAll('.node').forEach(el => el.remove());
            this.nodeEls = [];
            if (this.viewportRect) this.viewportRect.style.display = 'none';
            return;
        }

        const vp = chart.getViewport();
        const size = chart.getViewportSize();
        const x0 = -vp.x / vp.zoom;
        const y0 = -vp.y / vp.zoom;
        const x1 = (size.width - vp.x) / vp.zoom;
        const y1 = (size.height - vp.y) / vp.zoom;

        // extent do mapa = união dos bounds com a área visível do viewport
        // em coords de flow: o retângulo laranja sempre cabe fielmente,
        // sem corte pelo overflow: hidden do :host.
        const ex = Math.min(bounds.x, x0);
        const ey = Math.min(bounds.y, y0);
        const exRight = Math.max(bounds.x + bounds.width, x1);
        const exBottom = Math.max(bounds.y + bounds.height, y1);
        const extentW = Math.max(1, exRight - ex);
        const extentH = Math.max(1, exBottom - ey);

        const innerW = Math.max(1, this.width - PAD * 2);
        const innerH = Math.max(1, this.height - PAD * 2);
        const scale = Math.min(innerW / extentW, innerH / extentH);
        this.scaleFactor = scale;
        this.bounds = bounds;
        this.extent = { x: ex, y: ey, width: extentW, height: extentH };

        const nodes = chart.getNodes();
        const selected = new Set(chart.getSelection().nodes);

        while (this.nodeEls.length < nodes.length) {
            const el = document.createElement('div');
            el.className = 'node';
            this.map.appendChild(el);
            this.nodeEls.push(el);
        }
        while (this.nodeEls.length > nodes.length) {
            const el = this.nodeEls.pop()!;
            el.remove();
        }

        nodes.forEach((node, i) => {
            const el = this.nodeEls[i];
            const w = Math.max(4, (node.offsetWidth || 120) * scale);
            const h = Math.max(3, (node.offsetHeight || 60) * scale);
            el.style.left = `${PAD + (node.props.x - ex) * scale}px`;
            el.style.top = `${PAD + (node.props.y - ey) * scale}px`;
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            const isSelected = selected.has(node);
            // sem valor explícito a cor vem das classes (tema via --vf-*);
            // um inline style sempre sobrescreveria as variáveis
            el.style.backgroundColor = isSelected
                ? (this.selectedColor === DEFAULT_SELECTED_COLOR ? '' : this.selectedColor)
                : (this.nodeColor === DEFAULT_NODE_COLOR ? '' : this.nodeColor);
            el.classList.toggle('selected', isSelected);
        });

        if (this.viewportRect) {
            // retângulo laranja = área visível do flow, mapeada fielmente
            // pelo scale do extent (sem clamp que distaorceria)
            this.viewportRect.style.display = 'block';
            const left = PAD + (x0 - ex) * scale;
            const top = PAD + (y0 - ey) * scale;
            const width = (x1 - x0) * scale;
            const height = (y1 - y0) * scale;
            this.viewportRect.style.left = `${left}px`;
            this.viewportRect.style.top = `${top}px`;
            this.viewportRect.style.width = `${width}px`;
            this.viewportRect.style.height = `${height}px`;
        }
    }

    // move o viewport ao ponto (clientX, clientY) da tela — mouse e touch.
    // O ponto é preso ao espaço do mapa e o centro do viewport ao extent
    // (bounds ∪ área visível): arrastar para fora do minimapa não joga o
    // flow para longe e o retângulo laranja nunca sai do espaço do mapa.
    private moveTo(clientX: number, clientY: number): void {
        const chart = this.chart;
        if (!chart || !this.extent) return;
        const rect = this.map.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = Math.min(Math.max(clientX - rect.left, PAD), rect.width - PAD);
        const py = Math.min(Math.max(clientY - rect.top, PAD), rect.height - PAD);
        const e = this.extent;
        const vp = chart.getViewport();
        const size = chart.getViewportSize();
        const clampCenter = (value: number, start: number, extent: number, view: number) =>
            view >= extent ? start + extent / 2
                : Math.min(Math.max(value, start + view / 2), start + extent - view / 2);
        const cx = clampCenter(e.x + (px - PAD) / this.scaleFactor, e.x, e.width, size.width / vp.zoom);
        const cy = clampCenter(e.y + (py - PAD) / this.scaleFactor, e.y, e.height, size.height / vp.zoom);
        chart.setViewport({
            x: size.width / 2 - cx * vp.zoom,
            y: size.height / 2 - cy * vp.zoom,
        });
    }

    private applyStyles(): void {
        this.style.position = 'absolute';
        // o fundo vem do :host (tema via --vf-map-background) salvo valor explícito
        this.style.background = this.mapBackground === DEFAULT_MAP_BACKGROUND ? '' : this.mapBackground;
        this.style.width = `${this.width}px`;
        this.style.height = `${this.height}px`;
        this.style.zIndex = '10';
        this.style.left = this.position.includes('left') ? '16px' : '';
        this.style.right = this.position.includes('right') ? '16px' : '';
        this.style.top = this.position.startsWith('top') ? '16px' : '';
        this.style.bottom = this.position.startsWith('bottom') ? '16px' : '';
    }
}

customElements.define('flow-minimap', FlowMiniMap);