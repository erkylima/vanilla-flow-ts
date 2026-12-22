import type { FlowChart } from '../FlowChart/index';

export type BackgroundType = 'dots' | 'lines' | 'grid';

export interface BackgroundOptions {
    type?: BackgroundType;
    color?: string;
    size?: number;
    thickness?: number;
}

const SYNC_EVENTS = ['move', 'moveEnd', 'wheel', 'touchmove', 'viewportChange'];

export class FlowBackground extends HTMLElement {
    static observedAttributes = ['type', 'color', 'size', 'thickness'];

    public type: BackgroundType = 'dots';
    public color: string = 'var(--vf-background-color, rgba(29, 37, 48, 0.35))';
    public size: number = 30;
    public thickness: number = 1;

    private readonly shadow: ShadowRoot;
    private readonly pattern: HTMLElement;
    private chart: FlowChart | null = null;
    private readonly onEvent: () => void;
    // cache de diff: pan muda a posição, zoom o tamanho — o que é idêntico
    // não reescreve o DOM (cada write invalidaria o paint do padrão)
    private lastBgPos = '';
    private lastBgSize = '';
    private lastPatternKey = '';

    constructor(options: BackgroundOptions = {}) {
        super();
        this.type = options.type ?? this.type;
        if (options.color !== undefined) this.color = options.color;
        if (options.size !== undefined) this.size = options.size;
        if (options.thickness !== undefined) this.thickness = options.thickness;
        this.style.position = 'absolute';
        this.style.top = '0';
        this.style.left = '0';
        this.style.width = '100%';
        this.style.height = '100%';
        this.style.pointerEvents = 'none';
        this.style.zIndex = '-1';

        this.shadow = this.attachShadow({ mode: 'open' });
        this.pattern = document.createElement('div');
        this.pattern.className = 'pattern';
        this.shadow.appendChild(this.pattern);
        this.onEvent = () => this.syncPosition();
    }

    connectedCallback(): void {
        this.chart = this.closest('flow-chart');
        if (!this.chart) return;
        this.applyPattern();
        this.syncPosition();
        SYNC_EVENTS.forEach(event => {
            this.chart!.addEventListener(event, this.onEvent);
        });
    }

    disconnectedCallback(): void {
        if (!this.chart) return;
        SYNC_EVENTS.forEach(event => {
            this.chart!.removeEventListener(event, this.onEvent);
        });
        this.chart = null;
    }

    attributeChangedCallback(_name: string, _oldValue: string | null, value: string | null): void {
        if (value === null || !this.pattern) return;
        if (this.type !== undefined && (value === 'dots' || value === 'lines' || value === 'grid')) {
            this.type = value;
        }
        if (_name === 'color') this.color = value;
        if (_name === 'size') this.size = Number(value);
        if (_name === 'thickness') this.thickness = Number(value);
        this.applyPattern();
        this.syncPosition();
    }

    private syncPosition(): void {
        if (!this.chart) return;
        const { x, y, zoom } = this.chart.getViewport();
        const pos = `${x}px ${y}px`;
        if (pos !== this.lastBgPos) {
            this.lastBgPos = pos;
            this.pattern.style.backgroundPosition = pos;
        }
        const sizeCss = this.backgroundSizeCss(zoom);
        if (sizeCss !== this.lastBgSize) {
            this.lastBgSize = sizeCss;
            this.pattern.style.backgroundSize = sizeCss;
        }
    }

    private backgroundSizeCss(zoom: number): string {
        const size = Math.max(4, this.size) * Math.max(0.01, zoom);
        if (this.type === 'dots' || this.type === 'lines') {
            return `${size}px ${size}px`;
        }
        const major = size * 5;
        return `${major}px ${major}px, ${major}px ${major}px, ${size}px ${size}px, ${size}px ${size}px`;
    }

    private applyPattern(): void {
        const key = `${this.type}|${this.color}|${this.size}|${this.thickness}`;
        if (key === this.lastPatternKey) return;
        this.lastPatternKey = key;
        this.pattern.style.cssText = this.patternCss();
        // o cssText resetou o background-size para o valor base: o zoomado
        // precisa ser reaplicado no próximo syncPosition
        this.lastBgSize = '';
    }

    private patternCss(): string {
        const size = Math.max(4, this.size);
        const t = Math.max(1, this.thickness);
        const color = this.color;

        if (this.type === 'dots') {
            return [
                'width: 100%; height: 100%;',
                `background-image: radial-gradient(circle, ${color} ${t}px, transparent ${t}px);`,
                `background-size: ${size}px ${size}px;`,
            ].join(' ');
        }

        const hLine = `linear-gradient(to bottom, ${color} ${t}px, transparent ${t}px)`;
        const vLine = `linear-gradient(to right, ${color} ${t}px, transparent ${t}px)`;

        if (this.type === 'lines') {
            return [
                'width: 100%; height: 100%;',
                `background-image: ${vLine}, ${hLine};`,
                `background-size: ${size}px ${size}px, ${size}px ${size}px;`,
            ].join(' ');
        }

        // grid: linhas fortes a cada size*5 e linhas menores entre elas
        const major = size * 5;
        return [
            'width: 100%; height: 100%;',
            `background-image: ${hLine}, ${vLine}, ${hLine}, ${vLine};`,
            `background-size: ${major}px ${major}px, ${major}px ${major}px, ${size}px ${size}px, ${size}px ${size}px;`,
        ].join(' ');
    }
}

customElements.define('flow-background', FlowBackground);