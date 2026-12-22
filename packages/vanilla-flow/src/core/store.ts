/**
 * Núcleo reativo do vanilla-flow — zero dependências.
 *
 * Modelo:
 * - `signal`: valor observável; writes marcam os effects inscritos como
 *   dirty e agendam um flush único por frame (requestAnimationFrame).
 * - `computed`: valor derivado de signals; recomputa sob demanda (pull).
 * - `batch(fn)`: coalesceia vários writes em um único flush ao final.
 * - `flush()`: aplica os effects pendentes de forma síncrona — mutações
 *   imperativas que precisam do resultado imediato a chamam ao final.
 */

export interface Signal<T> {
    get(): T;
    set(value: T): void;
    update(fn: (prev: T) => T): void;
    /** sem tracking de dependências (leitura "crua") */
    peek(): T;
    subscribe(effect: () => void): () => void;
}

type Effect = () => void;

let activeCell: SignalCell<unknown> | null = null;
let batchDepth = 0;
let flushing = false;
let flushScheduled = false;
const dirty = new Set<Effect>();
const MAX_FLUSH_PASSES = 100;

class SignalCell<T> implements Signal<T> {
    private value: T;
    private readonly source: (() => T) | null;
    private dirty: boolean;
    private deps = new Set<SignalCell<unknown>>();
    private readonly subs = new Set<Effect>();
    private notifying = false;
    private readonly propagate: Effect = () => {
        this.dirty = true;
        this.notify();
    };

    constructor(initialOrFn: T | (() => T)) {
        if (typeof initialOrFn === 'function') {
            this.source = initialOrFn as () => T;
            this.dirty = true;
            this.value = this.recompute();
        } else {
            this.source = null;
            this.dirty = false;
            this.value = initialOrFn;
        }
    }

    get(): T {
        if (this.source && this.dirty) this.value = this.recompute();
        if (activeCell) {
            // quem lê vira dependente de `this`: deps para o cleanup da
            // recomputação e subs do lido para receber o propagate do leitor
            activeCell.deps.add(this as SignalCell<unknown>);
            this.subs.add(activeCell.propagate);
        }
        return this.value;
    }

    peek(): T {
        if (this.source && this.dirty) this.value = this.recompute();
        return this.value;
    }

    set(value: T): void {
        if (Object.is(value, this.value)) return;
        this.value = value;
        this.notify();
    }

    update(fn: (prev: T) => T): void {
        this.set(fn(this.value));
    }

    subscribe(effect: Effect): () => void {
        this.subs.add(effect);
        return () => {
            this.subs.delete(effect);
        };
    }

    private notify(): void {
        if (this.notifying) return;
        this.notifying = true;
        try {
            for (const sub of [...this.subs]) invalidate(sub);
        } finally {
            this.notifying = false;
        }
    }

    private recompute(): T {
        this.dirty = false;
        const prevDeps = this.deps;
        this.deps = new Set();
        const prevActive = activeCell;
        activeCell = this as SignalCell<unknown>;
        try {
            return this.source!();
        } finally {
            activeCell = prevActive;
            for (const dep of prevDeps) {
                if (!this.deps.has(dep)) dep.subs.delete(this.propagate);
            }
        }
    }
}

function schedule(): void {
    // em batch, o flush ao final de fn() já aplica os effects pendentes —
    // agendar rAF aqui seria redundante (e vazaria frames em testes que
    // contam chamadas de requestAnimationFrame)
    if (flushing || batchDepth > 0 || flushScheduled || dirty.size === 0) return;
    flushScheduled = true;
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        window.requestAnimationFrame(() => {
            flushScheduled = false;
            flush();
        });
    } else {
        flush();
    }
}

/** Marca um effect como dirty e agenda o próximo flush. */
export function invalidate(effect: Effect): void {
    dirty.add(effect);
    schedule();
}

/** Aplica os effects pendentes de forma síncrona. */
export function flush(): void {
    if (flushing) return;
    flushing = true;
    flushScheduled = false;
    try {
        let passes = 0;
        while (dirty.size > 0 && passes < MAX_FLUSH_PASSES) {
            passes++;
            const effects = [...dirty];
            dirty.clear();
            for (const effect of effects) effect();
        }
    } finally {
        flushing = false;
    }
}

/** Coalesceia múltiplos writes em um único flush ao final de `fn`. */
export function batch(fn: () => void): void {
    batchDepth++;
    try {
        fn();
    } finally {
        batchDepth--;
        if (batchDepth === 0) flush();
    }
}

export function signal<T>(initial: T): Signal<T> {
    return new SignalCell<T>(initial);
}

export function computed<T>(fn: () => T): Signal<T> {
    return new SignalCell<T>(fn);
}