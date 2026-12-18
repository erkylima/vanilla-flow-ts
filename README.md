# Biblioteca UI Node Based para Criação de Páginas de Fluxo

Este projeto é uma biblioteca UI baseada em Web Components e TypeScript, projetada para facilitar a criação de páginas de fluxo em aplicações web. Ele fornece componentes reutilizáveis e customizáveis que podem ser facilmente integrados em qualquer projeto web.

## Pré-visualização

![Preview 1](https://github.com/erkylima/vanilla-flow-ts/blob/main/images/preview1.png?raw=true)

## Instalação

Para começar a usar a biblioteca, instale-a via npm:

`npm install vanilla-flow`

## Uso

Após a instalação, você pode importar os componentes desejados em seu projeto e começar a usá-los. Por exemplo:
```typescript
import { FlowChart, FlowChartConfig } from "vanilla-flow";

const nodesConfig = [
    { id: 1, x: 200, y: 160, inputs: 0, outputs: 2 },
    { id: 2, x: 400, y: 260, inputs: 1, outputs: 1 },
    { id: 3, x: 400, y: 60, inputs: 1, outputs: 1 },
    { id: 4, x: 700, y: 160, inputs: 2, outputs: 2 },
    { id: 5, x: 1000, y: 160, inputs: 1, outputs: 0 },
    { id: 6, x: 1200, y: 260, inputs: 1, outputs: 0 },
];

const edgesConfig = [
    { startNodeIndex: 1, endNodeIndex: 3, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 1, endNodeIndex: 2, outputTarget: 2, inputTarget: 1 },
    { startNodeIndex: 3, endNodeIndex: 4, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 2, endNodeIndex: 4, outputTarget: 1, inputTarget: 2 },
    { startNodeIndex: 4, endNodeIndex: 5, outputTarget: 1, inputTarget: 1 },
    { startNodeIndex: 4, endNodeIndex: 6, outputTarget: 2, inputTarget: 1 },
];

const flowChartConfig: FlowChartConfig = {
    nodes: nodesConfig,
    edges: edgesConfig,
};

const flowChart = new FlowChart(flowChartConfig);
document.body.appendChild(flowChart);
```

## Notas

- Esta biblioteca utiliza Web Components, portanto, certifique-se de que seu projeto suporte Custom Elements.
- O TypeScript é recomendado para melhor experiência de desenvolvimento, mas também pode ser utilizado em projetos JavaScript puro.
- Os exemplos fornecidos são básicos; consulte a documentação para opções avançadas de configuração.
- Para integração com frameworks como React, Vue ou Angular, utilize wrappers ou adapte a utilização conforme a necessidade.
- Caso encontre algum problema, verifique se as dependências estão atualizadas e se não há conflitos de versão.

## Desenvolvimento

Para iniciar o desenvolvimento local, siga estas etapas:

1. Clone este repositório:

git clone https://github.com/erkylima/vanilla-flow-ts.git

2. Navegue até o diretório do projeto:

cd vanilla-flow-ts

3. Instale as dependências:

npm install

4. Inicie o ambiente de desenvolvimento:

npm run dev

Este comando iniciará um servidor de desenvolvimento local e abrirá automaticamente o seu navegador padrão com a aplicação em execução.

## Estrutura do projeto

- `packages/vanilla-flow/` — a biblioteca (publicada no npm como `vanilla-flow`)
- `src/` — aplicação demo que consome a biblioteca
- O repositório usa npm workspaces: o demo importa `vanilla-flow` e o rspack resolve direto do código-fonte durante o desenvolvimento

## Testes

A biblioteca possui testes unitários com Vitest e jsdom:

`npm test` para rodar uma vez, ou `npm run test:watch` no modo watch.

## Build

Para construir o demo (raiz do repositório):

`npm run build`

Para construir a biblioteca (saída em `packages/vanilla-flow/dist/`):

`npm run build:lib`

## Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para abrir problemas (issues) ou enviar pull requests com melhorias.

Para publicar a biblioteca no npm, execute na raiz do repositório:

`npm publish -w vanilla-flow`

O comando limpa o `dist/`, reconstrói a biblioteca e publica (definido no `prepublishOnly`).

Ou deixe a CI fazer: crie uma tag `v<versão>` alinhada com a versão em
`packages/vanilla-flow/package.json` (ex.: `v1.1.0`) e a workflow
`Publish to npm` valida a tag, roda os testes e publica no npm.
A publicação exige o secret `NPM_TOKEN` (token de automação do npm)
configurado no repositório.

## Licença

Este projeto está licenciado sob a MIT License.
