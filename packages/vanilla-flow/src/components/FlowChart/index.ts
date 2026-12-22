import { NodeComponent, NodeProps } from "../NodeComponent/index";
import { EdgesComponent, Edge, type EdgeProps, type EdgeAnimation } from "../EdgesComponent/index";
import { FlowBackground, type BackgroundOptions } from "../Background/index";
import type { EdgeType } from "../../util/pathUtils";
import type { XYPosition } from "../../util/pathUtils";
import { screenToFlowCoords, flowToScreenCoords, type TransformConfig } from "../../util/transformUtils";
import { batch } from "../../core/store";

export type { EdgeType };

const DEFAULT_BACKGROUND_SIZE = 30;

export interface Viewport {
    x: number;
    y: number;
    zoom: number;
}

export interface Bounds {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface FitViewOptions {
    padding?: number;
    minZoom?: number;
    maxZoom?: number;
}

export interface ConnectParams {
    source: NodeComponent;
    target: NodeComponent;
    sourceHandle: number;
    targetHandle: number;
}

export interface Selection {
    nodes: NodeComponent[];
    edges: Edge[];
}

export interface FlowEdgeDefinition {
    source: NodeComponent | number | string;
    target: NodeComponent | number | string;
    sourceHandle?: number;
    targetHandle?: number;
    id?: string;
    type?: EdgeType;
    data?: any;
    label?: string;
    animation?: EdgeAnimation;
    /** false: a edge é só a linha entre os ports — sem ponta de seta no target */
    arrow?: boolean;
}

export interface FlowChartConfig {
    nodes: NodeProps[];
    edges: { startNodeIndex: number; endNodeIndex: number; inputTarget: number; outputTarget: number; edgeIndex?: string; type?: EdgeType; data?: any; label?: string; animation?: EdgeAnimation; arrow?: boolean }[];
    edgeCss?: CSSStyleSheet;
    flowCss?: string;
    cssImports?: string[];
    nodeCss?: string;
    headerCss?: string;
    contentCss?: string;
    inputCss?: string;
    outputCss?: string;
    onNodeClick?: (node: NodeComponent) => void;
    onEdgeClick?: (edge: { startNodeIndex: number; endNodeIndex: number; inputTarget: number; outputTarget: number; edgeIndex?: string; data?: any }) => void;
    onConnect?: (params: ConnectParams) => void;
    validateConnection?: (params: ConnectParams) => boolean;
    snapToGrid?: boolean;
    snapGrid?: [number, number];
    background?: 'dots' | 'lines' | 'grid' | false | BackgroundOptions;
    theme?: Record<string, string>;
}

export class FlowChart extends HTMLElement {
    private readonly nodes: NodeComponent[] = [];
    edgesComponent!: EdgesComponent;
    board!: HTMLElement;
    wrapper!: HTMLElement;
    scale: number = 1;
    translateX: number = 0;
    translateY: number = 0;
    private isPanning: boolean = false;
    private startX: number = 0;
    private startY: number = 0;
    private isDraggingNode: boolean = false;
    private config: FlowChartConfig;

    public onNodeClick?: (node: NodeComponent) => void;
    public onEdgeClick?: (edge: { startNodeIndex: number; endNodeIndex: number; inputTarget: number; outputTarget: number; edgeIndex?: string; data?: any }) => void;

    // Touch state for panning
    private isTouchPanning: boolean = false;
    private touchStartX: number = 0;
    private touchStartY: number = 0;

    // Pinch zoom
    private pinchStartDistance: number = 0;
    private pinchStartZoom: number = 1;

    // Selection
    private readonly selectedNodes = new Set<NodeComponent>();
    private readonly selectedEdges = new Set<Edge>();

    // Multi-drag
    private multiDrag: Map<NodeComponent, { x: number; y: number }> | null = null;

    // Marquee
    private marqueeElement: HTMLElement | null = null;
    private marqueeStartX: number = 0;
    private marqueeStartY: number = 0;
    private isMarqueeing: boolean = false;

    // trava de interação (usada pelo FlowControls) — também bloqueia o teclado
    public locked = false;

    constructor(config: FlowChartConfig) {
        super();
        this.config = config;
        this.applyTheme(config.theme);
        this.onNodeClick = config.onNodeClick;
        this.onEdgeClick = config.onEdgeClick;
        this.addEventListener('connect', (event) => {
            config.onConnect?.((event as CustomEvent<ConnectParams>).detail);
        });
        this.render();
        this.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
        this.wrapper.tabIndex = 0;
        this.wrapper.addEventListener('keydown', this.onKeydown.bind(this));
        this.addEventListener('edgeSelect', this.onEdgeSelect.bind(this));
        this.addEventListener('nodeDragStart', this.onNodeDragStart.bind(this));
        this.addEventListener('nodeDrag', this.onNodeDrag.bind(this));
        this.addEventListener('nodeDragEnd', this.onNodeDragEnd.bind(this));
        this.initializeNodes(config.nodes, config.cssImports, config.nodeCss, config.headerCss, config.contentCss, config.inputCss, config.outputCss);
        this.initializeEdges(config.edges);
        // edges reagem à posição dos nodes pelas subscriptions do store:
        // um pass por flush, não um por escrita (o drag coalesceia via batch)
        this.nodes.forEach(node => this.wireNodeReactions(node));
        this.attachNodeClickListeners();
        this.attachEdgeClickListeners();
        this.initializeBackground(config.background);
    }

    private initializeBackground(background: FlowChartConfig['background']): void {
        if (!background) return;
        const options: BackgroundOptions = typeof background === 'string' ? { type: background } : background;
        this.wrapper.appendChild(new FlowBackground(options));
    }

    private applyTheme(theme?: Record<string, string>): void {
        if (!theme) return;
        Object.entries(theme).forEach(([key, value]) => {
            this.style.setProperty(key.startsWith('--') ? key : `--vf-${key}`, value);
        });
    }

    private render() {
        this.innerHTML = `
        <style>
            .wrapper {
                display: block;
                overflow: hidden;
                width: 100%;
                height: 100%;
                position: relative;
                border: 1px solid #ccc;
                cursor: grab;
                ${this.config?.background ? '' : `background-size: ${DEFAULT_BACKGROUND_SIZE}px ${DEFAULT_BACKGROUND_SIZE}px; background-image: radial-gradient(circle, #b8b8b8bf 1px, rgba(0, 0, 0, 0) 1px);`}
                ${this.config?.flowCss || ''}
            }
            .wrapper:active {
                cursor: grabbing;
            }
            .board {
                width: 100%;
                height: 100%;
                position: relative;
                transform-origin: 0 0;
                top: 0;
                left: 0;
            }
            .grabbing {
                cursor: grabbing;
            }
            .marquee {
                position: absolute;
                border: 1px dashed var(--vf-accent, #e38c29);
                background-color: var(--vf-marquee-bg, rgba(227, 140, 41, 0.08));
                pointer-events: none;
                z-index: 50;
            }
        </style>
        <div class="wrapper" style="width: 98vw; height: 80vh;">
            <div class="board"></div>
        </div>
        `;

        this.board = this.querySelector('.board') as HTMLDivElement;
        this.wrapper = this.querySelector('.wrapper') as HTMLDivElement;
        this.wrapper.addEventListener('mousedown', this.onMouseDown.bind(this));
        window.addEventListener('mouseup', this.onMouseUp.bind(this));
        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        this.wrapper.addEventListener('wheel', this.onMouseWheel.bind(this));

        // Touch events for panning
        this.wrapper.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: false });
        this.wrapper.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false });
        this.wrapper.addEventListener('touchend', this.onTouchEnd.bind(this), { passive: false });
    }

    private initializeNodes(nodesConfig: NodeProps[], cssImports?: string[], nodeCss?: string, headerCss?: string, contentCss?: string, inputCss?: string, outputCss?: string) {
        cssImports?.forEach(cssImport => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = cssImport;
            document.head.appendChild(link);
        });
        nodesConfig.forEach(nodeConfig => {
            this.createNodeElement(nodeConfig, cssImports, nodeCss, headerCss, contentCss, inputCss, outputCss);
        });
    }

    private createNodeElement(nodeConfig: NodeProps, cssImports?: string[], nodeCss?: string, headerCss?: string, contentCss?: string, inputCss?: string, outputCss?: string): NodeComponent {
        nodeConfig.flowChart = this;
        nodeConfig.cssImports = cssImports;
        nodeConfig.nodeCss = nodeConfig.nodeCss ? nodeConfig.nodeCss : nodeCss;
        nodeConfig.headerCss = headerCss;
        nodeConfig.contentCss = contentCss;
        nodeConfig.inputCss = nodeConfig.inputCss ? nodeConfig.inputCss : inputCss;
        nodeConfig.outputCss = nodeConfig.outputCss ? nodeConfig.outputCss : outputCss;
        const node = new NodeComponent(nodeConfig);
        this.nodes.push(node);
        this.board?.appendChild(node);

        // Touch events for node dragging
        node.addEventListener('touchstart', (e: TouchEvent) => {
            if (e.touches.length === 1) {
                e.stopPropagation();
                this.isDraggingNode = true;
                this.dispatchEvent(new CustomEvent('nodeDragStart', { bubbles: true, composed: true, detail: { node } }));
                node.__touchDragStartX = e.touches[0].clientX;
                node.__touchDragStartY = e.touches[0].clientY;
                node.__origX = node.props.x;
                node.__origY = node.props.y;
            }
        }, { passive: false });

        node.addEventListener('touchmove', (e: TouchEvent) => {
            if (this.isDraggingNode && e.touches.length === 1) {
                e.preventDefault();
                e.stopPropagation();
                const dx = e.touches[0].clientX - node.__touchDragStartX;
                const dy = e.touches[0].clientY - node.__touchDragStartY;
                const snapped = this.snapPosition(node.__origX + dx / this.scale, node.__origY + dy / this.scale);
                // setPosition é dono de props+signals; edges reagem pela subscription
                node.setPosition(snapped.x, snapped.y);
                this.dispatchEvent(new CustomEvent('nodeDrag', { bubbles: true, composed: true, detail: { node } }));
            }
        }, { passive: false });

        node.addEventListener('touchend', (e: TouchEvent) => {
            if (this.isDraggingNode) {
                e.stopPropagation();
                this.isDraggingNode = false;
                this.dispatchEvent(new CustomEvent('nodeDragEnd', { bubbles: true, composed: true, detail: { node } }));
            }
        }, { passive: false });

        // nodes criados após o init também ganham o wiring (durante
        // initializeNodes o edgesComponent ainda não existe — o construtor
        // cobre esse caso)
        this.wireNodeReactions(node);
        return node;
    }

    // nodes reagem às edges pelo store: os signals de posição notificam
    // EdgesComponent.markNodeDirty — sem chamada imperativa nos hot paths
    private wireNodeReactions(node: NodeComponent): void {
        const edges = this.edgesComponent;
        if (!edges) return;
        node.positionX.subscribe(() => edges.markNodeDirty(node));
        node.positionY.subscribe(() => edges.markNodeDirty(node));
    }

    private initializeEdges(edgesConfig: FlowChartConfig['edges']) {
        const edgeProps: EdgeProps = {
            actives: edgesConfig.map(edgeConfig => ({
                id: edgeConfig.edgeIndex,
                startNode: this.nodes[edgeConfig.startNodeIndex - 1],
                endNode: this.nodes[edgeConfig.endNodeIndex - 1],
                inputTarget: edgeConfig.inputTarget - 1,
                outputTarget: edgeConfig.outputTarget - 1,
                type: edgeConfig.type,
                data: edgeConfig.data,
                label: edgeConfig.label,
                animation: edgeConfig.animation,
                arrow: edgeConfig.arrow
            })),
            flowchart: this
        };

        this.edgesComponent = new EdgesComponent(edgeProps);
        this.board?.appendChild(this.edgesComponent);
    }

    public notifyNodeDragging(isDragging: boolean): void {
        this.isDraggingNode = isDragging;
    }

    private onMouseWheel(event: WheelEvent): void {
        event.preventDefault();

        // offsetX/offsetY são relativos ao event.target (um node sob o cursor),
        // não ao wrapper — o ponteiro precisa ser medido em coords do wrapper
        const rect = this.wrapper.getBoundingClientRect();
        const pointerX = event.clientX - rect.left;
        const pointerY = event.clientY - rect.top;
        const zoomFactor = 0.1;
        const newScale = this.scale * (event.deltaY > 0 ? (1 - zoomFactor) : (1 + zoomFactor));

        if (newScale < 0.1 || newScale > 3) return;

        // zoom ancorado no ponteiro: o ponto de flow sob o cursor fica fixo
        const flowX = (pointerX - this.translateX) / this.scale;
        const flowY = (pointerY - this.translateY) / this.scale;
        this.translateX = pointerX - flowX * newScale;
        this.translateY = pointerY - flowY * newScale;

        this.scale = newScale;

        this.updateTransform();
    }

    private onMouseDown(event: MouseEvent): void {
        if (event.button === 0) {
            const target = event.target as HTMLElement;
            if (!target.closest('node-component, edges-component')) {
                this.startMarquee(event);
            }
            return;
        }
        if (event.button !== 2) return;

        this.isPanning = true;
        this.startX = event.clientX;
        this.startY = event.clientY;

        this.board?.classList.add('grabbing');
        this.dispatchEvent(new CustomEvent('moveStart', { bubbles: true, composed: true }));
        event.stopPropagation();
    }

    private startMarquee(event: MouseEvent): void {
        const rect = this.wrapper.getBoundingClientRect();
        this.isMarqueeing = true;
        this.marqueeStartX = event.clientX - rect.left;
        this.marqueeStartY = event.clientY - rect.top;

        if (!this.marqueeElement) {
            this.marqueeElement = document.createElement('div');
            this.marqueeElement.className = 'marquee';
            this.wrapper.appendChild(this.marqueeElement);
        }
        this.marqueeElement.style.display = 'block';
        this.marqueeElement.style.left = this.marqueeStartX + 'px';
        this.marqueeElement.style.top = this.marqueeStartY + 'px';
        this.marqueeElement.style.width = '0px';
        this.marqueeElement.style.height = '0px';
    }

    private updateMarquee(event: MouseEvent): void {
        const rect = this.wrapper.getBoundingClientRect();
        const currentX = event.clientX - rect.left;
        const currentY = event.clientY - rect.top;
        const x = Math.min(this.marqueeStartX, currentX);
        const y = Math.min(this.marqueeStartY, currentY);
        const width = Math.abs(currentX - this.marqueeStartX);
        const height = Math.abs(currentY - this.marqueeStartY);
        if (this.marqueeElement) {
            this.marqueeElement.style.left = x + 'px';
            this.marqueeElement.style.top = y + 'px';
            this.marqueeElement.style.width = width + 'px';
            this.marqueeElement.style.height = height + 'px';
        }
    }

    private finishMarquee(event: MouseEvent): void {
        const rect = this.wrapper.getBoundingClientRect();
        const currentX = event.clientX - rect.left;
        const currentY = event.clientY - rect.top;
        const x1 = Math.min(this.marqueeStartX, currentX);
        const y1 = Math.min(this.marqueeStartY, currentY);
        const x2 = Math.max(this.marqueeStartX, currentX);
        const y2 = Math.max(this.marqueeStartY, currentY);
        const moved = Math.abs(x2 - x1) > 4 || Math.abs(y2 - y1) > 4;

        if (this.marqueeElement) this.marqueeElement.style.display = 'none';
        this.isMarqueeing = false;

        if (!moved) {
            // clique simples em área vazia: limpa a seleção
            this.clearSelection();
            return;
        }

        const selected: NodeComponent[] = [];
        this.nodes.forEach(node => {
            const nodeRect = node.getBoundingClientRect();
            const nodeLeft = nodeRect.left - rect.left;
            const nodeTop = nodeRect.top - rect.top;
            const intersects = nodeLeft < x2 && nodeLeft + nodeRect.width > x1
                && nodeTop < y2 && nodeTop + nodeRect.height > y1;
            if (intersects) selected.push(node);
        });
        this.setNodeSelection(selected, event.shiftKey);
    }

    private onMouseMove(event: MouseEvent): void {
        if (this.isMarqueeing) {
            this.updateMarquee(event);
            return;
        }
        if (!this.isPanning || this.isDraggingNode) return;
        event.preventDefault();
        const deltaX = event.clientX - this.startX;
        const deltaY = event.clientY - this.startY;
        this.startX = event.clientX;
        this.startY = event.clientY;

        this.translateX += deltaX;
        this.translateY += deltaY;

        this.dispatchEvent(new CustomEvent('move', { bubbles: true, composed: true }));
        this.updateTransform();
    }

    private onMouseUp(event: MouseEvent): void {
        if (this.isMarqueeing) {
            this.finishMarquee(event);
        }
        if (this.isPanning) {
            this.dispatchEvent(new CustomEvent('moveEnd', { bubbles: true, composed: true }));
        }
        this.isPanning = false;
        this.board?.classList.remove('grabbing');
        this.isDraggingNode = false;
    }

    private onTouchStart(event: TouchEvent): void {
        if (event.touches.length === 2) {
            this.isTouchPanning = false;
            this.pinchStartDistance = Math.hypot(
                event.touches[0].clientX - event.touches[1].clientX,
                event.touches[0].clientY - event.touches[1].clientY
            );
            this.pinchStartZoom = this.scale;
            return;
        }
        if (event.touches.length === 1) {
            this.isTouchPanning = true;
            this.touchStartX = event.touches[0].clientX;
            this.touchStartY = event.touches[0].clientY;
            this.board?.classList.add('grabbing');
            this.dispatchEvent(new CustomEvent('moveStart', { bubbles: true, composed: true }));
            event.stopPropagation();
        }
    }

    private onTouchMove(event: TouchEvent): void {
        if (event.touches.length === 2) {
            event.preventDefault();
            const distance = Math.hypot(
                event.touches[0].clientX - event.touches[1].clientX,
                event.touches[0].clientY - event.touches[1].clientY
            );
            if (this.pinchStartDistance === 0) return;
            const newZoom = Math.max(0.1, Math.min(3, this.pinchStartZoom * (distance / this.pinchStartDistance)));
            // zoom ancorado no centro atual da pinça: o ponto de flow sob os
            // dedos fica fixo na tela mesmo que eles se movam durante o gesto
            const rect = this.wrapper.getBoundingClientRect();
            const centerX = (event.touches[0].clientX + event.touches[1].clientX) / 2 - rect.left;
            const centerY = (event.touches[0].clientY + event.touches[1].clientY) / 2 - rect.top;
            const flowX = (centerX - this.translateX) / this.scale;
            const flowY = (centerY - this.translateY) / this.scale;
            this.translateX = centerX - flowX * newZoom;
            this.translateY = centerY - flowY * newZoom;
            this.scale = newZoom;
            this.updateTransform();
            return;
        }
        if (!this.isTouchPanning || this.isDraggingNode || event.touches.length !== 1) return;
        event.preventDefault();
        const deltaX = event.touches[0].clientX - this.touchStartX;
        const deltaY = event.touches[0].clientY - this.touchStartY;
        this.touchStartX = event.touches[0].clientX;
        this.touchStartY = event.touches[0].clientY;

        this.translateX += deltaX;
        this.translateY += deltaY;

        this.dispatchEvent(new CustomEvent('move', { bubbles: true, composed: true }));
        this.updateTransform();
    }

    private onTouchEnd(event: TouchEvent): void {
        this.isTouchPanning = false;
        this.board?.classList.remove('grabbing');
        this.isDraggingNode = false;
    }

    // cache de diff de escritas: pan reescreve posição mas não o zoom — sem
    // diff, cada mousemove invalidava o background do wrapper
    private lastBoardTransform = '';
    private lastBgSize = '';
    private lastBgPosX = '';
    private lastBgPosY = '';

    updateTransform() {
        const transform = `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale})`;
        if (transform !== this.lastBoardTransform) {
            this.lastBoardTransform = transform;
            this.board.style.transform = transform;
        }
        // o padrão de fundo (sem config de background) escala com o zoom
        if (!this.config?.background) {
            const bgSize = `${DEFAULT_BACKGROUND_SIZE * this.scale}px ${DEFAULT_BACKGROUND_SIZE * this.scale}px`;
            if (bgSize !== this.lastBgSize) {
                this.lastBgSize = bgSize;
                this.wrapper.style.backgroundSize = bgSize;
            }
        }
        const posX = `${this.translateX}px`;
        const posY = `${this.translateY}px`;
        if (posX !== this.lastBgPosX) {
            this.lastBgPosX = posX;
            this.wrapper.style.backgroundPositionX = posX;
        }
        if (posY !== this.lastBgPosY) {
            this.lastBgPosY = posY;
            this.wrapper.style.backgroundPositionY = posY;
        }
        // nodes/edges não são tocados: o transform do .board já move a cena inteira
        this.dispatchEvent(new CustomEvent('viewportChange', { bubbles: true, composed: true }));
    }

    // ─── Viewport ────────────────────────────────────────────────────

    public getViewport(): Viewport {
        return { x: this.translateX, y: this.translateY, zoom: this.scale };
    }

    public setViewport(viewport: Partial<Viewport>): void {
        if (viewport.zoom !== undefined) this.scale = Math.max(0.1, Math.min(3, viewport.zoom));
        if (viewport.x !== undefined) this.translateX = viewport.x;
        if (viewport.y !== undefined) this.translateY = viewport.y;
        this.updateTransform();
    }

    public getViewportSize(): { width: number; height: number } {
        return {
            width: this.wrapper?.clientWidth || 0,
            height: this.wrapper?.clientHeight || 0
        };
    }

    public zoomTo(zoom: number, options: { center?: XYPosition } = {}): void {
        const clamped = Math.max(0.1, Math.min(3, zoom));
        const size = this.getViewportSize();
        const centerScreenX = size.width / 2;
        const centerScreenY = size.height / 2;

        if (options.center) {
            this.translateX = centerScreenX - options.center.x * clamped;
            this.translateY = centerScreenY - options.center.y * clamped;
        } else {
            const flowX = (centerScreenX - this.translateX) / this.scale;
            const flowY = (centerScreenY - this.translateY) / this.scale;
            this.translateX = centerScreenX - flowX * clamped;
            this.translateY = centerScreenY - flowY * clamped;
        }
        this.scale = clamped;
        this.updateTransform();
    }

    public zoomIn(options?: { factor?: number }): void {
        this.zoomTo(this.scale * (options?.factor ?? 1.2));
    }

    public zoomOut(options?: { factor?: number }): void {
        this.zoomTo(this.scale / (options?.factor ?? 1.2));
    }

    public setCenter(x: number, y: number, zoom?: number): void {
        if (zoom !== undefined) {
            this.zoomTo(zoom);
        }
        const size = this.getViewportSize();
        this.translateX = size.width / 2 - x * this.scale;
        this.translateY = size.height / 2 - y * this.scale;
        this.updateTransform();
    }

    public getNodesBounds(): Bounds | null {
        if (this.nodes.length === 0) return null;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        this.nodes.forEach(node => {
            minX = Math.min(minX, node.props.x);
            minY = Math.min(minY, node.props.y);
            maxX = Math.max(maxX, node.props.x + (node.offsetWidth || 100));
            maxY = Math.max(maxY, node.props.y + (node.offsetHeight || 40));
        });
        return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
    }

    public fitBounds(bounds: Bounds, options: FitViewOptions = {}): boolean {
        const { padding = 20, minZoom = 0.1, maxZoom = 3 } = options;
        const size = this.getViewportSize();
        if (!size.width || !size.height || bounds.width <= 0 || bounds.height <= 0) return false;

        const zoom = Math.min(
            (size.width - padding * 2) / bounds.width,
            (size.height - padding * 2) / bounds.height
        );
        const clamped = Math.max(minZoom, Math.min(maxZoom, zoom));

        this.scale = clamped;
        this.translateX = size.width / 2 - (bounds.x + bounds.width / 2) * clamped;
        this.translateY = size.height / 2 - (bounds.y + bounds.height / 2) * clamped;
        this.updateTransform();
        return true;
    }

    public fitView(options: FitViewOptions = {}): boolean {
        const bounds = this.getNodesBounds();
        if (!bounds) return false;
        return this.fitBounds(bounds, options);
    }

    public screenToFlowPosition(position: { x: number; y: number }): XYPosition {
        const transform: TransformConfig = { scale: this.scale, translateX: this.translateX, translateY: this.translateY };
        return screenToFlowCoords(position.x, position.y, this.wrapper.getBoundingClientRect(), transform);
    }

    public flowToScreenPosition(position: XYPosition): { x: number; y: number } {
        const transform: TransformConfig = { scale: this.scale, translateX: this.translateX, translateY: this.translateY };
        return flowToScreenCoords(position.x, position.y, transform);
    }

    // ─── Nodes ───────────────────────────────────────────────────────

    public getNodes(): NodeComponent[] {
        return [...this.nodes];
    }

    public getNode(idOrElement: number | string | NodeComponent): NodeComponent | undefined {
        if (idOrElement instanceof NodeComponent) {
            return this.nodes.includes(idOrElement) ? idOrElement : undefined;
        }
        return this.nodes.find(node => String(node.props.id) === String(idOrElement) || node.id === String(idOrElement));
    }

    public addNode(nodeProps: NodeProps): NodeComponent {
        const node = this.createNodeElement(nodeProps, nodeProps.cssImports, nodeProps.nodeCss, nodeProps.headerCss, nodeProps.contentCss, nodeProps.inputCss, nodeProps.outputCss);
        this.notifyNodesChange();
        return node;
    }

    public addNodes(nodesProps: NodeProps[]): NodeComponent[] {
        return nodesProps.map(props => this.addNode(props));
    }

    public updateNode(idOrElement: number | string | NodeComponent, updates: { x?: number; y?: number; data?: Record<string, any> }): boolean {
        const node = this.getNode(idOrElement);
        if (!node) return false;
        batch(() => this.applyNodeUpdates(node, updates));
        this.notifyNodesChange();
        this.dispatchEvent(new CustomEvent('nodechange', { bubbles: true, composed: true, detail: { node, updates } }));
        return true;
    }

    /** Aplica um lote de updates coalescido num único flush. */
    public updateNodes(updates: Array<{ idOrElement: number | string | NodeComponent; x?: number; y?: number; data?: Record<string, any> }>): number {
        let applied = 0;
        batch(() => {
            for (const u of updates) {
                const node = this.getNode(u.idOrElement);
                if (!node) continue;
                this.applyNodeUpdates(node, u);
                applied++;
                this.dispatchEvent(new CustomEvent('nodechange', { bubbles: true, composed: true, detail: { node, updates: u } }));
            }
        });
        if (applied > 0) this.notifyNodesChange();
        return applied;
    }

    /** Coalesceia várias mutações de estado num único flush ao final de `fn`. */
    public batch(fn: () => void): void {
        batch(fn);
    }

    private applyNodeUpdates(node: NodeComponent, updates: { x?: number; y?: number; data?: Record<string, any> }): void {
        if (updates.x !== undefined || updates.y !== undefined) {
            // setPosition é dono de props+signals: coordenadas iguais →
            // nenhum write em signal, nenhum recálculo de edges
            node.setPosition(updates.x ?? node.props.x, updates.y ?? node.props.y);
        }
        if (updates.data !== undefined) node.setData(updates.data);
    }

    public deleteNode(idOrElement: number | string | NodeComponent): boolean {
        const node = this.getNode(idOrElement);
        if (!node) return false;

        (this.edgesComponent?.getEdges() ?? [])
            .filter(edge => edge.startNode === node || edge.endNode === node)
            .forEach(edge => { if (edge.id) this.edgesComponent!.removeEdgeById(edge.id); });

        this.selectedNodes.delete(node);
        const index = this.nodes.indexOf(node);
        if (index > -1) this.nodes.splice(index, 1);
        node.remove();
        this.notifySelectionChange();
        this.notifyNodesChange();
        return true;
    }

    // ─── Edges ───────────────────────────────────────────────────────

    public getEdges(): Edge[] {
        return this.edgesComponent?.getEdges() ?? [];
    }

    public getEdge(id: string): Edge | undefined {
        return this.edgesComponent?.findEdge(edge => edge.id === id);
    }

    public addEdge(definition: FlowEdgeDefinition): Edge | undefined {
        if (!this.edgesComponent) return undefined;

        const source = this.getNode(definition.source);
        const target = this.getNode(definition.target);
        if (!source || !target || source === target) return undefined;

        const sourceHandle = definition.sourceHandle ?? 0;
        const targetHandle = definition.targetHandle ?? 0;
        if (sourceHandle >= source.props.outputs || targetHandle >= target.props.inputs) return undefined;

        const validate = this.config.validateConnection;
        if (validate && !validate({ source, target, sourceHandle, targetHandle })) {
            return undefined;
        }

        const id = definition.id ?? `${source.props.id}-${sourceHandle}-${target.props.id}-${targetHandle}`;
        const existing = this.edgesComponent.findEdge(edge => edge.id === id);
        if (existing) return existing;

        const edge: Edge = {
            id,
            startNode: source,
            endNode: target,
            inputTarget: targetHandle,
            outputTarget: sourceHandle,
            type: definition.type,
            data: definition.data,
            label: definition.label,
            animation: definition.animation,
            arrow: definition.arrow
        };
        this.edgesComponent.addEdge(edge);

        const nodes = this.getNodeElements() as NodeComponent[];
        this.config.edges.push({
            startNodeIndex: nodes.indexOf(source) + 1,
            endNodeIndex: nodes.indexOf(target) + 1,
            inputTarget: targetHandle + 1,
            outputTarget: sourceHandle + 1,
            type: definition.type,
            data: definition.data
        });
        return edge;
    }

    public deleteEdge(idOrEdge: string | Edge): boolean {
        const id = typeof idOrEdge === 'string' ? idOrEdge : idOrEdge.id;
        if (!id) return false;
        const removed = this.edgesComponent?.removeEdgeById(id) ?? false;
        if (removed) {
            for (const edge of [...this.selectedEdges]) {
                if (edge.id === id) this.selectedEdges.delete(edge);
            }
        }
        return removed;
    }

    public deleteEdges(ids: string[]): number {
        return ids.filter(id => this.deleteEdge(id)).length;
    }

    // ─── Seleção ─────────────────────────────────────────────────────

    public snapPosition(x: number, y: number): { x: number; y: number } {
        if (!this.config.snapToGrid) return { x, y };
        const [gridX, gridY] = this.config.snapGrid ?? [20, 20];
        return { x: Math.round(x / gridX) * gridX, y: Math.round(y / gridY) * gridY };
    }

    public getSelection(): Selection {
        return { nodes: [...this.selectedNodes], edges: [...this.selectedEdges] };
    }

    public selectNodes(nodes: (NodeComponent | number | string)[]): void {
        const resolved = nodes
            .map(item => (item instanceof NodeComponent ? item : this.getNode(item)))
            .filter((node): node is NodeComponent => !!node);
        this.setNodeSelection(resolved, false);
    }

    public selectAll(): void {
        this.setNodeSelection([...this.nodes], false);
        this.edgesComponent?.getEdges().forEach(edge => {
            this.selectedEdges.add(edge);
            this.applyEdgeSelection(edge, true);
        });
        this.notifySelectionChange();
    }

    public clearSelection(): void {
        this.setNodeSelection([], false);
        this.selectedEdges.forEach(edge => this.applyEdgeSelection(edge, false));
        this.selectedEdges.clear();
        this.notifySelectionChange();
    }

    private setNodeSelection(nodes: NodeComponent[], append: boolean): void {
        if (!append) {
            this.selectedNodes.forEach(node => node.classList.remove('selected'));
            this.selectedNodes.clear();
        }
        nodes.forEach(node => {
            this.selectedNodes.add(node);
            node.classList.add('selected');
        });
        if (!append) this.selectedEdges.clear();
        this.notifySelectionChange();
    }

    private onEdgeSelect(event: Event): void {
        const detail = (event as CustomEvent<{ edge: Edge; shiftKey: boolean }>).detail;
        if (!detail) return;
        const { edge, shiftKey } = detail;
        const isSelected = this.selectedEdges.has(edge);

        if (shiftKey) {
            if (isSelected) this.selectedEdges.delete(edge);
            else this.selectedEdges.add(edge);
            this.applyEdgeSelection(edge, !isSelected);
        } else {
            if (isSelected) return;
            this.selectedEdges.forEach(selected => this.applyEdgeSelection(selected, false));
            this.selectedEdges.clear();
            this.selectedEdges.add(edge);
            this.applyEdgeSelection(edge, true);
        }
        this.notifySelectionChange();
    }

    private applyEdgeSelection(edge: Edge, selected: boolean): void {
        const index = this.edgesComponent?.getEdges().indexOf(edge) ?? -1;
        const exchange = index > -1 ? (this.edgesComponent as any)?.edgeElements?.[index] : undefined;
        if (exchange?.element) {
            exchange.element.classList.toggle('edgeSelected', selected);
        }
    }

    private notifySelectionChange(): void {
        this.dispatchEvent(new CustomEvent('selectionChange', {
            bubbles: true,
            composed: true,
            detail: this.getSelection()
        }));
    }

    private notifyNodesChange(): void {
        this.dispatchEvent(new CustomEvent('nodesChange', {
            bubbles: true,
            composed: true,
            detail: this.getNodes()
        }));
    }

    public deleteSelection(): void {
        [...this.selectedEdges].forEach(edge => this.deleteEdge(edge));
        [...this.selectedNodes].forEach(node => this.deleteNode(node));
        this.selectedNodes.clear();
        this.selectedEdges.clear();
        this.notifySelectionChange();
    }

    private onKeydown(event: KeyboardEvent): void {
        if (this.locked) return;
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            this.deleteSelection();
        } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
            event.preventDefault();
            this.selectAll();
        } else if (event.key === 'Escape') {
            this.clearSelection();
        }
    }

    // ─── Multi-drag ──────────────────────────────────────────────────

    private onNodeDragStart(event: Event): void {
        const detail = (event as CustomEvent<{ node: NodeComponent; shiftKey?: boolean }>).detail;
        const node = detail?.node;
        if (!node) return;

        if (detail.shiftKey) {
            if (this.selectedNodes.has(node)) {
                this.selectedNodes.delete(node);
                node.classList.remove('selected');
            } else {
                this.selectedNodes.add(node);
                node.classList.add('selected');
            }
            this.notifySelectionChange();
            return;
        }

        if (this.selectedNodes.has(node)) {
            if (this.selectedNodes.size > 1) {
                this.multiDrag = new Map();
                this.selectedNodes.forEach(selected => {
                    this.multiDrag!.set(selected, { x: selected.props.x, y: selected.props.y });
                });
            }
        } else {
            this.setNodeSelection([node], false);
        }
    }

    private onNodeDrag(event: Event): void {
        if (!this.multiDrag) return;
        const detail = (event as CustomEvent<{ node: NodeComponent; dx: number; dy: number }>).detail;
        if (!detail) return;
        const multiDrag = this.multiDrag;
        // um batch para o conjunto: cada setPosition coalesceia num pass e
        // as edges reagem pelas subscriptions (sem recálculo global)
        batch(() => {
            multiDrag.forEach((start, node) => {
                if (node === detail.node) return;
                const snapped = this.snapPosition(start.x + detail.dx, start.y + detail.dy);
                node.setPosition(snapped.x, snapped.y);
            });
        });
    }

    private onNodeDragEnd(): void {
        this.multiDrag = null;
    }

    public getConfig(): FlowChartConfig {
        return this.config;
    }

    public getNodeElements(): HTMLElement[] {
        return this.nodes;
    }

    public getEdgeElements(): HTMLElement[] {
        if (!this.edgesComponent) return [];
        // @ts-ignore
        return this.edgesComponent.edgeElements.map(e => e.elementContainer);
    }

    private attachNodeClickListeners() {
        this.nodes.forEach((node, idx) => {
            node.ondblclick = (e: MouseEvent) => {
                e.stopPropagation();
                if (this.onNodeClick) {
                    this.onNodeClick(node);
                }
            };
        });
    }

    private attachEdgeClickListeners() {
        if (!this.edgesComponent) return;
        // @ts-ignore
        this.edgesComponent.edgeElements.forEach((edgeElement, idx) => {
            edgeElement.elementContainer.onclick = (e: MouseEvent) => {
                e.stopPropagation();
                if (this.onEdgeClick) {
                    const edgeConfig = this.config.edges[idx];
                    this.onEdgeClick(edgeConfig);
                }
            };
        });
    }
}

customElements.define("flow-chart", FlowChart);