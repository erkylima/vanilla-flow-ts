export type PanelPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export class FlowPanels extends HTMLElement {
    static observedAttributes = ['position'];

    public position: PanelPosition = 'top-left';

    private readonly shadow: ShadowRoot;
    private readonly panel: HTMLElement;

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = `
            :host { display: block; z-index: 10; pointer-events: auto; max-width: 320px; }
            .panel {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                padding: 8px 12px;
                background: var(--vf-surface, #FAFAF7);
                border: 1px solid var(--vf-ink, #1D2530);
                border-radius: 6px;
                box-shadow: var(--vf-shadow, 0 1px 4px rgba(29, 37, 48, 0.18));
                color: var(--vf-ink, #1D2530);
                font: 12px/1.4 var(--vf-font, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
                pointer-events: auto;
            }
            ::slotted(*) { pointer-events: auto; }
        `;
        this.shadow.appendChild(style);
        this.panel = document.createElement('div');
        this.panel.className = 'panel';
        const slot = document.createElement('slot');
        this.panel.appendChild(slot);
        this.shadow.appendChild(this.panel);
        this.applyStyles();
    }

    connectedCallback(): void {
        this.applyStyles();
    }

    attributeChangedCallback(_name: string, _oldValue: string | null, value: string | null): void {
        if (value && ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(value)) {
            this.position = value as PanelPosition;
            this.applyStyles();
        }
    }

    private applyStyles(): void {
        this.style.position = 'absolute';
        this.style.zIndex = '10';
        this.style.left = this.position.includes('left') ? '16px' : '';
        this.style.right = this.position.includes('right') ? '16px' : '';
        this.style.top = this.position.startsWith('top') ? '16px' : '';
        this.style.bottom = this.position.startsWith('bottom') ? '16px' : '';
    }
}

customElements.define('flow-panels', FlowPanels);