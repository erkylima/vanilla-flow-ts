export type EdgeType = 'bezier' | 'straight' | 'smoothstep';

export type EdgeOrientation = 'horizontal' | 'vertical';

export interface XYPosition {
    x: number;
    y: number;
}

/**
 * Orientação dos ports dos nodes origem/destino: o caminho sai perpendicular
 * ao port de origem e chega perpendicular ao port de destino.
 */
export interface EdgePathOptions {
    sourceOrientation?: EdgeOrientation;
    targetOrientation?: EdgeOrientation;
}

export interface SmoothStepOptions extends EdgePathOptions {
    borderRadius?: number;
}

/**
 * Caminho retilíneo entre dois pontos.
 */
export function getStraightPath(source: XYPosition, target: XYPosition): string {
    return `M ${source.x},${source.y} L ${target.x},${target.y}`;
}

/**
 * Curva bézier. Ports horizontais nos dois lados mantém o comportamento clássico
 * (tangentes horizontais no ponto médio); ports verticais fazem a curva sair do
 * port perpendicular a ele e chegar perpendicular ao port de destino.
 */
export function getBezierPath(source: XYPosition, target: XYPosition, options: EdgePathOptions = {}): string {
    const { sourceOrientation = 'horizontal', targetOrientation = 'horizontal' } = options;
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    // offset vertical sempre para fora do port (base = +y, topo = -y); o piso
    // mantém a curva bem-formada quando os ports estão na mesma altura
    const kv = Math.max(Math.abs(dy) / 2, 20);
    const c1 = sourceOrientation === 'vertical'
        ? { x: source.x, y: source.y + kv }
        : { x: source.x + dx / 2, y: source.y };
    const c2 = targetOrientation === 'vertical'
        ? { x: target.x, y: target.y - kv }
        : { x: target.x - dx / 2, y: target.y };
    return `M ${source.x},${source.y} C ${c1.x},${c1.y} ${c2.x},${c2.y} ${target.x},${target.y}`;
}

/**
 * Escada com cantos arredondados. Cai para uma reta quando o raio
 * não cabe entre os dois pontos. O primeiro e o último segmento seguem a
 * orientação dos ports (H para horizontais, V para verticais); com os dois
 * eixos iguais a escada vira um Z com dois cantos.
 */
export function getSmoothStepPath(source: XYPosition, target: XYPosition, options: SmoothStepOptions = {}): string {
    const { borderRadius = 5, sourceOrientation = 'horizontal', targetOrientation = 'horizontal' } = options;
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
    const sourceVertical = sourceOrientation === 'vertical';
    const targetVertical = targetOrientation === 'vertical';

    // eixos alternados (H→V ou V→H): um só canto, junto ao destino
    if (sourceVertical !== targetVertical) {
        if (sourceVertical) {
            return [
                `M ${sx},${sy}`,
                `V ${ty - signY * radius}`,
                `Q ${sx},${ty} ${sx + signX * radius},${ty}`,
                `H ${tx}`,
            ].join(' ');
        }
        return [
            `M ${sx},${sy}`,
            `H ${tx - signX * radius}`,
            `Q ${tx},${sy} ${tx},${sy + signY * radius}`,
            `V ${ty}`,
        ].join(' ');
    }

    // eixos iguais (H→H ou V→V): Z com dois cantos, segmento do meio no ponto médio
    if (!sourceVertical) {
        const midX = sx + dx / 2;
        return [
            `M ${sx},${sy}`,
            `H ${midX - signX * radius}`,
            `Q ${midX},${sy} ${midX},${sy + signY * radius}`,
            `V ${ty - signY * radius}`,
            `Q ${midX},${ty} ${midX + signX * radius},${ty}`,
            `H ${tx}`,
        ].join(' ');
    }
    const midY = sy + dy / 2;
    return [
        `M ${sx},${sy}`,
        `V ${midY - signY * radius}`,
        `Q ${sx},${midY} ${sx + signX * radius},${midY}`,
        `H ${tx - signX * radius}`,
        `Q ${tx},${midY} ${tx},${midY + signY * radius}`,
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
            return getBezierPath(source, target, options);
    }
}