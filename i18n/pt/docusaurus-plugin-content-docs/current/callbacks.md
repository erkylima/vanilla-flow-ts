# Callbacks e dados

`onNodeClick` e `onEdgeClick` recebem o elemento tocado e o que você anexou em `data`:

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [/* ... */],
  onNodeClick: (node) => {
    console.log('node clicado:', node.props.header);
    console.log('dados:', node.props.data);
  },
  onEdgeClick: (edge) => {
    console.log('aresta:', edge.startNodeIndex, edge.endNodeIndex);
  },
});
```

**Gotcha**: `onNodeClick` dispara no **clique duplo** em um node (o nome diz
"click", mas o listener é um `dblclick`) — o clique simples seleciona o node
(ver [Interações](./interactions.md)). O `onEdgeClick` dispara no clique simples
sobre a linha da aresta.

Cada node expõe `getData()` e `setData()`, então um modal de edição pode ler e gravar os dados direto no diagrama.

## Padrão: modal de edição por node

O demo antigo abria um modal editável no clique duplo de cada node — o padrão
reutilizável é um custom element simples que lê e grava via `getData()`/`setData()`:

```ts
class EditableModal extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div style="position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4);
                  display: flex; align-items: center; justify-content: center;">
        <div style="background: #fff; padding: 24px 32px; border-radius: 8px;">
          <div id="modal-body"></div>
        </div>
      </div>`;
  }
  setContent(html: string) {
    const body = this.querySelector('#modal-body');
    if (body) body.innerHTML = html;
  }
}
customElements.define('editable-modal', EditableModal);

const chart = new FlowChart({
  nodes: [
    { id: 1, x: 100, y: 200, inputs: 0, outputs: 1, header: 'Auth',
      data: { auth: true, connection_interface: 'arn:aws:cognito-idp:...' } },
  ],
  edges: [],
  onNodeClick: (node) => {
    const modal = document.createElement('editable-modal') as EditableModal;
    document.body.appendChild(modal);
    modal.setContent(buildFormHtml(node)); // form a partir de node.getData()
    modal.querySelector('#data-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      node.setData(collectForm(e.target as HTMLFormElement)); // grava de volta
    });
  },
});
```

O recipe de [Microsserviços AWS](./recipes/aws-microservices.md) usa esse
mesmo fluxo de dados (com um painel em vez de modal, para o demo ao vivo do
site).

## Conexões programáticas

Para criar conexões programaticamente, ouça o evento [`connect`](./events.md)
ou use o callback `onConnect` da configuração — ele é um atalho para o evento,
recebendo o mesmo `ConnectParams` (`source`, `target`, `sourceHandle`,
`targetHandle`):

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [],
  onConnect: ({ source, target, sourceHandle, targetHandle }) => {
    // sincronize com o seu backend de arquitetura
    console.log(`${source.props.id}:${sourceHandle} -> ${target.props.id}:${targetHandle}`);
  },
});
```

`validateConnection` é o outro gancho: retorne `false` para recusar uma
conexão (vale para arrasto do usuário **e** para `chart.addEdge()`).