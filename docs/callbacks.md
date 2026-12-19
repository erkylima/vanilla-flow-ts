---
title: Callbacks and data
sidebar_position: 6
description: onNodeClick/onEdgeClick, per-node data, the edit-modal pattern and programmatic connections
---

# Callbacks and data

`onNodeClick` and `onEdgeClick` receive the touched element and whatever you
attached in `data`:

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [/* ... */],
  onNodeClick: (node) => {
    console.log('node clicked:', node.props.header);
    console.log('data:', node.props.data);
  },
  onEdgeClick: (edge) => {
    console.log('edge:', edge.startNodeIndex, edge.endNodeIndex);
  },
});
```

**Gotcha**: `onNodeClick` fires on a **double click** on a node (the name says
"click", but the listener is a `dblclick`) — a single click selects the node
(see [Interactions](./interactions.md)). `onEdgeClick` fires on a single click
over the edge line.

Every node exposes `getData()` and `setData()`, so an edit modal can read and
write the data straight into the diagram.

## Pattern: per-node edit modal

The old demo opened an editable modal on each node's double click — the
reusable pattern is a simple custom element that reads and writes via
`getData()`/`setData()`:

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
    modal.setContent(buildFormHtml(node)); // form from node.getData()
    modal.querySelector('#data-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      node.setData(collectForm(e.target as HTMLFormElement)); // writes back
    });
  },
});
```

The [AWS microservices](./recipes/aws-microservices.md) recipe uses this same
data flow (with a panel instead of a modal, for the site's live demo).

## Programmatic connections

To create connections programmatically, listen to the [`connect` event](./events.md)
or use the config's `onConnect` callback — it's a shortcut to the event,
receiving the same `ConnectParams` (`source`, `target`, `sourceHandle`,
`targetHandle`):

```ts
const chart = new FlowChart({
  nodes: [/* ... */],
  edges: [],
  onConnect: ({ source, target, sourceHandle, targetHandle }) => {
    // sync with your architecture backend
    console.log(`${source.props.id}:${sourceHandle} -> ${target.props.id}:${targetHandle}`);
  },
});
```

`validateConnection` is the other hook: return `false` to reject a connection
(it applies to user dragging **and** to `chart.addEdge()`).