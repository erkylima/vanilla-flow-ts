import type { FlowChart } from '../FlowChart/index';

export type ControlsOrientation = 'horizontal' | 'vertical';

export interface ControlsOptions {
    orientation?: ControlsOrientation;
    showZoom?: boolean;
    showFitView?: boolean;
    showLock?: boolean;
    position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}

const ICONS: Record<string, string> = {
    zoomIn: '<circle cx="11" cy="11" r="7"></circle><line x1="16.5" y1="16.5" x2="21" y2="21"></line><line x1="8" y1="11" x2="14" y2="11"></line><line x1="11" y1="8" x2="11" y2="14"></line>',
    zoomOut: '<circle cx="11" cy="11" r="7"></circle><line x1="16.5" y1="16.5" x2="21" y2="21"></line><line x1="8" y1="11" x2="14" y2="11"></line>',
    fitView: '<path d="M4 9V4h5"></path><path d="M15 4h5v5"></path><path d="M20 15v5h-5"></path><path d="M9 20H4v-5"></path>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 8 0v3"></path>',
    unlock: '<rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V8a4 4 0 0 1 7-2.6"></path>',
};

function button(label: string, icon: string): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${icon}</svg>`;
    return btn;
}

export class FlowControls extends HTMLElement {
    static observedAttributes = ['position'];

    public orientation: ControlsOrientation = 'horizontal';
    public position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' = 'bottom-left';
    private showZoom = true;
    private showFitView = true;
    private showLock = true;
    private locked = false;

    private readonly shadow: ShadowRoot;
    private chart: FlowChart | null = null;

    constructor(options: ControlsOptions = {}) {
        super();
        if (options.orientation) this.orientation = options.orientation;
        if (options.position) this.position = options.position;
        if (options.showZoom !== undefined) this.showZoom = options.showZoom;
        if (options.showFitView !== undefined) this.showFitView = options.showFitView;
        if (options.showLock !== undefined) this.showLock = options.showLock;

        this.shadow = this.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = `
            :host { display: block; z-index: 10; pointer-events: auto; }
            .bar {
                display: flex;
                gap: 4px;
                flex-direction: var(--vf-controls-direction, row);
                padding: 4px;
                background: var(--vf-surface, #FAFAF7);
                border: 1px solid var(--vf-ink, #1D2530);
                border-radius: 6px;
                box-shadow: var(--vf-shadow, 0 1px 4px rgba(29, 37, 48, 0.18));
            }
            button {
                width: 28px;
                height: 28px;
                display: flex;
                align-items: center;
                justify-content: center;
                border: none;
                background: transparent;
                color: var(--vf-ink, #1D2530);
                border-radius: 4px;
                cursor: pointer;
                padding: 0;
            }
            button:hover { background: var(--vf-hover-bg, rgba(29, 37, 48, 0.08)); }
            button.active { background: var(--vf-accent, #E38B29); color: var(--vf-surface, #FAFAF7); }
            svg { width: 18px; height: 18px; }
        `;
        this.shadow.appendChild(style);

        const bar = document.createElement('div');
        bar.className = 'bar';
        this.shadow.appendChild(bar);

        if (this.showZoom) {
            const zoomIn = button('Aumentar zoom', ICONS.zoomIn);
            zoomIn.addEventListener('click', () => this.chart?.zoomIn());
            const zoomOut = button('Diminuir zoom', ICONS.zoomOut);
            zoomOut.addEventListener('click', () => this.chart?.zoomOut());
            bar.appendChild(zoomIn);
            bar.appendChild(zoomOut);
        }
        if (this.showFitView) {
            const fit = button('Ajustar à tela', ICONS.fitView);
            fit.addEventListener('click', () => this.chart?.fitView());
            bar.appendChild(fit);
        }
        if (this.showLock) {
            const lock = button('Bloquear interações', ICONS.lock);
            lock.addEventListener('click', () => this.toggleLock(lock));
            bar.appendChild(lock);
        }
    }

    connectedCallback(): void {
        this.chart = this.closest('flow-chart');
        this.applyStyles();
    }

    attributeChangedCallback(name: string, _oldValue: string | null, value: string | null): void {
        if (name === 'position' && value && ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(value)) {
            this.position = value as FlowControls['position'];
            this.applyStyles();
        }
    }

    private toggleLock(lockBtn: HTMLButtonElement): void {
        this.locked = !this.locked;
        lockBtn.classList.toggle('active', this.locked);
        lockBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">${this.locked ? ICONS.lock : ICONS.unlock}</svg>`;
        const label = this.locked ? 'Desbloquear interações' : 'Bloquear interações';
        lockBtn.title = label;
        lockBtn.setAttribute('aria-label', label);
        if (!this.chart) return;
        // bloquear o diagrama; os controles seguem clicáveis porque reativam pointer-events
        this.chart.wrapper.style.pointerEvents = this.locked ? 'none' : '';
        this.chart.locked = this.locked;
    }

    private applyStyles(): void {
        this.style.position = 'absolute';
        this.style.zIndex = '10';
        this.style.left = this.position.includes('left') ? '16px' : '';
        this.style.right = this.position.includes('right') ? '16px' : '';
        this.style.top = this.position.startsWith('top') ? '16px' : '';
        this.style.bottom = this.position.startsWith('bottom') ? '16px' : '';
        const bar = this.shadow.querySelector('.bar') as HTMLElement | null;
        if (bar) {
            bar.style.setProperty('--vf-controls-direction', this.orientation === 'vertical' ? 'column' : 'row');
        }
    }
}

customElements.define('flow-controls', FlowControls);