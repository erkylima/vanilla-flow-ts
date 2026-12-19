// @ts-check

// O Docusaurus casa traduções pelo MESMO caminho relativo: o plugin lê os
// ids/ordem a partir de docs/ (locale padrão) e, para cada locale traduzido,
// usa o arquivo com o mesmo caminho em
// i18n/<locale>/docusaurus-plugin-content-docs/current/ quando ele existe.
// Por isso os docs em pt/ usam os mesmos slugs de en/ — só o conteúdo muda.
// A sidebar tem ids compartilhados entre os idiomas; apenas o label da
// categoria é traduzido (o Docusaurus re-avalia este arquivo por locale com
// DOCUSAURUS_CURRENT_LOCALE já definido).
// No `docusaurus start` sem --locale o env chega como a string "undefined".
const locale = ['en', 'pt'].includes(process.env.DOCUSAURUS_CURRENT_LOCALE)
  ? process.env.DOCUSAURUS_CURRENT_LOCALE
  : 'en';
const recipesLabel = locale === 'pt' ? 'Recipes de reúso' : 'Recipes';

/** @type {import('@docusaurus/types').SidebarsConfig} */
const sidebars = {
  docsSidebar: {
    items: [
      'installation',
      'getting-started',
      'configuration',
      'nodes',
      'edges',
      'callbacks',
      'imperative-api',
      'events',
      'interactions',
      'visual-components',
      'themes',
      'live-example',
      {
        type: 'category',
        label: recipesLabel,
        items: [
          'recipes/aws-microservices',
          'recipes/batch-processing',
          'recipes/microfrontends',
          'recipes/event-streaming',
          'recipes/cicd-pipeline',
        ],
      },
    ],
  },
};

module.exports = sidebars;