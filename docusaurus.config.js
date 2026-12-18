// @ts-check
// Note: type annotations allow type checking and IDEs autocompletion

const path = require('path');

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'vanilla-flow',
  tagline: 'Web Components para diagramas de fluxo interativos — sem framework, sem dependências de runtime',
  url: 'https://erkylima.github.io',
  baseUrl: '/',
  favicon: '/img/logo.svg',
  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  // Even if you don't use internalization, you can use this field to set useful
  // metadata like html lang. For example, if your site is Chinese, you may want
  // to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'pt-BR',
    locales: ['pt-BR'],
  },

  presets: [
    [
      '@docusaurus/preset-classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: require.resolve('./sidebars.js'),
        },
        blog: false,
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      // A identidade "planta técnica" foi desenhada para o papel claro (#FAFAF7);
      // o alternador de tema escuro fica desativado de propósito.
      colorMode: {
        defaultMode: 'light',
        disableSwitch: true,
        respectPrefersColorScheme: false,
      },
      navbar: {
        title: 'vanilla-flow',
        logo: {
          alt: 'Logo do vanilla-flow',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: 'Documentação',
          },
          {
            href: 'https://github.com/erkylima/vanilla-flow-ts',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'light',
        links: [
          {
            title: 'Documentação',
            items: [
              {
                label: 'Instalação',
                href: '/docs/instalacao',
              },
              {
                label: 'Começo rápido',
                href: '/docs/comeco-rapido',
              },
              {
                label: 'Exemplo vivo',
                href: '/docs/exemplo-vivo',
              },
            ],
          },
          {
            title: 'Referência',
            items: [
              {
                label: 'Configuração',
                href: '/docs/configuracao',
              },
              {
                label: 'API imperativa',
                href: '/docs/api-imperativa',
              },
              {
                label: 'Temas',
                href: '/docs/temas',
              },
            ],
          },
          {
            title: 'Recipes',
            items: [
              {
                label: 'Microsserviços AWS',
                href: '/docs/recipes/microsservicos-aws',
              },
              {
                label: 'Processamento batch',
                href: '/docs/recipes/batch-processing',
              },
              {
                label: 'Micro frontends',
                href: '/docs/recipes/microfrontends',
              },
            ],
          },
          {
            title: 'Mais',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/erkylima/vanilla-flow-ts',
              },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Érky Lima. Library released under the MIT license.`,
      },
    }),
};

module.exports = config;