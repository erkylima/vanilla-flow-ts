import { describe, it, expect } from 'vitest';
import { NodeComponent } from '../src/components/NodeComponent/index';

describe('NodeComponent', () => {
    it('renderiza os pontos de entrada e saída conforme as props', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 2, outputs: 1 });
        document.body.appendChild(node);
        const shadow = node.shadowRoot!;
        expect(shadow.querySelectorAll('.input')).toHaveLength(2);
        expect(shadow.querySelectorAll('.output')).toHaveLength(1);
    });

    it('renderiza header e content', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 0, outputs: 0, header: 'API', content: 'Pedidos' });
        document.body.appendChild(node);
        const shadow = node.shadowRoot!;
        expect(shadow.querySelector('.header')!.textContent).toBe('API');
        expect(shadow.querySelector('.content')!.textContent).toBe('Pedidos');
    });

    it('define a posição via setPosition (transform, não layout)', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 0, outputs: 0 });
        node.setPosition(120, 80);
        expect(node.style.transform).toBe('translate(120px, 80px)');
        expect(node.style.left).toBe('');
        expect(node.style.top).toBe('');
    });

    it('armazena e recupera dados do nó', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 0, outputs: 0 });
        node.setData({ label: 'node-a' });
        expect(node.getData()).toEqual({ label: 'node-a' });
    });

    it('alterna a classe active no duplo clique', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 0, outputs: 0 });
        document.body.appendChild(node);
        node.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        expect(node.className).toBe('active');
        node.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        expect(node.className).toBe('');
    });
});

describe('NodeComponent — orientation dos ports', () => {
    // jsdom não computa layout: os rects dos handles são forjados por elemento
    const fakeRect = (left: number, top: number, width: number, height: number) =>
        ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }) as DOMRect;

    it('por padrão (horizontal) os ports seguem o layout dos lados', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 2, outputs: 1 });
        document.body.appendChild(node);
        const css = node.shadowRoot!.querySelector('style')!.textContent!;
        expect(css).toContain('flex-direction: column');
        expect(css).toContain('left: calc(12px * -0.1)');
        expect(css).toContain('right: calc(12px * -1.5)');
    });

    it('orientation vertical coloca os inputs no topo e os outputs na base', () => {
        const node = new NodeComponent({ id: 1, x: 0, y: 0, inputs: 2, outputs: 2, orientation: 'vertical' });
        document.body.appendChild(node);
        const css = node.shadowRoot!.querySelector('style')!.textContent!;
        expect(css).toContain('flex-direction: row');
        expect(css).toContain('left: 50%; top: calc(12px * -0.1)');
        expect(css).toContain('left: 50%; bottom: calc(12px * -1.5)');
        expect(css).not.toContain('right: calc');
    });

    it('getHandleOffset na vertical ancora o input pelo topo e o output pelo centro', () => {
        const node = new NodeComponent({ id: 1, x: 100, y: 100, inputs: 2, outputs: 1, orientation: 'vertical' });
        document.body.appendChild(node);
        node.getBoundingClientRect = () => fakeRect(100, 100, 100, 40);
        const shadow = node.shadowRoot!;
        (shadow.querySelectorAll('.input')[0] as HTMLElement).getBoundingClientRect = () => fakeRect(120, 93, 6, 12);
        (shadow.querySelectorAll('.output')[0] as HTMLElement).getBoundingClientRect = () => fakeRect(140, 136, 12, 12);
        // input: centro em x (123-100), borda superior em y (93-100)
        expect(node.getHandleOffset('inputs', 0)).toEqual({ x: 23, y: -7 });
        // output: centro em x e y (146-100, 142-100)
        expect(node.getHandleOffset('outputs', 0)).toEqual({ x: 46, y: 42 });
    });

    it('getHandleOffset no horizontal mantém a ancoragem original', () => {
        const node = new NodeComponent({ id: 1, x: 100, y: 100, inputs: 1, outputs: 1 });
        document.body.appendChild(node);
        node.getBoundingClientRect = () => fakeRect(100, 100, 100, 40);
        const shadow = node.shadowRoot!;
        (shadow.querySelector('.input') as HTMLElement).getBoundingClientRect = () => fakeRect(95, 114, 6, 12);
        (shadow.querySelector('.output') as HTMLElement).getBoundingClientRect = () => fakeRect(110, 114, 12, 12);
        // input ancora na borda esquerda do port (95-100), output no centro
        expect(node.getHandleOffset('inputs', 0)).toEqual({ x: -5, y: 20 });
        expect(node.getHandleOffset('outputs', 0)).toEqual({ x: 16, y: 20 });
    });
});
describe('NodeComponent — ports customizados (renderPort)', () => {
    it('renderPort com HTML vira o conteúdo do port', () => {
        const node = new NodeComponent({
            id: 1, x: 0, y: 0, inputs: 1, outputs: 1,
            renderPort: (kind) => `<i class="fa fa-${kind === 'input' ? 'sign-in' : 'sign-out'}"></i>`,
        });
        document.body.appendChild(node);
        const shadow = node.shadowRoot!;
        const customs = shadow.querySelectorAll('.port-custom');
        expect(customs).toHaveLength(2);
        expect(customs[0].querySelector('i')).not.toBeNull();
        expect(shadow.querySelectorAll('.input')).toHaveLength(0);
        expect(shadow.querySelectorAll('.output')).toHaveLength(0);
    });

    it('renderPort com HTMLElement usa o elemento como o port', () => {
        const icon = document.createElement('i');
        icon.className = 'fa fa-bolt';
        const node = new NodeComponent({
            id: 1, x: 0, y: 0, inputs: 1, outputs: 0,
            renderPort: () => icon,
        });
        document.body.appendChild(node);
        expect(node.shadowRoot!.querySelector('.fa-bolt')).toBe(icon);
        // o elemento customizado herda pointer-events: none de .inputs —
        // precisa religar para o clique que conecta edges funcionar
        expect(icon.style.pointerEvents).toBe('all');
    });
});
