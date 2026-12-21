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

    it('sai perpendicular ao port vertical do node de origem', () => {
        const d = getBezierPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { sourceOrientation: 'vertical' });
        expect(d).toBe('M 0,0 C 0,50 50,100 100,100');
    });

    it('chega perpendicular ao port vertical do node de destino', () => {
        const d = getBezierPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { targetOrientation: 'vertical' });
        expect(d).toBe('M 0,0 C 50,0 100,50 100,100');
    });

    it('mantém o piso do offset vertical quando os ports estão na mesma altura', () => {
        const d = getBezierPath({ x: 0, y: 0 }, { x: 100, y: 0 }, { sourceOrientation: 'vertical', targetOrientation: 'vertical' });
        expect(d).toBe('M 0,0 C 0,20 100,-20 100,0');
    });
});

describe('getSmoothStepPath', () => {
    it('gera escada em Z com cantos arredondados (H→H)', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { borderRadius: 10 });
        expect(d).toBe('M 0,0 H 40 Q 50,0 50,10 V 90 Q 50,100 60,100 H 100');
        expect(d.startsWith('M 0,0')).toBe(true);
    });

    it('cai para reta quando o raio não cabe', () => {
        expect(getSmoothStepPath({ x: 0, y: 0 }, { x: 0.6, y: 100 })).toBe(getStraightPath({ x: 0, y: 0 }, { x: 0.6, y: 100 }));
    });

    it('usa raio padrão de 5', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 });
        expect(d).toContain('Q 50,0 50,5');
    });

    it('H→V mantém a escada clássica e termina vertical', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { sourceOrientation: 'horizontal', targetOrientation: 'vertical' });
        expect(d).toBe('M 0,0 H 95 Q 100,0 100,5 V 100');
    });

    it('V→H sai do port vertical e chega horizontal ao destino', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { sourceOrientation: 'vertical', targetOrientation: 'horizontal' });
        expect(d).toBe('M 0,0 V 95 Q 0,100 5,100 H 100');
    });

    it('V→V gera Z vertical e termina no port de topo', () => {
        const d = getSmoothStepPath({ x: 0, y: 0 }, { x: 100, y: 100 }, { sourceOrientation: 'vertical', targetOrientation: 'vertical' });
        expect(d).toBe('M 0,0 V 45 Q 0,50 5,50 H 95 Q 100,50 100,55 V 100');
    });
});

describe('getEdgePath', () => {
    it('encaminha pelo tipo', () => {
        const source = { x: 0, y: 0 };
        const target = { x: 10, y: 10 };
        // 'straight' saiu como tipo de edge: configs antigas caem no bezier (default)
        expect(getEdgePath('straight' as any, source, target)).toBe(getBezierPath(source, target));
        expect(getEdgePath('smoothstep', source, target)).toBe(getSmoothStepPath(source, target));
        expect(getEdgePath('bezier', source, target)).toBe(getBezierPath(source, target));
        expect(getEdgePath('inexistente' as any, source, target)).toBe(getBezierPath(source, target));
    });

    it('repassa a orientação dos ports para o tipo', () => {
        const source = { x: 0, y: 0 };
        const target = { x: 100, y: 100 };
        const opts = { sourceOrientation: 'vertical' as const };
        expect(getEdgePath('bezier', source, target, opts)).toBe(getBezierPath(source, target, opts));
        expect(getEdgePath('smoothstep', source, target, opts)).toBe(getSmoothStepPath(source, target, opts));
    });
});

describe('entrada pelo lado certo do port (loop)', () => {
    it('bezier backward fecha em S invertido entrando pela esquerda', () => {
        const d = getBezierPath({ x: 100, y: 0 }, { x: 0, y: 100 });
        expect(d).toBe('M 100,0 C 150,0 -50,100 0,100');
    });

    it('bezier com target vertical acima do source chega de cima', () => {
        const d = getBezierPath({ x: 0, y: 100 }, { x: 100, y: 0 }, { targetOrientation: 'vertical' });
        expect(d).toBe('M 0,100 C 50,100 100,-50 100,0');
    });

    it('straight backward delega para a curva de loop', () => {
        expect(getStraightPath({ x: 100, y: 0 }, { x: 0, y: 100 })).toBe('M 100,0 C 150,0 -50,100 0,100');
    });

    it('smoothstep backward delega para a curva de loop', () => {
        expect(getSmoothStepPath({ x: 100, y: 0 }, { x: 0, y: 100 }, { borderRadius: 10 })).toBe('M 100,0 C 150,0 -50,100 0,100');
    });

    it('straight forward diagonal continua reta', () => {
        expect(getStraightPath({ x: 0, y: 0 }, { x: 100, y: 50 })).toBe('M 0,0 L 100,50');
    });

    it('mixed: source horizontal backward + target vertical forward', () => {
        const d = getStraightPath({ x: 200, y: 0 }, { x: 100, y: 100 }, {
            sourceOrientation: 'horizontal',
            targetOrientation: 'vertical'
        });
        expect(d).toBe('M 200,0 C 250,0 100,50 100,100');
    });

    it('getEdgePath de smoothstep backward com orientação vertical chega de cima', () => {
        expect(getEdgePath('smoothstep', { x: 0, y: 100 }, { x: 100, y: 0 }, { targetOrientation: 'vertical' }))
            .toBe('M 0,100 C 50,100 100,-50 100,0');
    });
});