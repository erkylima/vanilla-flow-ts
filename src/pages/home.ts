import { FlowChart, FlowChartConfig } from 'vanilla-flow';

const heroConfig: FlowChartConfig = {
  nodes: [
    { id: 1, x: 10, y: 160, inputs: 0, outputs: 1, header: 'Cliente', content: 'Web' },
    { id: 2, x: 140, y: 160, inputs: 1, outputs: 2, header: 'API', content: 'Gateway' },
    { id: 3, x: 270, y: 50, inputs: 1, outputs: 1, header: 'Fila', content: 'Eventos' },
    { id: 4, x: 390, y: 50, inputs: 1, outputs: 0, header: 'Worker', content: 'Processa' },
    { id: 5, x: 270, y: 260, inputs: 1, outputs: 0, header: 'Banco', content: 'Dados' },
  ],
  edges: [
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 5, outputTarget: 2, inputTarget: 1 },
  ],
  nodeCss: 'background-color: #fff; border: 1px solid #1D2530; width: 120px;',
  headerCss: 'background-color: #171E26; color: #FAFAF7; font-size: 12px;',
};

export class HomePage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <section class="hero">
        <div>
          <p class="kicker">biblioteca web components</p>
          <h1>Sua arquitetura, desenhada como código.</h1>
          <p class="lede">Defina nodes e conexões em TypeScript e a biblioteca desenha o diagrama interativo na tela — arraste, conecte e explore. Sem framework, sem build obrigatório.</p>
          <div class="cta-row">
            <a class="btn btn-primary" href="#docs">Ler a documentação</a>
            <a class="btn btn-ghost" href="#workflows">Ver workflows</a>
          </div>
          <p class="install"><code>npm i vanilla-flow</code></p>
        </div>
        <div>
          <div class="frame demo-board hero-board" id="hero-chart"></div>
          <p class="hero-note">arraste os nodes, use a roda do mouse para dar zoom e dê clique duplo em uma conexão para removê-la</p>
        </div>
      </section>

      <h2 class="sec">por dentro</h2>
      <div class="rows">
        <div class="row">
          <h3>Declarativo</h3>
          <p>Você escreve nodes e conexões; o FlowChart monta o diagrama, o zoom e o pan sozinho.</p>
        </div>
        <div class="row">
          <h3>Conexões de verdade</h3>
          <p>Arraste da saída de um node até a entrada de outro para criar uma aresta. Clique duplo em uma linha remove a conexão.</p>
        </div>
        <div class="row">
          <h3>CSS por node</h3>
          <p>nodeCss, headerCss e flowCss deixam o diagrama com a cara do seu produto — como os workflows abaixo mostram.</p>
        </div>
      </div>

      <h2 class="sec">workflows prontos</h2>
      <div class="rows">
        <a class="wf-row" href="#microservices">
          <h3>Arquitetura de Microsserviços AWS</h3>
          <p>API Gateway, Lambda e DynamoDB, com modal de dados ao clicar duplo em um node.</p>
        </a>
        <a class="wf-row" href="#batch">
          <h3>Processamento Batch com Workers</h3>
          <p>Pipeline em lotes: S3, Glue, Batch e Redshift em sequência.</p>
        </a>
        <a class="wf-row" href="#microfrontends">
          <h3>Composição de Micro Frontends</h3>
          <p>Um shell que roteia para frontends independentes por rota.</p>
        </a>
      </div>

      <h2 class="sec">documentação</h2>
      <p class="teaser">Instalação, configuração, API e temas — tudo em um lugar só.</p>
      <a class="btn btn-ghost" href="#docs">Abrir a documentação</a>
    `;

    const host = this.querySelector('#hero-chart') as HTMLElement;
    host.appendChild(new FlowChart(heroConfig));
  }
}

customElements.define('home-page', HomePage);