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