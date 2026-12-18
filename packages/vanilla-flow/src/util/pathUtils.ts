export type EdgeType = 'bezier' | 'straight' | 'smoothstep';

export interface XYPosition {
    x: number;
    y: number;
}

export interface SmoothStepOptions {
    borderRadius?: number;
}

/**
 * Caminho retilíneo entre dois pontos.
 */
export function getStraightPath(source: XYPosition, target: XYPosition): string {
    return `M ${source.x},${source.y} L ${target.x},${target.y}`;
}

/**
 * Curva bézier com tangentes horizontais (estilo React Flow).
 */
export function getBezierPath(source: XYPosition, target: XYPosition): string {
    const centerX = (source.x + target.x) / 2;
    return `M ${source.x},${source.y} C ${centerX},${source.y} ${centerX},${target.y} ${target.x},${target.y}`;
}

/**
 * Escada com cantos arredondados. Cai para uma reta quando o raio
 * não cabe entre os dois pontos.
 */
export function getSmoothStepPath(source: XYPosition, target: XYPosition, options: SmoothStepOptions = {}): string {
    const { borderRadius = 5 } = options;
    const { x: sx, y: sy } = source;
    const { x: tx, y: ty } = target;

    const dx = tx - sx;
    const dy = ty - sy;
    const radius = Math.max(0, Math.min(borderRadius, Math.abs(dx) / 2, Math.abs(dy) / 2));

    if (radius < 0.5) {
        return getStraightPath(source, target);
    }

    const signX = Math.sign(dx);
    const signY = Math.sign(dy);
    const cornerX = sx + dx - signX * radius;
    const cornerY = sy + signY * radius;

    return [
        `M ${sx},${sy}`,
        `H ${cornerX}`,
        `Q ${sx + dx},${sy} ${sx + dx},${cornerY}`,
        `V ${ty}`,
    ].join(' ');
}

export function getEdgePath(type: EdgeType, source: XYPosition, target: XYPosition, options?: SmoothStepOptions): string {
    switch (type) {
        case 'straight':
            return getStraightPath(source, target);
        case 'smoothstep':
            return getSmoothStepPath(source, target, options);
        case 'bezier':
        default:
            return getBezierPath(source, target);
    }
}