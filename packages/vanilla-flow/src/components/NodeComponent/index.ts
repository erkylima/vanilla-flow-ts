import { addClickOutsideListener } from "../../util/builder";
import { FlowChart } from "../FlowChart/index";
import { signal, batch } from "../../core/store";

export type NodeOrientation = 'horizontal' | 'vertical';

export interface NodeProps {
    id: number;
    x: number;
    y: number;
    inputs: number;
    outputs: number;
    /** 'horizontal' (default): ports nos lados; 'vertical': inputs no topo, outputs na base */
    orientation?: NodeOrientation;
    header?: string;
    content?: string;
    flowChart?: FlowChart;
    cssImports?: string[];
    iconCss?: string;
    nodeCss?: string;
    nodeHoverCss?: string;
    nodeActiveCss?: string;
    headerCss?: string;
    contentCss?: string;
    /** declarações CSS extras aplicadas dentro da barrinha do port de entrada */
    inputCss?: string;
    /** declarações CSS extras aplicadas dentro do port de saída (círculo) */
    outputCss?: string;
    /** substitui o render dos ports: retorna HTML (string) ou elemento pronto */
    renderPort?: (kind: 'input' | 'output', index: number) => string | HTMLElement;
    data?: Record<string, any>; // Added to store node information
    width?: number;
    height?: number;
}

export class NodeComponent extends HTMLElement {
    props: NodeProps;
    private offsetX: number = 0;
    private offsetY: number = 0;
    private initialX: number = 0;
    private initialY: number = 0;
    private initialNodeX: number = 0;
    private initialNodeY: number = 0;
    public __touchDragStartX: number = 0;
    public __touchDragStartY: number = 0;
    public __origX: number = 0;
    public __origY: number = 0;
    public inputsElement: Array<HTMLElement> = new Array<HTMLElement>();
    public outputsElement: Array<HTMLElement> = new Array<HTMLElement>();
    private isDragging: boolean = false;
    private isResizing: boolean = false;
    private resizeStartX: number = 0;
    private resizeStartY: number = 0;
    private resizeStartWidth: number = 0;
    private resizeStartHeight: number = 0;
    private resizerElement!: HTMLElement;
    private readonly shadow: ShadowRoot;
    // listeners do window com identidade estável: bind() a cada chamada
    // fazia removeEventListener não remover nada (vazamento a cada drag)
    private readonly onWindowMouseMove: EventListener;
    private readonly onWindowMouseUp: EventListener;
    // posição como núcleo reativo: subscribers (edges, UI derivada) coalescem
    // em um pass por flush — sem recálculo por escrita
    readonly positionX = signal(0);
    readonly positionY = signal(0);
    private lastTransform = '';
    private readonly applyPosition = (): void => {
        // diff da string: redraw com o mesmo transform não escreve nada
        const next = `translate(${this.positionX.get()}px, ${this.positionY.get()}px)`;
        const last = this.lastTransform;
        if (next === last) return;
        this.lastTransform = next;
        this.style.transform = next;
    };

    constructor(props: NodeProps) {
        super();
        this.id = props.id + "";
        this.shadow = this.attachShadow({ mode: 'open' });
        // cast: handler de MouseEvent guardado na assinatura EventListener de
        // addEventListener/removeEventListener (checagem contravariante de strict)
        this.onWindowMouseMove = this.onMouseMove.bind(this) as EventListener;
        this.onWindowMouseUp = this.onMouseUp.bind(this) as EventListener;
        this.props = props;
        this.positionX.subscribe(this.applyPosition);
        this.positionY.subscribe(this.applyPosition);
        this.setPosition(props.x, props.y);
        // seed: setPosition(0,0) é no-op (Object.is), mas o transform precisa
        // existir desde a origem
        this.applyPosition();
        this.render();
        this.populateInputPoints(this.props.inputs);
        this.populateOutputPoints(this.props.outputs);
    }

    private isActive: boolean = false;

    connectedCallback() {
        // classList, não className = '': o click pós-mouseup do marquee
        // apagaria a classe 'selected' dos nodes selecionados
        addClickOutsideListener(this.shadow, () => {
            this.classList.remove('active');
            this.isActive = false;
        });
        this.addEventListener('dblclick', () => {
            const activate = !this.isActive;
            this.classList.toggle('active', activate);
            this.isActive = activate;
        });
        this.addEventListener('mousedown', this.onMouseDown.bind(this));
    }

    populateInputPoints(length: number) {
        for (let i = 0; i < length; i++) {
            const custom = this.props.renderPort?.('input', i);
            const element = custom instanceof HTMLElement ? custom : document.createElement("div");
            if (!custom) {
                element.className = 'input';
            } else if (typeof custom === 'string') {
                element.className = 'port-custom';
                element.innerHTML = custom;
            } else {
                // o elemento customizado herda pointer-events: none de .inputs;
                // religa para o clique que inicia/encerra uma conexão funcionar
                element.style.pointerEvents = 'all';
            }

            element.addEventListener("mouseup", (e) => {
                e.preventDefault();
                if (this.props.flowChart?.edgesComponent?.hasNewEdge)
                    this.endNewEdge(e, i);
            });
            this.inputsElement.push(element);
            this.shadow.querySelector(".inputs")?.appendChild(element);
        }
    }

    populateOutputPoints(length: number) {
        for (let i = 0; i < length; i++) {
            const custom = this.props.renderPort?.('output', i);
            const element = custom instanceof HTMLElement ? custom : document.createElement("div");
            if (!custom) {
                element.className = 'output';
            } else if (typeof custom === 'string') {
                element.className = 'port-custom';
                element.innerHTML = custom;
            } else {
                element.style.pointerEvents = 'all';
            }

            element.addEventListener("mousedown", (e) => {
                e.stopPropagation();
                this.startNewEdge(e, i);
            });
            this.outputsElement.push(element);
            this.shadow.querySelector(".outputs")?.appendChild(element);
        }
    }

    setPosition(x: number, y: number) {
        // transform em vez de left/top: o movimento vira trabalho do compositor
        // (GPU), não de layout — pan/zoom nem toca nos nodes.
        // props e signals num batch: subscribers (edges) recalculam uma vez
        // por setPosition, não uma por eixo
        this.props.x = x;
        this.props.y = y;
        batch(() => {
            this.positionX.set(x);
            this.positionY.set(y);
        });
    }

    private handleOffsets: { inputs: Array<{ x: number; y: number }>; outputs: Array<{ x: number; y: number }> } | null = null;

    // Offset do handle em coords de fluxo (independente de zoom): medido uma
    // vez após o node entrar no DOM e re-medido só em resize — elimina
    // getBoundingClientRect do hot path de edges
    public getHandleOffset(kind: 'inputs' | 'outputs', index: number): { x: number; y: number } | null {
        if (!this.handleOffsets) {
            if (!this.isConnected) return null;
            const nodeRect = this.getBoundingClientRect();
            const scale = this.props.flowChart?.scale ?? 1;
            const vertical = this.props.orientation === 'vertical';
            // âncora do input é a borda externa do port (esquerda no horizontal,
            // topo no vertical); o output ancora sempre no centro do port
            const measure = (el: HTMLElement, anchorInput: boolean) => {
                const r = el.getBoundingClientRect();
                const centerX = !anchorInput || vertical;
                const anchorTop = anchorInput && vertical;
                return {
                    x: (r.left + (centerX ? r.width / 2 : 0) - nodeRect.left) / scale,
                    y: ((anchorTop ? r.top : r.top + r.height / 2) - nodeRect.top) / scale
                };
            };
            this.handleOffsets = {
                inputs: this.inputsElement.map(el => measure(el, true)),
                outputs: this.outputsElement.map(el => measure(el, false))
            };
        }
        const list = this.handleOffsets[kind];
        return index >= 0 && index < list.length ? list[index] : null;
    }

    private render() {
        const imports = this.props.cssImports
        ? this.props.cssImports.map(cssImport => `@import url('${cssImport}');`).join('\n')
        : '';
        // vertical: ports lado a lado (row), inputs ancorados no topo e outputs na base
        const vertical = this.props.orientation === 'vertical';
        const inputPlacement = vertical
            ? 'left: 50%; top: calc(12px * -0.1); flex-direction: row;'
            : 'left: calc(12px * -0.1); top: 50%; flex-direction: column;';
        const outputPlacement = vertical
            ? 'left: 50%; bottom: calc(12px * -1.5); flex-direction: row;'
            : 'right: calc(12px * -1.5); top: 50%; flex-direction: column;';
        this.shadow.innerHTML = `
            <style>               
                ${imports}
                :host {
                    display: flex;
                    flex-direction: column;
                    position: absolute;
                    left: 0;
                    top: 0;
                    cursor: grab;
                    background-color: white;
                    border: 1px solid #e6d4be;
                    border-radius: 6px;
                    box-shadow: 1px 1px 11px -6px rgba(0, 0, 0, 0.75);
                    user-select: none;
                    z-index: 1;
                    text-align: center;
                    /* o padding afasta o header/content das barras de port,
                       que cruzam a borda do node; border-box mantém o
                       width nominal de 100px */
                    padding: 6px 10px;
                    box-sizing: border-box;
                    width: 100px;
                    height: auto;
                    transition: border ease 0.2s, box-shadow ease 0.2s;
                    align-content: center;
                    align-items: center;
                    ${this.props.nodeCss || ''}
                }
                :host(:hover){
                    box-shadow: 2px 2px 12px -6px rgba(0, 0, 0, 0.75);
                    ${this.props.nodeHoverCss || ''}

                }
                :host(.active) {
                    border: 1px solid var(--vf-accent, #e38c29);
                    z-index: 100;
                    ${this.props.nodeActiveCss || ''}
                }
                :host(.selected) {
                    outline: 2px dashed var(--vf-accent, #e38c29);
                    outline-offset: 3px;
                }
                .resizer {
                    display: none;
                    position: absolute;
                    right: -6px;
                    bottom: -6px;
                    width: 12px;
                    height: 12px;
                    cursor: nwse-resize;
                    background-color: var(--vf-accent, #e38c29);
                    border-radius: 2px;
                    z-index: 2;
                }
                :host(.selected) .resizer {
                    display: block;
                }
                .icon {
                    ${this.props.iconCss || ''}
                }
                .inputs {
                    pointer-events: none;
                    cursor: initial;
                    position: absolute;
                    display: flex;
                    transform: translate(-50%,-50%);
                    ${inputPlacement}
                }
                .input {
                    pointer-events: all;
                    cursor: initial;
                    background-color: #9c9c9c;
                    /* a barrinha acompanha a borda do node: em pé (6×12) nos
                       nodes horizontais (ports nos lados) e deitada (12×6)
                       nos verticais (ports no topo/base) */
                    ${vertical ? 'width: 12px; height: 6px;' : 'width: 6px; height: 12px;'}
                    margin: ${vertical ? '0px 6px' : '6px 0px'};
                    box-shadow: 1px 1px 11px -6px rgba(0, 0, 0, 0.75);
                    ${this.props.inputCss || ''}
                }
                .outputs {
                    pointer-events: none;
                    position: absolute;
                    display: flex;
                    transform: translate(-50%,-50%);
                    ${outputPlacement}
                }
                .output {
                    pointer-events: all;
                    background-color: var(--vf-accent, #e38b29);
                    width: 12px;
                    height: 12px;
                    border-radius: 100%;
                    margin: ${vertical ? '0px 5px' : '5px 0px'};
                    box-shadow: 1px 1px 11px -6px rgba(0, 0, 0, 0.75);
                    ${this.props.outputCss || ''}
                }
                .port-custom {
                    pointer-events: all;
                    cursor: initial;
                    /* o wrapper encolhe no conteúdo e o centraliza: sem isso
                       a linha-box do inline infla a altura e o anchor da edge
                       cai fora do ícone */
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    line-height: 0;
                }
                .header {
                    font-weight: bold;
                    margin-bottom: 5px;
                    width: 100%;
                    ${this.props.headerCss || ''}
                }
                .content {
                    width: 100%;
                    text-align: center;
                    ${this.props.contentCss || ''}
                }
            </style>
            <div class="inputs"></div>
            <div class="header">${this.props.header || ''}</div>
            <div class="content">${this.props.content || ''}</div>
            <div class="outputs"></div>
            <div class="resizer"></div>
        `;
        this.resizerElement = this.shadow.querySelector('.resizer') as HTMLElement;

        if (this.props.width) this.style.width = this.props.width + 'px';
        if (this.props.height) this.style.height = this.props.height + 'px';
    }

    private onMouseDown(event: MouseEvent) {
        event.preventDefault();

        const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
        if (path.includes(this.resizerElement) || event.target === this.resizerElement) {
            event.stopPropagation();
            this.isResizing = true;
            this.resizeStartX = event.clientX;
            this.resizeStartY = event.clientY;
            this.resizeStartWidth = this.offsetWidth || this.props.width || 100;
            this.resizeStartHeight = this.offsetHeight || this.props.height || 40;
            window.addEventListener('mousemove', this.onWindowMouseMove);
            window.addEventListener('mouseup', this.onWindowMouseUp);
            return;
        }

        this.isDragging = true;
        const rect = this.getBoundingClientRect();
        this.offsetX = (event.clientX - rect.left);
        this.offsetY = (event.clientY - rect.top);
        this.initialX = event.clientX;
        this.initialY = event.clientY;
        this.initialNodeX = this.props.x;
        this.initialNodeY = this.props.y;

        window.addEventListener('mousemove', this.onWindowMouseMove);
        window.addEventListener('mouseup', this.onWindowMouseUp);

        if (this.props.flowChart) {
            this.props.flowChart.notifyNodeDragging(true);
            this.props.flowChart.dispatchEvent(new CustomEvent('nodeDragStart', { bubbles: true, composed: true, detail: { node: this, shiftKey: event.shiftKey } }));
        }
    }

    private onMouseMove(event: MouseEvent) {
        const scale = (this.props.flowChart?.scale ?? 1);

        if (this.isResizing) {
            const dx = (event.clientX - this.resizeStartX) / scale;
            const dy = (event.clientY - this.resizeStartY) / scale;
            const width = Math.max(60, this.resizeStartWidth + dx);
            const height = Math.max(40, this.resizeStartHeight + dy);
            this.props.width = Math.round(width);
            this.props.height = Math.round(height);
            this.style.width = this.props.width + 'px';
            this.style.height = this.props.height + 'px';
            // handles mudam de lugar com o tamanho: o cache de offsets expira
            this.handleOffsets = null;
            this.props.flowChart?.edgesComponent?.updateEdgesForNode(this);
            return;
        }

        if (!this.isDragging) return;
        const dx = (event.clientX - this.initialX) / scale;
        const dy = (event.clientY - this.initialY) / scale;
        const snapped = this.props.flowChart?.snapPosition(this.initialNodeX + dx, this.initialNodeY + dy)
            ?? { x: this.initialNodeX + dx, y: this.initialNodeY + dy };
        // setPosition é dono de props + signals; edges reagem pela subscription
        // (um pass por flush) — sem chamada imperativa aqui
        this.setPosition(snapped.x, snapped.y);
        this.props.flowChart?.dispatchEvent(new CustomEvent('nodeDrag', { bubbles: true, composed: true, detail: { node: this, dx: snapped.x - this.initialNodeX, dy: snapped.y - this.initialNodeY } }));
    }

    private onMouseUp(event: MouseEvent) {
        if (this.isResizing) {
            this.isResizing = false;
            window.removeEventListener('mousemove', this.onWindowMouseMove);
            window.removeEventListener('mouseup', this.onWindowMouseUp);
            this.props.flowChart?.dispatchEvent(new CustomEvent('nodeResizeEnd', { bubbles: true, composed: true, detail: { node: this } }));
            return;
        }
        if (!this.isDragging) return;
        this.isDragging = false;
        this.offsetX = 0;
        this.offsetY = 0;
        this.initialNodeX = 0;
        this.initialNodeY = 0;
        this.initialX = 0;
        this.initialY = 0;
        window.removeEventListener('mousemove', this.onWindowMouseMove);
        window.removeEventListener('mouseup', this.onWindowMouseUp);
        this.props.flowChart?.dispatchEvent(new CustomEvent('nodeDragEnd', { bubbles: true, composed: true, detail: { node: this } }));
    }

    startNewEdge(event: MouseEvent, outputIndex: number) {
        this.props.flowChart!.edgesComponent.hasNewEdge = true;
        this.props.flowChart!.edgesComponent.startNewEdgeFromNode(this, outputIndex);
    }

    endNewEdge(event: MouseEvent, inputIndex: number) {
        this.props.flowChart!.edgesComponent.endNewEdgeAtNode(this, inputIndex);
    }

    public getData(): Record<string, any> | undefined {
        return this.props.data;
    }

    public setData(data: Record<string, any>): void {
        this.props.data = data;
    }
}

customElements.define("node-component", NodeComponent);
