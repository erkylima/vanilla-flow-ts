// @ts-check

// Order mirrors the original docs page (src/pages/docs.ts): install → quick
// start → reference → interactions → visual components → themes → live example.
/** @type {import('@docusaurus/types').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    'instalacao',
    'comeco-rapido',
    'configuracao',
    'nodes',
    'arestas',
    'callbacks',
    'api-imperativa',
    'eventos',
    'interacoes',
    'componentes-visuais',
    'temas',
    'exemplo-vivo',
    {
      type: 'category',
      label: 'Recipes de reúso',
      items: [
        'recipes/microsservicos-aws',
        'recipes/batch-processing',
        'recipes/microfrontends',
      ],
    },
  ],
};

module.exports = sidebars;