import { describe, it, expect, vi } from 'vitest';
import { signal, computed, batch, flush } from '../src/core/store';

describe('signal', () => {
    it('guarda valor e permite update/peek', () => {
        const s = signal(1);
        expect(s.get()).toBe(1);
        expect(s.peek()).toBe(1);
        s.set(2);
        expect(s.get()).toBe(2);
        s.update(v => v + 3);
        expect(s.get()).toBe(5);
    });

    it('notifica subscribers uma vez por batch e para após unsubscribe', () => {
        const s = signal(0);
        const effect = vi.fn();
        const unsub = s.subscribe(effect);
        batch(() => {
            s.set(1);
            s.set(2);
        });
        flush();
        expect(effect).toHaveBeenCalledTimes(1);
        unsub();
        s.set(3);
        flush();
        expect(effect).toHaveBeenCalledTimes(1);
    });

    it('não notifica com valor idêntico (Object.is)', () => {
        const s = signal(7);
        const effect = vi.fn();
        s.subscribe(effect);
        s.set(7);
        flush();
        expect(effect).not.toHaveBeenCalled();
    });
});

describe('computed', () => {
    it('deriva valor e recalcula quando a dependência muda', () => {
        const a = signal(2);
        const b = signal(3);
        const sum = computed(() => a.get() + b.get());
        expect(sum.get()).toBe(5);
        a.set(10);
        flush();
        expect(sum.get()).toBe(13);
    });

    it('propaga para subscribers do valor derivado', () => {
        const s = signal(1);
        const doubled = computed(() => s.get() * 2);
        expect(doubled.get()).toBe(2);
        const effect = vi.fn();
        doubled.subscribe(effect);
        s.set(5);
        flush();
        expect(effect).toHaveBeenCalledTimes(1);
        expect(doubled.get()).toBe(10);
    });

    it('descasa dependências obsoletas após recomputar', () => {
        const useA = signal(true);
        const a = signal('a');
        const b = signal('b');
        const picked = computed(() => (useA.get() ? a.get() : b.get()));
        expect(picked.get()).toBe('a');
        useA.set(false);
        flush();
        expect(picked.get()).toBe('b');
        const effect = vi.fn();
        picked.subscribe(effect);
        // 'a' já não é dependência: mudar não deve notificar
        a.set('a2');
        flush();
        expect(effect).not.toHaveBeenCalled();
        b.set('b2');
        flush();
        expect(effect).toHaveBeenCalledTimes(1);
    });
});

describe('batch/flush', () => {
    it('batch aninhado só aplica no nível zero', () => {
        const s = signal(0);
        const effect = vi.fn();
        s.subscribe(effect);
        batch(() => {
            s.set(1);
            batch(() => {
                s.set(2);
            });
            // o batch interno não faz flush: o effect ainda não rodou
            expect(effect).not.toHaveBeenCalled();
        });
        expect(effect).toHaveBeenCalledTimes(1);
    });

    it('flush aplica os effects de forma síncrona, sem depender de rAF', () => {
        const s = signal(0);
        const effect = vi.fn();
        s.subscribe(effect);
        s.set(1);
        flush();
        expect(effect).toHaveBeenCalledTimes(1);
    });

    it('drena effects disparados durante o flush (cadeia)', () => {
        const s = signal(0);
        const other = signal(0);
        const order: string[] = [];
        s.subscribe(() => {
            order.push('s');
            other.set(1);
        });
        other.subscribe(() => order.push('other'));
        batch(() => s.set(1));
        expect(order).toEqual(['s', 'other']);
    });
});