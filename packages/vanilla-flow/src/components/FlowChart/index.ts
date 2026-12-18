import { NodeComponent, NodeProps } from "../NodeComponent/index";
import { EdgesComponent, Edge, type EdgeProps } from "../EdgesComponent/index";
import type { EdgeType } from "../../util/pathUtils";
import type { XYPosition } from "../../util/pathUtils";
import { screenToFlowCoords, flowToScreenCoords, type TransformConfig } from "../../util/transformUtils";

export type { EdgeType };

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

export interface FlowEdgeDefinition {
    source: NodeComponent | number | string;
    target: NodeComponent | number | string;
    sourceHandle?: number;
    targetHandle?: number;
    id?: string;
    type?: EdgeType;
    data?: any;
}

export interface FlowChartConfig {
    nodes: NodeProps[];
    edges: { startNodeIndex: number; endNodeIndex: number; inputTarget: number; outputTarget: number; edgeIndex?: string; type?: EdgeType; data?: any }[];
    edgeCss?: CSSStyleSheet;
    flowCss?: string;
    cssImports?: string[];
    nodeCss?: string;
    headerCss?: string;
    contentCss?: string;
    onNodeClick?: (node: NodeComponent) => void;
    onEdgeClick?: (edge: { startNodeIndex: number; endNodeIndex: number; inputTarget: number; outputTarget: number; edgeIndex?: string; data?: any }) => void;
    onConnect?: (params: ConnectParams) => void;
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

    constructor(config: FlowChartConfig) {
        super();
        this.config = config;
        this.onNodeClick = config.onNodeClick;
        this.onEdgeClick = config.onEdgeClick;
        this.addEventListener('connect', (event) => {
            config.onConnect?.((event as CustomEvent<ConnectParams>).detail);
        });
        this.render();
        this.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
        this.initializeNodes(config.nodes, config.cssImports, config.nodeCss, config.headerCss, config.contentCss);
        this.initializeEdges(config.edges);
        this.attachNodeClickListeners();
        this.attachEdgeClickListeners();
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
                background-size: 30px 30px;
                background-image: radial-gradient(circle, #b8b8b8bf 1px, rgba(0, 0, 0, 0) 1px);
                ${this.config?.flowCss || ''}
            }
            .wrapper:active {
                cursor: grabbing;
            }
            .board {
                width: 100%;
                height: 100%;
                position: relative;
                top: 0;
                left: 0;
            }
            .grabbing {
                cursor: grabbing;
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

    private initializeNodes(nodesConfig: NodeProps[], cssImports?: string[], nodeCss?: string, headerCss?: string, contentCss?: string) {
        cssImports?.forEach(cssImport => {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = cssImport;
            document.head.appendChild(link);
        });
        nodesConfig.forEach(nodeConfig => {
            this.createNodeElement(nodeConfig, cssImports, nodeCss, headerCss, contentCss);
        });
    }

    private createNodeElement(nodeConfig: NodeProps, cssImports?: string[], nodeCss?: string, headerCss?: string, contentCss?: string): NodeComponent {
        nodeConfig.flowChart = this;
        nodeConfig.cssImports = cssImports;
        nodeConfig.nodeCss = nodeConfig.nodeCss ? nodeConfig.nodeCss : nodeCss;
        nodeConfig.headerCss = headerCss;
        nodeConfig.contentCss = contentCss;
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
                node.setPosition(node.__origX + dx / this.scale, node.__origY + dy / this.scale);
                this.dispatchEvent(new CustomEvent('nodeDrag', { bubbles: true, composed: true, detail: { node } }));
                this.edgesComponent?.updateEdgePositions();
            }
        }, { passive: false });

        node.addEventListener('touchend', (e: TouchEvent) => {
            if (this.isDraggingNode) {
                e.stopPropagation();
                this.isDraggingNode = false;
                this.dispatchEvent(new CustomEvent('nodeDragEnd', { bubbles: true, composed: true, detail: { node } }));
            }
        }, { passive: false });

        return node;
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
                data: edgeConfig.data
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

        const { offsetX, offsetY, deltaY } = event;
        const zoomFactor = 0.1;
        const newScale = this.scale * (deltaY > 0 ? (1 - zoomFactor) : (1 + zoomFactor));

        if (newScale < 0.1 || newScale > 3) return;

        const originDeltaX = offsetX - this.translateX;
        const originDeltaY = offsetY - this.translateY;

        this.translateX -= originDeltaX * (newScale / this.scale - 1);
        this.translateY -= originDeltaY * (newScale / this.scale - 1);

        this.scale = newScale;

        this.updateTransform();
    }

    private onMouseDown(event: MouseEvent): void {
        if (event.button !== 2) return;

        this.isPanning = true;
        this.startX = event.clientX;
        this.startY = event.clientY;

        this.board?.classList.add('grabbing');
        this.dispatchEvent(new CustomEvent('moveStart', { bubbles: true, composed: true }));
        event.stopPropagation();
    }

    private onMouseMove(event: MouseEvent): void {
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
        if (this.isPanning) {
            this.dispatchEvent(new CustomEvent('moveEnd', { bubbles: true, composed: true }));
        }
        this.isPanning = false;
        this.board?.classList.remove('grabbing');
        this.isDraggingNode = false;
    }

    private onTouchStart(event: TouchEvent): void {
        if (event.touches.length === 2) {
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

    updateTransform() {
        this.board.style.transform = `translate(${this.translateX}px, ${this.translateY}px) scale(${this.scale})`;
        this.wrapper.style.backgroundPositionX = this.translateX + "px";
        this.wrapper.style.backgroundPositionY = this.translateY + "px";
        this.nodes.forEach(node => { node.setPosition(node.props.x, node.props.y); });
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
        return this.createNodeElement(nodeProps, nodeProps.cssImports, nodeProps.nodeCss, nodeProps.headerCss, nodeProps.contentCss);
    }

    public addNodes(nodesProps: NodeProps[]): NodeComponent[] {
        return nodesProps.map(props => this.addNode(props));
    }

    public updateNode(idOrElement: number | string | NodeComponent, updates: { x?: number; y?: number; data?: Record<string, any> }): boolean {
        const node = this.getNode(idOrElement);
        if (!node) return false;
        if (updates.x !== undefined) node.props.x = updates.x;
        if (updates.y !== undefined) node.props.y = updates.y;
        if (updates.data !== undefined) node.props.data = updates.data;
        node.setPosition(node.props.x, node.props.y);
        this.edgesComponent?.updateEdgePositions();
        return true;
    }

    public deleteNode(idOrElement: number | string | NodeComponent): boolean {
        const node = this.getNode(idOrElement);
        if (!node) return false;

        (this.edgesComponent?.getEdges() ?? [])
            .filter(edge => edge.startNode === node || edge.endNode === node)
            .forEach(edge => { if (edge.id) this.edgesComponent!.removeEdgeById(edge.id); });

        const index = this.nodes.indexOf(node);
        if (index > -1) this.nodes.splice(index, 1);
        node.remove();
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
            data: definition.data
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
        return this.edgesComponent?.removeEdgeById(id) ?? false;
    }

    public deleteEdges(ids: string[]): number {
        return ids.filter(id => this.deleteEdge(id)).length;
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