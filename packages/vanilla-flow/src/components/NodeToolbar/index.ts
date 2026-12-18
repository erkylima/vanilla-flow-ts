import type { FlowChart } from '../FlowChart/index';
import type { NodeComponent } from '../NodeComponent/index';

export type NodeToolbarPosition = 'top' | 'bottom' | 'left' | 'right';

export interface NodeToolbarOptions {
    position?: NodeToolbarPosition;
    offset?: number;
}

const SYNC_EVENTS = ['move', 'moveEnd', 'wheel', 'touchmove', 'viewportChange', 'nodeDrag', 'nodeDragEnd', 'nodeResizeEnd', 'selectionChange'];

export class FlowNodeToolbar extends HTMLElement {
    static observedAttributes = ['position', 'offset'];

    public position: NodeToolbarPosition = 'top';
    public offset: number = 12;

    private readonly shadow: ShadowRoot;
    private chart: FlowChart | null = null;

    constructor(options: NodeToolbarOptions = {}) {
        super();
        if (options.position) this.position = options.position;
        if (options.offset !== undefined) this.offset = options.offset;

        this.shadow = this.attachShadow({ mode: 'open' });
        const style = document.createElement('style');
        style.textContent = `
            :host {
                /* sem display: a visibilidade é alternada via inline style em
                   refresh(); um display no :host sobrescreveria o inline '' */
                position: absolute;
                z-index: 20;
                pointer-events: auto;
            }
            .toolbar {
                display: inline-flex;
                gap: 4px;
                padding: 4px;
                background: var(--vf-ink, #1D2530);
                border-radius: 6px;
                box-shadow: var(--vf-shadow-strong, 0 2px 8px rgba(29, 37, 48, 0.35));
            }
            ::slotted(button) {
                border: none;
                background: transparent;
                color: var(--vf-surface, #FAFAF7);
                font: 12px var(--vf-font, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
                padding: 4px 8px;
                border-radius: 4px;
                cursor: pointer;
            }
            ::slotted(button:hover) { background: var(--vf-accent, #E38B29); }
        `;
        this.shadow.appendChild(style);
        const toolbar = document.createElement('div');
        toolbar.className = 'toolbar';
        const slot = document.createElement('slot');
        toolbar.appendChild(slot);
        this.shadow.appendChild(toolbar);

        this.style.display = 'none';
    }

    connectedCallback(): void {
        this.chart = this.closest('flow-chart');
        if (!this.chart) return;
        SYNC_EVENTS.forEach(event => {
            this.chart!.addEventListener(event, this.refresh);
        });
        this.refresh();
    }

    disconnectedCallback(): void {
        if (this.chart) {
            SYNC_EVENTS.forEach(event => {
                this.chart!.removeEventListener(event, this.refresh);
            });
        }
        this.chart = null;
    }

    attributeChangedCallback(_name: string, _oldValue: string | null, value: string | null): void {
        if (value === null) return;
        if (['top', 'bottom', 'left', 'right'].includes(value)) {
            this.position = value as NodeToolbarPosition;
        }
        const offset = Number(value);
        if (!Number.isNaN(offset)) this.offset = offset;
        this.refresh();
    }

    private refresh = (): void => {
        const chart = this.chart;
        if (!chart) return;
        const selection = chart.getSelection();
        const anchors = selection.nodes;
        if (anchors.length === 0) {
            this.style.display = 'none';
            return;
        }

        const vp = chart.getViewport();
        const anchor = anchors[anchors.length - 1] as NodeComponent;
        const nodeW = (anchor.offsetWidth || 120) * vp.zoom;
        const nodeH = (anchor.offsetHeight || 60) * vp.zoom;
        const nodeLeft = vp.x + anchor.props.x * vp.zoom;
        const nodeTop = vp.y + anchor.props.y * vp.zoom;
        const tw = this.offsetWidth || 120;
        const th = this.offsetHeight || 36;

        this.style.display = '';

        if (this.position === 'top' || this.position === 'bottom') {
            this.style.left = `${nodeLeft + nodeW / 2 - tw / 2}px`;
            this.style.top = this.position === 'top'
                ? `${nodeTop - th - this.offset}px`
                : `${nodeTop + nodeH + this.offset}px`;
        } else {
            this.style.top = `${nodeTop + nodeH / 2 - th / 2}px`;
            this.style.left = this.position === 'left'
                ? `${nodeLeft - tw - this.offset}px`
                : `${nodeLeft + nodeW + this.offset}px`;
        }
    };
}

customElements.define('flow-node-toolbar', FlowNodeToolbar);