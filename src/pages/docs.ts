import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const exampleConfig: FlowChartConfig = {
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

export class DocsPage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="page-head">
        <h1>Documentação</h1>
        <p class="lede">Tudo que a biblioteca faz, em ordem: instalar, desenhar o primeiro diagrama e configurar nodes, arestas, callbacks e temas.</p>
      </div>

      <div class="docs">
        <nav class="docs-toc" aria-label="Seções da documentação">
          <a href="#instalacao">Instalação</a>
          <a href="#comeco-rapido">Começo rápido</a>
          <a href="#configuracao">Configuração</a>
          <a href="#nodes">Nodes</a>
          <a href="#arestas">Arestas</a>
          <a href="#callbacks">Callbacks e dados</a>
          <a href="#api-imperativa">API imperativa</a>
          <a href="#eventos">Eventos</a>
          <a href="#interacao">Interações e seleção</a>
          <a href="#temas">Temas</a>
          <a href="#exemplo">Exemplo vivo</a>
        </nav>

        <article class="docs-body">
          <h2 id="instalacao">Instalação</h2>
          <p>A biblioteca é um pacote npm com tipos TypeScript incluídos e nenhuma dependência de runtime.</p>
          <pre class="code">npm i vanilla-flow</pre>
          <p>Funciona em qualquer projeto que suporte Web Components. Os exemplos usam TypeScript, mas JavaScript puro funciona igual.</p>

          <h2 id="comeco-rapido">Começo rápido</h2>
          <p>Descreva os nodes com posição e portas, liste as conexões e anexe o diagrama ao DOM:</p>
          <pre class="code">import { FlowChart } from 'vanilla-flow';

const chart = new FlowChart({
  nodes: [
    { id: 1, x: 100, y: 160, inputs: 0, outputs: 1, header: 'API', content: 'Lambda' },
    { id: 2, x: 360, y: 160, inputs: 1, outputs: 0, header: 'DB', content: 'DynamoDB' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
  ],
});

document.body.appendChild(chart);</pre>
          <p>O diagrama já vem interativo: arraste os nodes, use a roda do mouse para o zoom e dê clique duplo em uma conexão para removê-la.</p>

          <h2 id="configuracao">Configuração</h2>
          <p>Tudo que o FlowChart aceita está no objeto de configuração:</p>
          <table>
            <thead>
              <tr><th>Propriedade</th><th>Tipo</th><th>Obrigatório</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              <tr><td><code>nodes</code></td><td>NodeProps[]</td><td>sim</td><td>lista de nodes do diagrama</td></tr>
              <tr><td><code>edges</code></td><td>EdgeConfig[]</td><td>sim</td><td>conexões entre os nodes, pelos índices da lista <code>nodes</code></td></tr>
              <tr><td><code>nodeCss</code></td><td>string</td><td>não</td><td>CSS aplicado a todos os nodes</td></tr>
              <tr><td><code>headerCss</code></td><td>string</td><td>não</td><td>CSS do cabeçalho de cada node</td></tr>
              <tr><td><code>contentCss</code></td><td>string</td><td>não</td><td>CSS do corpo de cada node</td></tr>
              <tr><td><code>flowCss</code></td><td>string</td><td>não</td><td>CSS da área do diagrama (fundo)</td></tr>
              <tr><td><code>cssImports</code></td><td>string[]</td><td>não</td><td>CSS externas importadas junto (ícones, fontes)</td></tr>
              <tr><td><code>onNodeClick</code></td><td>(node) =&gt; void</td><td>não</td><td>dispara ao clicar em um node</td></tr>
              <tr><td><code>onEdgeClick</code></td><td>(edge) =&gt; void</td><td>não</td><td>dispara ao clicar em uma conexão</td></tr>
              <tr><td><code>onConnect</code></td><td>(params) =&gt; void</td><td>não</td><td>dispara ao criar uma nova conexão</td></tr>
              <tr><td><code>validateConnection</code></td><td>(params) =&gt; boolean</td><td>não</td><td>retorne <code>false</code> para recusar uma conexão</td></tr>
              <tr><td><code>snapToGrid</code></td><td>boolean</td><td>não</td><td>alinha o arrasto ao grid</td></tr>
              <tr><td><code>snapGrid</code></td><td>[number, number]</td><td>não</td><td>tamanho do grid em pixels (padrão 20×20)</td></tr>
            </tbody>
          </table>

          <h2 id="nodes">Nodes</h2>
          <p>Cada item da lista <code>nodes</code> é um NodeProps:</p>
          <table>
            <thead>
              <tr><th>Propriedade</th><th>Tipo</th><th>Obrigatório</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              <tr><td><code>id</code></td><td>number</td><td>sim</td><td>identificador único do node</td></tr>
              <tr><td><code>x</code>, <code>y</code></td><td>number</td><td>sim</td><td>posição no diagrama</td></tr>
              <tr><td><code>inputs</code></td><td>number</td><td>sim</td><td>quantidade de portas de entrada</td></tr>
              <tr><td><code>outputs</code></td><td>number</td><td>sim</td><td>quantidade de portas de saída</td></tr>
              <tr><td><code>header</code></td><td>string</td><td>não</td><td>texto do cabeçalho do node</td></tr>
              <tr><td><code>content</code></td><td>string</td><td>não</td><td>corpo do node (aceita HTML)</td></tr>
              <tr><td><code>iconCss</code></td><td>string</td><td>não</td><td>classe de ícone (ex.: <code>fa-database</code>)</td></tr>
              <tr><td><code>nodeCss</code></td><td>string</td><td>não</td><td>CSS específico deste node, sobrepõe o do diagrama</td></tr>
              <tr><td><code>headerCss</code></td><td>string</td><td>não</td><td>CSS do cabeçalho deste node</td></tr>
              <tr><td><code>contentCss</code></td><td>string</td><td>não</td><td>CSS do corpo deste node</td></tr>
              <tr><td><code>data</code></td><td>Record</td><td>não</td><td>dados livres, úteis em callbacks</td></tr>
            </tbody>
          </table>

          <h2 id="arestas">Arestas</h2>
          <p>Cada conexão liga dois nodes pelas posições na lista <code>nodes</code> (começando em 1):</p>
          <table>
            <thead>
              <tr><th>Propriedade</th><th>Tipo</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              <tr><td><code>startNodeIndex</code></td><td>number</td><td>índice do node de origem</td></tr>
              <tr><td><code>endNodeIndex</code></td><td>number</td><td>índice do node de destino</td></tr>
              <tr><td><code>outputTarget</code></td><td>number</td><td>qual porta de saída usar</td></tr>
              <tr><td><code>inputTarget</code></td><td>number</td><td>qual porta de entrada usar</td></tr>
              <tr><td><code>edgeIndex</code></td><td>string</td><td>identificador opcional</td></tr>
              <tr><td><code>type</code></td><td>string</td><td><code>bezier</code>, <code>straight</code> ou <code>smoothstep</code></td></tr>
              <tr><td><code>data</code></td><td>any</td><td>dados opcionais associados à aresta</td></tr>
            </tbody>
          </table>
          <p>Além das conexões declaradas, o usuário pode criar arestas arrastando da porta de saída de um node até a porta de entrada de outro, e removê-las com clique duplo sobre a linha.</p>

          <h2 id="callbacks">Callbacks e dados</h2>
          <p><code>onNodeClick</code> e <code>onEdgeClick</code> recebem o elemento tocado e o que você anexou em <code>data</code>:</p>
          <pre class="code">const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [/* ... */],
  onNodeClick: (node) => {
    console.log('node clicado:', node.props.header);
    console.log('dados:', node.props.data);
  },
  onEdgeClick: (edge) => {
    console.log('aresta:', edge.startNodeIndex, edge.endNodeIndex);
  },
});</pre>
          <p>Cada node expõe <code>getData()</code> e <code>setData()</code>, então um modal de edição pode ler e gravar os dados direto no diagrama.</p>

          <h2 id="api-imperativa">API imperativa</h2>
          <p>Além da config declarativa, o diagrama expõe uma API imperativa para manipulação programática:</p>
          <table>
            <thead>
              <tr><th>Método</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              <tr><td><code>getNodes() / getNode(id)</code></td><td>lista ou busca um node (por id, número ou elemento)</td></tr>
              <tr><td><code>addNode() / addNodes() / updateNode() / deleteNode()</code></td><td>CRUD de nodes</td></tr>
              <tr><td><code>getEdges() / getEdge(id) / addEdge() / deleteEdge()</code></td><td>CRUD de arestas</td></tr>
              <tr><td><code>fitView() / fitBounds() / zoomTo() / setCenter()</code></td><td>controle de viewport</td></tr>
              <tr><td><code>getViewport() / setViewport()</code></td><td>ler e gravar translate + zoom</td></tr>
              <tr><td><code>screenToFlowPosition() / flowToScreenPosition()</code></td><td>conversão de coordenadas</td></tr>
              <tr><td><code>getSelection() / selectNodes() / selectAll() / clearSelection() / deleteSelection()</code></td><td>seleção programática</td></tr>
            </tbody>
          </table>
          <pre class="code">chart.addEdge({ source: 1, target: 2, type: 'smoothstep' });
chart.fitView();
chart.getViewport(); // { x, y, zoom }
chart.deleteNode(3);</pre>
          <p>Tipos de aresta disponíveis: <code>bezier</code> (padrão), <code>straight</code> e <code>smoothstep</code>.</p>

          <h2 id="eventos">Eventos</h2>
          <p>O diagrama dispara CustomEvents que borbulham pelo DOM — use <code>addEventListener</code> para ouvir:</p>
          <pre class="code">chart.addEventListener('connect', (e) =&gt; console.log(e.detail));
// também: connectStart, connectEnd, reconnect,
// moveStart, move, moveEnd,
// nodeDragStart, nodeDrag, nodeDragEnd, nodeResizeEnd,
// edgeSelect, selectionChange</pre>

          <h2 id="interacao">Interações e seleção</h2>
          <p>Além do arrasto de nodes e da criação de conexões, o diagrama suporta seleção e edição direta:</p>
          <ul>
            <li><strong>Seleção</strong>: clique seleciona um node; <code>Shift</code>+clique adiciona ou remove da seleção; arraste sobre o fundo (marquee) seleciona tudo o que intersecta; <code>Ctrl/Cmd+A</code> seleciona tudo.</li>
            <li><strong>Teclado</strong>: <code>Delete</code>/<code>Backspace</code> remove a seleção; <code>Escape</code> limpa.</li>
            <li><strong>Arrasto em grupo</strong>: com vários nodes selecionados, arrastar um move todos.</li>
            <li><strong>Redimensionamento</strong>: nodes selecionados ganham um alça no canto inferior direito.</li>
            <li><strong>Reconexão</strong>: arraste a porta de saída de uma conexão existente para outra porta de entrada.</li>
            <li><strong>Zoom por pinça</strong>: em dispositivos touch, afaste ou junte dois dedos para dar zoom.</li>
          </ul>
          <h3 id="configuracao-interacao">Configuração da interação</h3>
          <pre class="code">const config = {
  nodes: [/* ... */],
  edges: [],
  snapToGrid: true,              // arrasta alinhando ao grid
  snapGrid: [20, 20],             // tamanho do grid (px)
  validateConnection: (params) =&gt; {
    // retorne false para recusar a conexão
    return params.source !== params.target;
  },
};</pre>
          <p>Com <code>validateConnection</code>, tanto conexões criadas por arrasto quanto <code>chart.addEdge()</code> passam pela mesma validação. Para labels em arestas, use a API imperativa:</p>
          <pre class="code">const edge = chart.addEdge({ source: 1, target: 2, label: 'pedido' });</pre>
          <p>A seleção e a exclusão também são programáveis: <code>chart.getSelection()</code>, <code>chart.selectNodes(nodes)</code>, <code>chart.selectAll()</code>, <code>chart.clearSelection()</code> e <code>chart.deleteSelection()</code>.</p>

          <h2 id="temas">Temas</h2>
          <p>As classes de CSS do diagrama são strings livremente: aplique o tema do seu produto em <code>nodeCss</code>, <code>headerCss</code> e <code>flowCss</code>, e personalize node a node quando precisar:</p>
          <pre class="code">const config = {
  nodes: [/* ... */],
  edges: [/* ... */],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 140px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
  flowCss: 'background-color: #FAFAF7;',
};</pre>
          <p>O <code>iconCss</code> de cada node funciona junto com bibliotecas de ícone importadas via <code>cssImports</code>, como o Font Awesome.</p>

          <h2 id="exemplo">Exemplo vivo</h2>
          <p>Um diagrama rodando agora, exatamente com os valores da seção Temas:</p>
          <div class="frame demo-board" id="live-example"></div>
        </article>
      </div>
    `;

    const host = this.querySelector('#live-example') as HTMLElement;
    host.appendChild(new FlowChart(exampleConfig));
  }
}

customElements.define('docs-page', DocsPage);