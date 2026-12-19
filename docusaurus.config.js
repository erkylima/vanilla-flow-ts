// @ts-check
// Note: type annotations allow type checking and IDEs autocompletion

const path = require('path');

// O Docusaurus re-avalia este arquivo por locale durante o build, com
// DOCUSAURUS_CURRENT_LOCALE já definido (workaround oficial para traduzir a
// config — facebook/docusaurus#4542). É por aí que navbar/footer/tagline
// trocam de idioma.
// No `docusaurus start` sem --locale, o env chega como a string "undefined",
// então qualquer valor fora de en/pt cai no padrão.
const locale = ['en', 'pt'].includes(process.env.DOCUSAURUS_CURRENT_LOCALE)
  ? process.env.DOCUSAURUS_CURRENT_LOCALE
  : 'en';
const pt = locale === 'pt';

// Prefixo de rota do locale não-default (pt vive em /pt/...)
const prefix = pt ? '/pt' : '';

// URL canônica do site — usada em `url` e nas meta tags de social preview
const siteUrl = 'https://vanilla-flow-ts.vercel.app';

const ui = {
  tagline: {
    en: 'Web Components for interactive flow diagrams — no framework, no runtime dependencies',
    pt: 'Web Components para diagramas de fluxo interativos — sem framework, sem dependências de runtime',
  },
  navbarDocs: {
    en: 'Docs',
    pt: 'Documentação',
  },
  footer: {
    en: {
      docsTitle: 'Docs',
      docs: ['Installation', 'Quick start', 'Live example'],
      docsHrefs: [`${prefix}/docs/installation`, `${prefix}/docs/getting-started`, `${prefix}/docs/live-example`],
      refTitle: 'Reference',
      ref: ['Configuration', 'Imperative API', 'Themes'],
      refHrefs: [`${prefix}/docs/configuration`, `${prefix}/docs/imperative-api`, `${prefix}/docs/themes`],
      recipesTitle: 'Recipes',
      recipes: [
        'AWS microservices',
        'Batch processing',
        'Micro frontends',
        'Real-time event pipeline',
        'CI/CD pipeline',
      ],
      recipesHrefs: [
        `${prefix}/docs/recipes/aws-microservices`,
        `${prefix}/docs/recipes/batch-processing`,
        `${prefix}/docs/recipes/microfrontends`,
        `${prefix}/docs/recipes/event-streaming`,
        `${prefix}/docs/recipes/cicd-pipeline`,
      ],
      moreTitle: 'More',
    },
    pt: {
      docsTitle: 'Documentação',
      docs: ['Instalação', 'Começo rápido', 'Exemplo vivo'],
      docsHrefs: [`${prefix}/docs/installation`, `${prefix}/docs/getting-started`, `${prefix}/docs/live-example`],
      refTitle: 'Referência',
      ref: ['Configuração', 'API imperativa', 'Temas'],
      refHrefs: [`${prefix}/docs/configuration`, `${prefix}/docs/imperative-api`, `${prefix}/docs/themes`],
      recipesTitle: 'Recipes',
      recipes: [
        'Microsserviços AWS',
        'Processamento batch',
        'Micro frontends',
        'Pipeline de eventos em tempo real',
        'Pipeline CI/CD',
      ],
      recipesHrefs: [
        `${prefix}/docs/recipes/aws-microservices`,
        `${prefix}/docs/recipes/batch-processing`,
        `${prefix}/docs/recipes/microfrontends`,
        `${prefix}/docs/recipes/event-streaming`,
        `${prefix}/docs/recipes/cicd-pipeline`,
      ],
      moreTitle: 'Mais',
    },
  },
};

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'vanilla-flow',
  tagline: ui.tagline[locale],
  url: siteUrl,
  baseUrl: '/',
  favicon: '/img/logo.svg',
  // og:image não é gerado pelo Docusaurus por padrão; a imagem está em static/img/og.png
  headTags: [
    { tagName: 'meta', attributes: { property: 'og:image', content: `${siteUrl}/img/og.png` } },
    { tagName: 'meta', attributes: { name: 'twitter:image', content: `${siteUrl}/img/og.png` } },
    // Favicon raster: Google e alguns navegadores não renderizam SVG como ícone,
    // então o .ico/.png em static/img/ cobre esses casos (o SVG do config segue preferido)
    { tagName: 'link', attributes: { rel: 'icon', href: '/img/favicon.ico' } },
    { tagName: 'link', attributes: { rel: 'icon', href: '/img/favicon.png', type: 'image/png' } },
    { tagName: 'link', attributes: { rel: 'apple-touch-icon', href: '/img/favicon.png' } },
  ],
  onBrokenLinks: 'throw',
  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  // Inglês é o idioma principal; pt traduz docs e UI. O label "Português"
  // vem de i18n.localeConfigs (locales aceita apenas strings). O pt é
  // servido em /pt/... — o site é publicado na Vercel, que builda o
  // projeto inteiro (EN + PT) sem workflow de deploy próprio.
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'pt'],
    localeConfigs: {
      pt: { label: 'Português' },
    },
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
      // Modo escuro ativo: o tema "planta técnica" tem par light/dark em
      // src/css/custom.css (papel escuro #13171D, tinta clara, acento
      // laranja mantido) e os demos ao vivo acompanham o data-theme.
      colorMode: {
        defaultMode: 'light',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'vanilla-flow',
        logo: {
          alt: pt ? 'Logo do vanilla-flow' : 'vanilla-flow logo',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: ui.navbarDocs[locale],
          },
          {
            type: 'localeDropdown',
            position: 'right',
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
            title: ui.footer[locale].docsTitle,
            items: ui.footer[locale].docs.map((label, i) => ({
              label,
              href: ui.footer[locale].docsHrefs[i],
            })),
          },
          {
            title: ui.footer[locale].refTitle,
            items: ui.footer[locale].ref.map((label, i) => ({
              label,
              href: ui.footer[locale].refHrefs[i],
            })),
          },
          {
            title: ui.footer[locale].recipesTitle,
            items: ui.footer[locale].recipes.map((label, i) => ({
              label,
              href: ui.footer[locale].recipesHrefs[i],
            })),
          },
          {
            title: ui.footer[locale].moreTitle,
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