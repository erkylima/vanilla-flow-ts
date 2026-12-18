import { getEdgePath } from "../../util/pathUtils";
import type { EdgeType } from "../../util/pathUtils";
import { FlowChart } from "../FlowChart/index";
import { NodeComponent } from "../NodeComponent/index";

export interface EdgeProps {
    actives: Array<Edge>;
    flowchart: FlowChart;
}

export interface Edge {
    id?: string;
    startNode: NodeComponent;
    endNode: NodeComponent;
    inputTarget: number;
    outputTarget: number;
    /** @deprecated use `id` */
    edgeIndex?: string;
    type?: EdgeType;
    data?: any;
}

interface EdgeExchange {
    elementPath: SVGPathElement;
    element: SVGPathElement;
    elementContainer: SVGElement;
}

export class EdgesComponent extends HTMLElement {
    props: EdgeProps;
    private readonly edgeElements: Array<EdgeExchange> = [];
    private readonly markerSize = 8;
    private newEdge!: EdgeExchange;
    private startNewEdgeX!: number;
    private startNewEdgeY!: number;
    private nodesObserver!: MutationObserver;
    hasNewEdge: boolean = false;
    private connectPending: boolean = false;
    private currentOutputIndex: number = -1;
    private currentStartNode: NodeComponent | null = null;

    constructor(props: EdgeProps) {
        super();
        this.props = props;
        this.render();
        this.startNewEdge();
        this.updateEdgePositions();
        this.startListening();

        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('mouseup', this.onMouseUp.bind(this));
    }

    connectedCallback() {
        this.updateEdgePositions();
    }

    createEdgeIndex(startNode: NodeComponent, outputIndex: number, endNode: NodeComponent, inputIndex: number): string {
        return `${startNode.id}-${outputIndex}-${endNode.id}-${inputIndex}`;
    }

    getEdges(): Edge[] {
        return this.props.actives;
    }

    findEdge(predicate: (edge: Edge) => boolean): Edge | undefined {
        return this.props.actives.find(predicate);
    }

    private startNewEdge() {
        const elementNewEdgePath = this.createEdgeElementPath();

        const edgeNewEdgeContainer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        edgeNewEdgeContainer.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        edgeNewEdgeContainer.setAttribute('version', '1.1');
        edgeNewEdgeContainer.innerHTML = this.createMarkerMarkup();
        edgeNewEdgeContainer.setAttribute('class', 'edge-container new-edge');

        edgeNewEdgeContainer.appendChild(elementNewEdgePath);
        edgeNewEdgeContainer.style.display = 'none';
        this.newEdge = {
            element: elementNewEdgePath,
            elementContainer: edgeNewEdgeContainer,
            elementPath: elementNewEdgePath
        };
        this.append(edgeNewEdgeContainer);
    }

    private createMarkerMarkup(): string {
        return `
        <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5"
            markerWidth="${this.markerSize}"
            markerHeight="${this.markerSize}"
            fill="rgba(168, 168, 168, 0.8)"
            orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
        `;
    }

    createEdgeElementPath(): SVGPathElement {
        const edge = document.createElementNS("http://www.w3.org/2000/svg", "path");
        edge.setAttribute("class", "edge");
        edge.setAttribute("marker-end", "url(#arrow)");
        return edge;
    }

    private render() {
        this.innerHTML = `
        <style>
            .edge-container {
                position: absolute;
                pointer-events: none;
            }
            .edge {
                pointer-events: all;
                stroke: rgba(168, 168, 168, 0.8);
                stroke-width: 2;
                fill: transparent;
                cursor: pointer;
            }
            .edgeSelected {
                stroke: rgba(168, 168, 168, 1);
                stroke-width: 3;
                fill: transparent;
                z-index: 100;
            }
        </style>
        `;

        this.props.actives.forEach((active) => {
            this.createEdgeFor(active);
        });
    }

    private createEdgeFor(active: Edge): EdgeExchange {
        if (!active.id) {
            active.id = this.createEdgeIndex(active.startNode, active.outputTarget, active.endNode, active.inputTarget);
        }

        const elementPath = this.createEdgeElementPath();
        if (active.type) {
            elementPath.setAttribute('data-edge-type', active.type);
        }

        const edgeContainer = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        edgeContainer.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        edgeContainer.setAttribute('version', '1.1');
        edgeContainer.innerHTML = this.createMarkerMarkup();
        edgeContainer.classList.add('edge-container');
        edgeContainer.appendChild(elementPath);

        this.appendChild(edgeContainer);

        const exchange: EdgeExchange = {
            element: elementPath,
            elementContainer: edgeContainer,
            elementPath
        };
        this.edgeElements.push(exchange);

        edgeContainer.addEventListener('dblclick', () => {
            this.removeEdgeById(active.id!);
        });

        return exchange;
    }

    public addEdge(active: Edge): void {
        this.createEdgeFor(active);
        this.props.actives.push(active);
        this.startListeningFor(active);
        this.updateEdgePositions();
    }

    private startListeningFor(active: Edge) {
        if (!this.nodesObserver) return;
        this.nodesObserver.observe(active.startNode, { attributes: true });
        this.nodesObserver.observe(active.endNode, { attributes: true });
    }

    public removeEdgeById(id: string): boolean {
        const index = this.props.actives.findIndex(active => active.id === id || active.edgeIndex === id);
        if (index === -1) return false;

        const edgeElement = this.edgeElements[index];
        edgeElement.elementContainer.remove();
        this.edgeElements.splice(index, 1);
        this.props.actives.splice(index, 1);
        this.props.flowchart.getConfig().edges.splice(index, 1);
        return true;
    }

    updateEdgePositions() {
        const scale = this.props.flowchart.scale;
        const selfRect = this.getBoundingClientRect();

        this.edgeElements.forEach((edgeElement, index) => {
            const active = this.props.actives[index];
            if (!active) return;
            if (active.outputTarget < active.startNode.outputsElement.length && active.inputTarget < active.endNode.inputsElement.length) {
                const startRect = active.startNode.outputsElement[active.outputTarget].getBoundingClientRect();
                const endRect = active.endNode.inputsElement[active.inputTarget].getBoundingClientRect();

                const startX = (startRect.left + (startRect.width / 2) - selfRect.left) / scale;
                const startY = (startRect.top + (startRect.height / 2) - selfRect.top) / scale;

                const endX = (endRect.left - selfRect.left) / scale;
                const endY = (endRect.top + (endRect.height / 2) - selfRect.top) / scale;

                const elementContainer = edgeElement.elementContainer;

                let width = Math.abs(endX - startX);
                let height = Math.abs(endY - startY);

                const minHeight = this.markerSize + 40;
                if (height < minHeight) height = minHeight;

                const minWidth = this.markerSize + 40;
                if (width < minWidth) width = minWidth;

                const marginX = width * 0.50;
                const marginY = height * 0.50;

                elementContainer.style.left = `${Math.min(startX, endX) - marginX}px`;
                elementContainer.style.top = `${Math.min(startY, endY) - marginY}px`;
                elementContainer.style.width = `${width + 2 * marginX}px`;
                elementContainer.style.height = `${height + 2 * marginY}px`;

                const adjustedStart = { x: startX - Math.min(startX, endX) + marginX, y: startY - Math.min(startY, endY) + marginY };
                const adjustedEnd = { x: endX - Math.min(startX, endX) + marginX - this.markerSize / scale, y: endY - Math.min(startY, endY) + marginY };

                edgeElement.element.setAttribute('d', getEdgePath(active.type ?? 'bezier', adjustedStart, adjustedEnd));
            }
        });
    }

    private startListening() {
        const observer = new MutationObserver(() => {
            this.updateEdgePositions();
        });

        this.props.actives.forEach(active => {
            observer.observe(active.startNode, { attributes: true });
            observer.observe(active.endNode, { attributes: true });
        });
        this.nodesObserver = observer;
    }

    private onMouseMove(event: MouseEvent) {
        event.stopPropagation();
        if (!this.hasNewEdge) return;

        const { clientX, clientY } = event;
        const scale = this.props.flowchart.scale;
        const rect = this.getBoundingClientRect();

        const endX = (clientX - rect.left) / scale;
        const endY = (clientY - rect.top) / scale;

        const startX = this.startNewEdgeX;
        const startY = this.startNewEdgeY;

        let width = Math.abs(endX - startX);
        let height = Math.abs(endY - startY);

        const minSize = this.markerSize + 40;
        width = Math.max(width, minSize);
        height = Math.max(height, minSize);

        const marginX = width * 0.5;
        const marginY = height * 0.5;

        this.newEdge.elementContainer.style.left = `${Math.min(startX, endX) - marginX}px`;
        this.newEdge.elementContainer.style.top = `${Math.min(startY, endY) - marginY}px`;
        this.newEdge.elementContainer.style.width = `${width + 2 * marginX}px`;
        this.newEdge.elementContainer.style.height = `${height + 2 * marginY}px`;

        const adjustedStartX = startX - Math.min(startX, endX) + marginX;
        const adjustedStartY = startY - Math.min(startY, endY) + marginY;
        const adjustedEndX = endX - Math.min(startX, endX) + marginX;
        const adjustedEndY = endY - Math.min(startY, endY) + marginY;

        this.newEdge.element.setAttribute('d', getEdgePath('straight', { x: adjustedStartX, y: adjustedStartY }, { x: adjustedEndX, y: adjustedEndY }));

        this.newEdge.elementContainer.style.display = "block";
    }

    private onMouseUp(event: MouseEvent) {
        if (this.connectPending) {
            this.connectPending = false;
            this.props.flowchart.dispatchEvent(new CustomEvent('connectEnd', { bubbles: true, composed: true }));
        }
        if (this.hasNewEdge) {
            this.hasNewEdge = false;
            this.newEdge.elementContainer.style.display = 'none';
            this.currentStartNode = null;
            this.currentOutputIndex = -1;
        }
    }

    public startNewEdgeFromNode(startNode: NodeComponent, outputIndex: number) {
        const startRect = startNode.outputsElement[outputIndex].getBoundingClientRect();
        const containerRect = this.getBoundingClientRect();
        const scale = this.props.flowchart.scale;

        const startX = (startRect.left + startRect.width / 2 - containerRect.left) / scale;
        const startY = (startRect.top + startRect.height / 2 - containerRect.top) / scale;

        this.currentStartNode = startNode;
        this.currentOutputIndex = outputIndex;
        this.hasNewEdge = true;
        this.connectPending = true;
        this.newEdge.elementContainer.style.display = "block";

        this.startNewEdgeX = startX;
        this.startNewEdgeY = startY;

        const minSize = this.markerSize + 40;
        const marginX = minSize * 0.5;
        const marginY = minSize * 0.5;

        this.newEdge.elementContainer.style.left = `${startX - marginX}px`;
        this.newEdge.elementContainer.style.top = `${startY - marginY}px`;
        this.newEdge.elementContainer.style.width = `${minSize + 2 * marginX}px`;
        this.newEdge.elementContainer.style.height = `${minSize + 2 * marginY}px`;

        this.newEdge.element.setAttribute('d', `M ${marginX} ${marginY} L ${marginX} ${marginY}`);

        this.props.flowchart.dispatchEvent(new CustomEvent('connectStart', {
            bubbles: true,
            composed: true,
            detail: { node: startNode, handle: outputIndex }
        }));
    }

    public endNewEdgeAtNode(endNode: NodeComponent, inputIndex: number) {
        const existsEdge = this.props.actives.some(active => active.endNode === endNode && active.inputTarget === inputIndex && active.outputTarget === this.currentOutputIndex && active.startNode === this.currentStartNode);

        if (this.currentStartNode != endNode && !existsEdge) {
            const newEdge: Edge = {
                startNode: this.currentStartNode!,
                endNode,
                inputTarget: inputIndex,
                outputTarget: this.currentOutputIndex,
                edgeIndex: this.createEdgeIndex(this.currentStartNode!, this.currentOutputIndex, endNode, inputIndex)
            };
            this.createEdgeFor(newEdge);
            this.props.actives.push(newEdge);
            this.startListeningFor(newEdge);

            this.updateEdgePositions();

            const configEdge = this.props.flowchart.getConfig().edges;
            const startIndex = (this.props.flowchart.getNodeElements() as NodeComponent[]).indexOf(this.currentStartNode!) + 1;
            const endIndex = (this.props.flowchart.getNodeElements() as NodeComponent[]).indexOf(endNode) + 1;
            configEdge.push({
                startNodeIndex: startIndex,
                endNodeIndex: endIndex,
                inputTarget: inputIndex + 1,
                outputTarget: this.currentOutputIndex! + 1
            });

            this.props.flowchart.dispatchEvent(new CustomEvent('connect', {
                bubbles: true,
                composed: true,
                detail: {
                    source: this.currentStartNode,
                    target: endNode,
                    sourceHandle: this.currentOutputIndex,
                    targetHandle: inputIndex
                }
            }));
        }
        this.hasNewEdge = false;
        this.newEdge.elementContainer.style.display = 'none';
        this.currentStartNode = null;
        this.currentOutputIndex = -1;
    }
}

customElements.define("edges-component", EdgesComponent);