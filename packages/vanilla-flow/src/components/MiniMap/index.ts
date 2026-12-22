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
const OFFSET = 5;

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
    private readonly viewportRect: HTMLElement;
    private bounds: { x: number; y: number; width: number; height: number } | null = null;
    private lastSig = '';
    private dragPoint: { x: number; y: number } | null = null;
    private resizeObserver: ResizeObserver | null = null;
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
                box-sizing: border-box;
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
        this.onWindowMove = (e) => this.dragTo(e.clientX, e.clientY);
        this.onWindowTouchMove = (e) => {
            if (!this.dragPoint) return;
            e.preventDefault();
            const t = e.touches[0];
            if (t) this.dragTo(t.clientX, t.clientY);
        };
        this.onWindowUp = () => { this.dragPoint = null; };
    }

    connectedCallback(): void {
        this.chart = this.closest('flow-chart');
        if (!this.chart) return;
        this.applyStyles();
        this.update();
        if (typeof ResizeObserver !== 'undefined') {
            this.resizeObserver = new ResizeObserver(this.onEvent);
            this.resizeObserver.observe(this.chart.wrapper);
        }
        SYNC_EVENTS.forEach(event => {
            this.chart!.addEventListener(event, this.onEvent);
        });
        this.map.addEventListener('mousedown', (e: MouseEvent) => {
            e.stopPropagation();
            e.preventDefault();
            this.startDrag(e.clientX, e.clientY);
        });
        // touch-action: none no CSS + preventDefault aqui evitam que o toque
        // comece um scroll da página em vez de arrastar o minimapa
        this.map.addEventListener('touchstart', (e: TouchEvent) => {
            e.stopPropagation();
            e.preventDefault();
            const t = e.touches[0];
            if (t) this.startDrag(t.clientX, t.clientY);
        }, { passive: false });
        window.addEventListener('mousemove', this.onWindowMove);
        window.addEventListener('touchmove', this.onWindowTouchMove, { passive: false });
        window.addEventListener('mouseup', this.onWindowUp);
        window.addEventListener('touchend', this.onWindowUp);
        window.addEventListener('touchcancel', this.onWindowUp);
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
        window.removeEventListener('touchcancel', this.onWindowUp);
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.dragPoint = null;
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
            // só limpa quando há algo a remover — os events repetem
            if (this.nodeEls.length > 0 || this.viewportRect.style.display !== 'none') {
                this.map.querySelectorAll('.node').forEach(el => el.remove());
                this.nodeEls = [];
                this.viewportRect.style.display = 'none';
            }
            this.bounds = null;
            // invalida a assinatura: ao recriar nodes idênticos o desenho
            // precisa acontecer de novo (os elementos foram removidos)
            this.lastSig = '';
            return;
        }

        const vp = chart.getViewport();
        const size = chart.getViewportSize();
        const view: { x: number; y: number; width: number; height: number } = {
            x: -vp.x / vp.zoom,
            y: -vp.y / vp.zoom,
            width: size.width / vp.zoom,
            height: size.height / vp.zoom,
        };

        // A área do mapa inclui tanto os nodes quanto o viewport atual.
        const x0 = Math.min(bounds.x, view.x);
        const y0 = Math.min(bounds.y, view.y);
        const x1 = Math.max(bounds.x + bounds.width, view.x + view.width);
        const y1 = Math.max(bounds.y + bounds.height, view.y + view.height);
        const sampleW = Math.max(1, x1 - x0);
        const sampleH = Math.max(1, y1 - y0);

        const mapWidth = this.map.clientWidth || this.width;
        const mapHeight = this.map.clientHeight || this.height;
        const viewScale = Math.max(sampleW / mapWidth, sampleH / mapHeight);
        const off = OFFSET * viewScale;
        const viewW = viewScale * mapWidth;
        const viewH = viewScale * mapHeight;
        const boxW = viewW + off * 2;
        const boxH = viewH + off * 2;
        // Equivalente ao viewBox SVG com preserveAspectRatio="xMidYMid meet".
        const scale = Math.min(mapWidth / boxW, mapHeight / boxH);
        const mapW = mapWidth / scale;
        const mapH = mapHeight / scale;
        const originX = x0 + sampleW / 2 - mapW / 2;
        const originY = y0 + sampleH / 2 - mapH / 2;
        this.bounds = { x: originX, y: originY, width: mapW, height: mapH };

        const nodes = chart.getNodes();
        const selected = new Set(chart.getSelection().nodes);

        // assinatura do desenho: nodes (contagem/posição/tamanho/seleção),
        // viewport, dimensões do mapa e cores — eventos redundantes (nodesChange
        // sem mudança real, ResizeObserver repetido) não redesenham nada
        let sig = `${mapWidth}|${mapHeight}|${view.x}|${view.y}|${view.width}|${view.height}|${this.nodeColor}|${this.selectedColor}|${nodes.length}`;
        for (const node of nodes) {
            sig += `|${node.props.x},${node.props.y},${node.props.width ?? 0},${node.props.height ?? 0},${selected.has(node) ? 1 : 0}`;
        }
        if (sig === this.lastSig) return;
        this.lastSig = sig;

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
            const w = Math.max(4, (node.offsetWidth || 100) * scale);
            const h = Math.max(3, (node.offsetHeight || 40) * scale);
            const left = `${(node.props.x - originX) * scale}px`;
            const top = `${(node.props.y - originY) * scale}px`;
            const width = `${w}px`;
            const height = `${h}px`;
            // diff antes de escrever: só o que de fato se move toca o DOM
            if (el.style.left !== left) el.style.left = left;
            if (el.style.top !== top) el.style.top = top;
            if (el.style.width !== width) el.style.width = width;
            if (el.style.height !== height) el.style.height = height;
            const isSelected = selected.has(node);
            // sem valor explícito a cor vem das classes (tema via --vf-*);
            // um inline style sempre sobrescreveria as variáveis
            const bg = isSelected
                ? (this.selectedColor === DEFAULT_SELECTED_COLOR ? '' : this.selectedColor)
                : (this.nodeColor === DEFAULT_NODE_COLOR ? '' : this.nodeColor);
            if (el.style.backgroundColor !== bg) el.style.backgroundColor = bg;
            el.classList.toggle('selected', isSelected);
        });

        if (this.viewportRect.style.display !== 'block') this.viewportRect.style.display = 'block';
        const left = `${(view.x - originX) * scale}px`;
        const top = `${(view.y - originY) * scale}px`;
        const width = `${view.width * scale}px`;
        const height = `${view.height * scale}px`;
        if (this.viewportRect.style.left !== left) this.viewportRect.style.left = left;
        if (this.viewportRect.style.top !== top) this.viewportRect.style.top = top;
        if (this.viewportRect.style.width !== width) this.viewportRect.style.width = width;
        if (this.viewportRect.style.height !== height) this.viewportRect.style.height = height;
    }

    private startDrag(clientX: number, clientY: number): void {
        const chart = this.chart;
        if (!chart || !this.bounds) return;
        const rect = this.map.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const px = (clientX - rect.left) / rect.width;
        const py = (clientY - rect.top) / rect.height;
        const b = this.bounds;
        const vp = chart.getViewport();
        const size = chart.getViewportSize();
        const cx = b.x + px * b.width;
        const cy = b.y + py * b.height;
        const viewX = -vp.x / vp.zoom;
        const viewY = -vp.y / vp.zoom;
        if (cx < viewX || cx > viewX + size.width / vp.zoom ||
            cy < viewY || cy > viewY + size.height / vp.zoom) {
            chart.setCenter(cx, cy);
        }
        this.dragPoint = { x: clientX, y: clientY };
    }

    private dragTo(clientX: number, clientY: number): void {
        const chart = this.chart;
        const point = this.dragPoint;
        const bounds = this.bounds;
        if (!chart || !point || !bounds) return;
        const rect = this.map.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const vp = chart.getViewport();
        const size = chart.getViewportSize();
        this.dragPoint = { x: clientX, y: clientY };
        chart.setCenter(
            (size.width / 2 - vp.x) / vp.zoom + (clientX - point.x) * bounds.width / rect.width,
            (size.height / 2 - vp.y) / vp.zoom + (clientY - point.y) * bounds.height / rect.height,
        );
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