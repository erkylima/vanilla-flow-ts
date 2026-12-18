import { describe, it, expect } from 'vitest';
import {
    getStraightPath,
    getBezierPath,
    getSmoothStepPath,
    getEdgePath
} from '../src/util/pathUtils';

describe('getStraightPath', () => {
    it('gera linha reta entre dois pontos', () => {
        expect(getStraightPath({ x: 0, y: 0 }, { x: 100, y: 50 })).toBe('M 0,0 L 100,50');
    });
});

describe('getBezierPath', () => {
    it('gera curva com tangentes horizontais no ponto médio', () => {
        const d = getBezierPath({ x: 0, y: 0 }, { x: 100, y: 100 });
        expect(d).toBe('M 0,0 C 50,0 50,100 100,100');
    });
});

describe('getSmoothStepPath', () => {
    it('gera escada com cantos arredondados', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { borderRadius: 10 });
        expect(d).toContain('H');
        expect(d).toContain('Q');
        expect(d).toContain('V 100');
        expect(d.startsWith('M 0,0')).toBe(true);
    });

    it('cai para reta quando o raio não cabe', () => {
        expect(getSmoothStepPath({ x: 0, y: 0 }, { x: 0.6, y: 100 })).toBe(getStraightPath({ x: 0, y: 0 }, { x: 0.6, y: 100 }));
    });

    it('usa raio padrão de 5', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 });
        expect(d).toContain('Q 100,0 100,5');
    });
});

describe('getEdgePath', () => {
    it('encaminha pelo tipo', () => {
        const source = { x: 0, y: 0 };
        const target = { x: 10, y: 10 };
        expect(getEdgePath('straight', source, target)).toBe(getStraightPath(source, target));
        expect(getEdgePath('smoothstep', source, target)).toBe(getSmoothStepPath(source, target));
        expect(getEdgePath('bezier', source, target)).toBe(getBezierPath(source, target));
        expect(getEdgePath('inexistente' as any, source, target)).toBe(getBezierPath(source, target));
    });
});