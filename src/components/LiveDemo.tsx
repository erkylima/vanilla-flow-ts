import { useEffect, useRef } from 'react';
import type { FlowChartConfig } from 'vanilla-flow';

type LiveDemoProps = {
  /** 'tema' reproduz o exemplo da seção Temas; 'componentes' monta o exemplo de componentes visuais */
  variant: 'tema' | 'componentes';
};

const temaConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 160, inputs: 0, outputs: 1, header: 'Evento', content: 'SQS' },
    { id: 2, x: 260, y: 160, inputs: 1, outputs: 1, header: 'Consumer', content: 'Lambda' },
    { id: 3, x: 480, y: 160, inputs: 1, outputs: 0, header: 'Reserva', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
  ],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 120px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
};

const componentesConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 40, y: 140, inputs: 0, outputs: 1, header: 'Webhook', content: 'API Gateway' },
    { id: 2, x: 280, y: 60, inputs: 1, outputs: 1, header: 'Fila', content: 'SQS' },
    { id: 3, x: 280, y: 240, inputs: 1, outputs: 1, header: 'Job', content: 'Lambda' },
    { id: 4, x: 520, y: 150, inputs: 1, outputs: 0, header: 'Banco', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
  ],
  background: 'grid',
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
};

export default function LiveDemo({ variant }: LiveDemoProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let disposed = false;

    // Import dinâmico: vanilla-flow registra os custom elements no carregamento
    // do módulo e toca em `customElements`, que não existe no Node durante o
    // SSG do Docusaurus. Carregar só dentro do effect mantém o build seguro.
    import('vanilla-flow').then((lib) => {
      if (disposed || !host) return;
      const { FlowChart, FlowControls, FlowMiniMap, FlowPanels, FlowNodeToolbar } = lib;

      const chart = new FlowChart(variant === 'tema' ? temaConfig : componentesConfig);
      host.appendChild(chart);

      if (variant !== 'componentes') return;

      chart.wrapper.appendChild(new FlowControls({ orientation: 'vertical' }));
      chart.wrapper.appendChild(new FlowMiniMap());

      const panels = new FlowPanels();
      panels.setAttribute('position', 'top-right');
      chart.wrapper.appendChild(panels);

      const updatePanels = () => {
        const selection = chart.getSelection();
        panels.textContent =
          selection.nodes.length > 0
            ? `${selection.nodes.length} node(s) selecionado(s)`
            : 'selecione um node';
      };
      updatePanels();
      chart.addEventListener('selectionChange', updatePanels);

      const toolbar = new FlowNodeToolbar();
      toolbar.innerHTML =
        '<button data-action="duplicate">Duplicar</button>' +
        '<button data-action="remove">Remover</button>';
      toolbar.addEventListener('click', (event) => {
        const action = (event.target as HTMLElement).closest('button')?.dataset.action;
        const selection = chart.getSelection().nodes;
        if (!action || selection.length === 0) return;
        if (action === 'remove') {
          chart.deleteSelection();
          return;
        }
        selection.forEach((node) => {
          chart.addNode({
            ...node.props,
            id: Date.now() + Math.floor(Math.random() * 1e6),
            x: node.props.x + 40,
            y: node.props.y + 40,
          });
        });
      });
      chart.wrapper.appendChild(toolbar);
    });

    return () => {
      disposed = true;
      host.innerHTML = '';
    };
  }, [variant]);

  return <div ref={hostRef} className="vf-demo" aria-label="Diagrama de exemplo interativo" />;
}