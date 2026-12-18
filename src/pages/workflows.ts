export class WorkflowsPage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="page-head">
        <h1>Workflows</h1>
        <p class="lede">Diagramas prontos mostrando o que a biblioteca faz — cada um com uma configuração diferente de nodes, conexões e estilos.</p>
      </div>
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
    `;
  }
}

customElements.define('workflows-page', WorkflowsPage);