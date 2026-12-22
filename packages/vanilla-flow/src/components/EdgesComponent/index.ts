import { getEdgePath } from "../../util/pathUtils";
import type { EdgeType } from "../../util/pathUtils";
import { FlowChart } from "../FlowChart/index";
import { NodeComponent } from "../NodeComponent/index";

export interface EdgeProps {
    actives: Array<Edge>;
    flowchart: FlowChart;
}

export type EdgeAnimation = 'ants' | 'packet';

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
    label?: string;
    /** 'ants': tracejado que marcha na direção da seta; 'packet': bolinhas percorrem o path */
    animation?: EdgeAnimation;
    /** false: a edge é só a linha entre os ports — sem ponta de seta no target */
    arrow?: boolean;
}

interface Packet {
    path: SVGPathElement;
    dot: SVGCircleElement;
    /** offset de fase (0–1) para múltiplos pacotes na mesma aresta */
    phase: number;
}

interface EdgeExchange {
    elementPath: SVGPathElement;
    element: SVGPathElement;
    elementContainer: SVGElement;
    labelElement?: SVGTextElement;
    /** animação pedida na config — só liga quando o path tem geometria */
    animation?: EdgeAnimation;
    animationsStarted?: boolean;
}

export class EdgesComponent extends HTMLElement {
    props: EdgeProps;
    private readonly edgeElements: Array<EdgeExchange> = [];
    private readonly markerSize = 8;
    private newEdge!: EdgeExchange;
    private startNewEdgeX!: number;
    private startNewEdgeY!: number;
    hasNewEdge: boolean = false;
    private connectPending: boolean = false;
    private reconnecting: Edge | null = null;
    private currentOutputIndex: number = -1;
    private currentStartNode: NodeComponent | null = null;
    // rect cacheado no início do gesto de conexão: o mousemove por frame
    // não re-lê layout
    private gestureRect: DOMRect | null = null;
    private readonly packets: Packet[] = [];
    private packetRaf: number | null = null;
    private static readonly PACKET_SPEED = 70; // px/s ao longo da aresta
    /** raio do auto-attach em coords de fluxo: soltar o drag dentro dele
        encerra a conexão no port de entrada mais próximo */
    private static readonly ATTACH_RADIUS = 30;
    /** trava: evita armar a espera da estabilização duas vezes se o element
        for desconectado e reconectado */
    private animationsArmed = false;
    // nodes aguardando recálculo das edges — aplicado em um único pass
    private readonly dirtyNodes = new Set<NodeComponent>();
    constructor(props: EdgeProps) {
        super();
        this.props = props;
        this.render();
        this.startNewEdge();
        this.updateAllEdges();

        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        window.addEventListener('mouseup', this.onMouseUp.bind(this));
    }

    connectedCallback() {
        this.updateAllEdges();
        // As animações de edge só ligam depois que o .board estabiliza (primeiro
        // paint já com o transform do fitView aplicado). Ligar aqui, durante o
        // append — antes do primeiro paint — fazia ants/packets repaintarem em
        // cima da rasterização inicial do board: no Chrome com GPU + Wayland os
        // tiles colidem e o diagrama pisca no primeiro load. Um clique depois
        // força um repaint limpo e ressincroniza, por isso o flicker para.
        this.armAnimationsOnStabilization();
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
        <marker id="arrow" viewBox="0 0 10 10" refX="0" refY="5"
            markerWidth="${this.markerSize}"
            markerHeight="${this.markerSize}"
            fill="rgba(168, 168, 168, 0.8)"
            orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" />
        </marker>
        `;
    }

    createEdgeElementPath(arrow: boolean = true): SVGPathElement {
        const edge = document.createElementNS("http://www.w3.org/2000/svg", "path");
        edge.setAttribute("class", "edge");
        if (arrow) edge.setAttribute("marker-end", "url(#arrow)");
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
            .edge-label {
                font-size: 11px;
                fill: #444;
                stroke: #fff;
                stroke-width: 3px;
                paint-order: stroke;
                text-anchor: middle;
                pointer-events: none;
            }
            .edge-packet {
                fill: var(--vf-packet, var(--vf-accent, rgba(168, 168, 168, 0.9)));
                pointer-events: none;
            }
            /* marching ants: o tracejado "serrilhado" anda na direção da seta */
            .edge-ants {
                stroke-dasharray: 10 6;
                animation: vf-ants-march 0.6s linear infinite;
            }
            @keyframes vf-ants-march {
                to { stroke-dashoffset: -16; }
            }
            @media (prefers-reduced-motion: reduce) {
                .edge-ants { animation: none; }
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

        const elementPath = this.createEdgeElementPath(active.arrow ?? true);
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

        if (active.label) {
            const labelElement = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            labelElement.setAttribute('class', 'edge-label');
            labelElement.textContent = active.label;
            edgeContainer.appendChild(labelElement);
            exchange.labelElement = labelElement;
        }

        this.edgeElements.push(exchange);

        exchange.animation = active.animation;

        edgeContainer.addEventListener('dblclick', () => {
            this.removeEdgeById(active.id!);
        });
        edgeContainer.addEventListener('click', (e) => {
            e.stopPropagation();
            this.props.flowchart.dispatchEvent(new CustomEvent('edgeSelect', {
                bubbles: true,
                composed: true,
                detail: { edge: active, shiftKey: e.shiftKey }
            }));
        });

        return exchange;
    }

    public addEdge(active: Edge): void {
        const exchange = this.createEdgeFor(active);
        this.props.actives.push(active);
        this.updateEdge(active, exchange);
        this.startAnimations();
    }

    public removeEdgeById(id: string): boolean {
        const index = this.props.actives.findIndex(active => active.id === id || active.edgeIndex === id);
        if (index === -1) return false;

        const edgeElement = this.edgeElements[index];
        edgeElement.elementContainer.remove();
        this.edgeElements.splice(index, 1);
        this.props.actives.splice(index, 1);
        this.props.flowchart.getConfig().edges.splice(index, 1);
        // pacotes da aresta removida saem junto; o loop para quando não sobra nenhum
        for (let i = this.packets.length - 1; i >= 0; i--) {
            if (this.packets[i].path === edgeElement.elementPath) this.packets.splice(i, 1);
        }
        if (this.packets.length === 0 && this.packetRaf !== null) {
            cancelAnimationFrame(this.packetRaf);
            this.packetRaf = null;
        }
        return true;
    }

    // O .board estabiliza quando recebe o transform do fitView (ou de qualquer
    // pan/zoom) e o browser rasteriza a cena com ele. O viewportChange é o sinal
    // disso. Quem não chama fitView nunca o dispara — para esses há o fallback de
    // dois frames: o primeiro garante o chart no DOM e layed out, o segundo dá
    // margem ao fitView (agendado num rAF logo após o append) e o board já pintou.
    private armAnimationsOnStabilization(): void {
        // sem animação declarada nas edges, não há o que esperar estabilizar
        if (!this.props.actives.some(active => active.animation)) return;
        if (this.animationsArmed) return;
        this.animationsArmed = true;

        const flowchart = this.props.flowchart;

        // fitView/pan/zoom aplicam o transform do .board e disparam viewportChange:
        // é o sinal de que o board recebeu o transform final. Ligamos as animações
        // aqui, já fora da rasterização inicial do primeiro load.
        const onViewportChange = () => {
            flowchart.removeEventListener('viewportChange', onViewportChange);
            this.startAnimations();
        };
        flowchart.addEventListener('viewportChange', onViewportChange);

        // fallback: quem não chama fitView nunca dispara viewportChange. Dois
        // frames depois o chart já pintou e o board estabilizou — ligamos mesmo
        // assim. O segundo frame dá margem ao fitView (agendado num rAF logo após
        // o append) nos casos que o chamam.
        requestAnimationFrame(() => requestAnimationFrame(() => {
            flowchart.removeEventListener('viewportChange', onViewportChange);
            this.startAnimations();
        }));
    }

    // No constructor o chart ainda está fora do DOM e os paths não têm `d`:
    // ligar a animação aí fazia os pacotes nascerem em (0,0) e o rAF escrever
    // em cima da primeira rasterização do .board — o flicker do primeiro load.
    private startAnimations(): void {
        this.edgeElements.forEach((edgeElement) => {
            if (!edgeElement.animation || edgeElement.animationsStarted) return;
            if (!edgeElement.elementPath.getAttribute('d')) return;
            edgeElement.animationsStarted = true;
            if (edgeElement.animation === 'packet') this.createPackets(edgeElement);
            else edgeElement.elementPath.classList.add('edge-ants');
        });
    }

    private createPackets(exchange: EdgeExchange): void {
        if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        // dois pacotes em fases opostas dão a sensação de fluxo contínuo
        for (const phase of [0, 0.5]) {
            const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            dot.setAttribute('class', 'edge-packet');
            dot.setAttribute('r', '3');
            exchange.elementContainer.appendChild(dot);
            this.packets.push({ path: exchange.elementPath, dot, phase });
        }
        this.startPacketLoop();
    }

    private startPacketLoop(): void {
        if (this.packetRaf !== null || this.packets.length === 0) return;

        const loop = () => {
            const now = performance.now();
            this.packets.forEach((packet) => {
                const total = packet.path.getTotalLength();
                const durationMs = Math.max(1400, (total / EdgesComponent.PACKET_SPEED) * 1000);
                const progress = ((now / durationMs) + packet.phase) % 1;
                const point = packet.path.getPointAtLength(progress * total);
                packet.dot.setAttribute('cx', String(point.x));
                packet.dot.setAttribute('cy', String(point.y));
                // fade nas pontas: o pacote "nasce" no emissor e "morre" no receptor
                const fade = Math.min(1, progress * 5, (1 - progress) * 5);
                packet.dot.setAttribute('opacity', String(0.1 + 0.9 * fade));
            });
            this.packetRaf = requestAnimationFrame(loop);
        };
        this.packetRaf = requestAnimationFrame(loop);
    }

    // recálculo global — só para init (construtor/connectedCallback)
    updateAllEdges(): void {
        this.edgeElements.forEach((edgeElement, index) => {
            const active = this.props.actives[index];
            if (active) this.updateEdge(active, edgeElement);
        });
    }

    // recálculo dirigido — só as edges conectadas ao node que movimentou
    updateEdgesForNode(node: NodeComponent): void {
        this.edgeElements.forEach((edgeElement, index) => {
            const active = this.props.actives[index];
            if (!active) return;
            if (active.startNode === node || active.endNode === node) {
                this.updateEdge(active, edgeElement);
            }
        });
    }

    // a posição do node é reativa (signals positionX/positionY): o FlowChart
    // assina e chama isto — um pass por flush, sem recálculo por escrita
    markNodeDirty(node: NodeComponent): void {
        this.dirtyNodes.add(node);
        this.flushDirtyNodes();
    }

    private flushDirtyNodes(): void {
        if (this.dirtyNodes.size === 0) return;
        for (const node of this.dirtyNodes) this.updateEdgesForNode(node);
        this.dirtyNodes.clear();
    }

    // geometria derivada dos props + offset dos handles (cacheado no node):
    // zero getBoundingClientRect no hot path
    private updateEdge(active: Edge, edgeElement: EdgeExchange): void {
        const startOffset = active.startNode.getHandleOffset('outputs', active.outputTarget);
        const endOffset = active.endNode.getHandleOffset('inputs', active.inputTarget);
        // node fora do DOM (ainda não medido): sem geometria possível
        if (!startOffset || !endOffset) return;

        const startX = active.startNode.props.x + startOffset.x;
        const startY = active.startNode.props.y + startOffset.y;
        const endX = active.endNode.props.x + endOffset.x;
        const endY = active.endNode.props.y + endOffset.y;

        const elementContainer = edgeElement.elementContainer;

        let width = Math.abs(endX - startX);
        let height = Math.abs(endY - startY);

        const minHeight = this.markerSize + 40;
        if (height < minHeight) height = minHeight;

        const minWidth = this.markerSize + 40;
        if (width < minWidth) width = minWidth;

        const marginX = width * 0.50;
        const marginY = height * 0.50;

        // diff antes de escrever: updates redundantes (init, snap na mesma
        // célula) não tocam o DOM — menos invalidação de paint
        const containerLeft = `${Math.min(startX, endX) - marginX}px`;
        const containerTop = `${Math.min(startY, endY) - marginY}px`;
        const containerWidth = `${width + 2 * marginX}px`;
        const containerHeight = `${height + 2 * marginY}px`;
        if (elementContainer.style.left !== containerLeft) elementContainer.style.left = containerLeft;
        if (elementContainer.style.top !== containerTop) elementContainer.style.top = containerTop;
        if (elementContainer.style.width !== containerWidth) elementContainer.style.width = containerWidth;
        if (elementContainer.style.height !== containerHeight) elementContainer.style.height = containerHeight;

        // o marker ancora na base (refX=0) e ocupa markerSize×stroke-width(2)
        // unidades de fluxo: recuar o endpoint esse comprimento deixa a ponta da
        // seta exatamente no port e a linha fora do interior dela. Sem arrow,
        // o endpoint é o próprio port (sem recuo). O port de destino sempre é
        // aproximado na direção que faceia (horizontal: da esquerda; vertical:
        // de cima), qualquer que seja o tipo da edge — o caminho com o target
        // à esquerda do source fecha em um S invertido. Constante em coords de
        // fluxo — sem /scale, a geometria não depende do zoom
        const markerPull = active.arrow === false ? 0 : this.markerSize * 2;
        const type = active.type ?? 'bezier';
        const endVertical = active.endNode.props.orientation === 'vertical';
        const pullX = endVertical ? 0 : -markerPull;
        const pullY = endVertical ? -markerPull : 0;

        const adjustedStart = { x: startX - Math.min(startX, endX) + marginX, y: startY - Math.min(startY, endY) + marginY };
        const adjustedEnd = {
            x: endX - Math.min(startX, endX) + marginX + pullX,
            y: endY - Math.min(startY, endY) + marginY + pullY
        };

        const d = getEdgePath(type, adjustedStart, adjustedEnd, {
            sourceOrientation: active.startNode.props.orientation ?? 'horizontal',
            targetOrientation: active.endNode.props.orientation ?? 'horizontal'
        });
        if (edgeElement.element.getAttribute('d') !== d) edgeElement.element.setAttribute('d', d);

        if (edgeElement.labelElement && active.label) {
            const labelX = String((adjustedStart.x + adjustedEnd.x) / 2);
            const labelY = String((adjustedStart.y + adjustedEnd.y) / 2 - 4);
            if (edgeElement.labelElement.getAttribute('x') !== labelX) edgeElement.labelElement.setAttribute('x', labelX);
            if (edgeElement.labelElement.getAttribute('y') !== labelY) edgeElement.labelElement.setAttribute('y', labelY);
        }
    }

    private onMouseMove(event: MouseEvent) {
        event.stopPropagation();
        if (!this.hasNewEdge) return;

        const { clientX, clientY } = event;
        const scale = this.props.flowchart.scale;
        const rect = this.gestureRect ?? this.getBoundingClientRect();

        let endX = (clientX - rect.left) / scale;
        let endY = (clientY - rect.top) / scale;

        // auto-attach visual: perto de um port de entrada o endpoint do
        // preview trava no port — o encaixe vira visível antes de soltar
        const snap = this.findNearestPort(clientX, clientY);
        if (snap) {
            endX = snap.x;
            endY = snap.y;
        }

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

        this.newEdge.element.setAttribute('d', getEdgePath('bezier', { x: adjustedStartX, y: adjustedStartY }, { x: adjustedEndX, y: adjustedEndY }));

        this.newEdge.elementContainer.style.display = "block";
    }

    private onMouseUp(event: MouseEvent) {
        // auto-attach: soltou perto de um port de entrada sem cair em cima —
        // encerra a conexão no port mais próximo em vez de descartar o gesto
        if (this.hasNewEdge) {
            const snap = this.findNearestPort(event.clientX, event.clientY);
            if (snap) this.endNewEdgeAtNode(snap.node, snap.index);
        }
        if (this.reconnecting && this.hasNewEdge) {
            // soltou em espaço vazio: restaura a aresta original
            const idx = this.props.actives.indexOf(this.reconnecting);
            if (idx > -1) this.setEdgeDisplay(this.edgeElements[idx], '');
            this.reconnecting = null;
        }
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

    /**
     * Port de entrada mais próximo do ponto (coords de tela), dentro do
     * raio do auto-attach — retorna o port em coords de fluxo. O preview
     * do drag trava nele e o mouseup encerra a conexão ali.
     */
    private findNearestPort(clientX: number, clientY: number): { node: NodeComponent; index: number; x: number; y: number } | null {
        const rect = this.gestureRect ?? this.getBoundingClientRect();
        const scale = this.props.flowchart.scale;
        const x = (clientX - rect.left) / scale;
        const y = (clientY - rect.top) / scale;

        let nearest: { node: NodeComponent; index: number; x: number; y: number } | null = null;
        let best = EdgesComponent.ATTACH_RADIUS;

        const nodes = this.props.flowchart.getNodeElements() as NodeComponent[];
        for (const node of nodes) {
            // o próprio node de origem nunca é alvo do auto-attach
            if (node === this.currentStartNode) continue;
            for (let i = 0; i < node.props.inputs; i += 1) {
                const offset = node.getHandleOffset('inputs', i);
                if (!offset) continue;
                const px = node.props.x + offset.x;
                const py = node.props.y + offset.y;
                const dist = Math.hypot(px - x, py - y);
                if (dist < best) {
                    best = dist;
                    nearest = { node, index: i, x: px, y: py };
                }
            }
        }
        return nearest;
    }

    private setEdgeDisplay(exchange: EdgeExchange | undefined, display: string) {
        if (exchange) exchange.elementContainer.style.display = display;
    }

    private syncConfigEdge(edge: Edge) {
        const nodes = this.props.flowchart.getNodeElements() as NodeComponent[];
        const cfg = this.props.flowchart.getConfig().edges[this.props.actives.indexOf(edge)];
        if (cfg) {
            cfg.startNodeIndex = nodes.indexOf(edge.startNode) + 1;
            cfg.endNodeIndex = nodes.indexOf(edge.endNode) + 1;
            cfg.inputTarget = edge.inputTarget + 1;
            cfg.outputTarget = edge.outputTarget + 1;
        }
    }

    private validateConnection(params: { source: NodeComponent; target: NodeComponent; sourceHandle: number; targetHandle: number }): boolean {
        return this.props.flowchart.getConfig().validateConnection?.(params) ?? true;
    }

    public startNewEdgeFromNode(startNode: NodeComponent, outputIndex: number) {
        // porta de saída já conectada → reconexão em vez de nova aresta
        const existing = this.props.actives.find(active => active.startNode === startNode && active.outputTarget === outputIndex);
        if (existing) {
            this.reconnecting = existing;
            const idx = this.props.actives.indexOf(existing);
            this.setEdgeDisplay(this.edgeElements[idx], 'none');
        }

        const offset = startNode.getHandleOffset('outputs', outputIndex);
        // node fora do DOM: o gesto não pode começar
        if (!offset) return;

        const startX = startNode.props.x + offset.x;
        const startY = startNode.props.y + offset.y;
        this.gestureRect = this.getBoundingClientRect();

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
        if (this.reconnecting) {
            this.finishReconnect(endNode, inputIndex);
            return;
        }

        const existsEdge = this.props.actives.some(active => active.endNode === endNode && active.inputTarget === inputIndex && active.outputTarget === this.currentOutputIndex && active.startNode === this.currentStartNode);
        const params = {
            source: this.currentStartNode!,
            target: endNode,
            sourceHandle: this.currentOutputIndex!,
            targetHandle: inputIndex
        };
        const isValid = this.currentStartNode != endNode && !existsEdge && this.validateConnection(params);

        if (isValid) {
            const newEdge: Edge = {
                startNode: this.currentStartNode!,
                endNode,
                inputTarget: inputIndex,
                outputTarget: this.currentOutputIndex,
                edgeIndex: this.createEdgeIndex(this.currentStartNode!, this.currentOutputIndex, endNode, inputIndex)
            };
            const exchange = this.createEdgeFor(newEdge);
            this.props.actives.push(newEdge);
            this.updateEdge(newEdge, exchange);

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
                detail: params
            }));
        }
        this.hasNewEdge = false;
        this.newEdge.elementContainer.style.display = 'none';
        this.currentStartNode = null;
        this.currentOutputIndex = -1;
    }

    private finishReconnect(endNode: NodeComponent, inputIndex: number) {
        const edge = this.reconnecting!;
        this.reconnecting = null;

        const params = { source: edge.startNode, target: endNode, sourceHandle: edge.outputTarget, targetHandle: inputIndex };
        const duplicate = this.props.actives.some(a => a !== edge && a.startNode === edge.startNode && a.outputTarget === edge.outputTarget && a.endNode === endNode && a.inputTarget === inputIndex);
        const isValid = endNode !== edge.startNode && !duplicate && this.validateConnection(params);

        if (isValid) {
            edge.endNode = endNode;
            edge.inputTarget = inputIndex;
            edge.id = this.createEdgeIndex(edge.startNode, edge.outputTarget, endNode, inputIndex);
            this.syncConfigEdge(edge);
            this.props.flowchart.dispatchEvent(new CustomEvent('reconnect', { bubbles: true, composed: true, detail: { edge, ...params } }));
        }

        const idx = this.props.actives.indexOf(edge);
        if (idx > -1) {
            this.setEdgeDisplay(this.edgeElements[idx], '');
            // só essa aresta mudou de destino
            this.updateEdge(edge, this.edgeElements[idx]);
        }

        this.hasNewEdge = false;
        this.newEdge.elementContainer.style.display = 'none';
        this.currentStartNode = null;
        this.currentOutputIndex = -1;
    }
}

customElements.define("edges-component", EdgesComponent);