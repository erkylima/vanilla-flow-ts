import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import Translate, { translate } from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import LiveDemo from '@site/src/components/LiveDemo';

export default function Home(): JSX.Element {
  const { siteConfig, i18n } = useDocusaurusContext();

  // Docs do locale não-default (pt) vivem sob /<locale>/... — os links da
  // homepage precisam do prefixo para não caírem na versão em inglês.
  const prefix = i18n.isTranslated ? `/${i18n.locale}` : '';

  return (
    <Layout
      // translate() devolve a string do locale atual (i18n/<locale>/code.json);
      // o Layout espera string para a meta description.
      description={translate({
        id: 'home.description',
        message: `Documentation for ${siteConfig.title} — Web Components for interactive flow diagrams, without framework and without runtime dependencies`,
        description: 'Meta description da homepage',
      })}>
      <div className="container">
        <section className="vf-hero">
          <h1>{siteConfig.title}</h1>
          <p className="vf-lede">
            <Translate id="home.lede" description="Texto de destaque da homepage">
              Web Components for building interactive flow diagrams: a declarative
              API, full interaction (selection, marquee, reconnection, keyboard)
              and ready-made visual components — no React and no runtime
              dependencies.
            </Translate>
          </p>
          <div className="vf-actions">
            <Link className="button button--primary button--lg" to={`${prefix}/docs/getting-started`}>
              <Translate id="home.quickStart" description="Botão de ação da homepage">
                Quick start
              </Translate>
            </Link>
            <Link className="button button--secondary button--lg" to={`${prefix}/docs/installation`}>
              <Translate id="home.docs" description="Botão de ação da homepage">
                Documentation
              </Translate>
            </Link>
          </div>
        </section>

        <section className="vf-section">
          <h2>
            <Translate id="home.tryTitle" description="Título da seção de demo ao vivo">
              Try it now
            </Translate>
          </h2>
          <p>
            <Translate id="home.tryLede" description="Texto da seção de demo ao vivo">
              Select a node to duplicate or remove it, drag connections between ports, and explore with zoom and the minimap. See the full configuration on the
            </Translate>
            <Link to={`${prefix}/docs/live-example`}>
              {/* o espaço fica dentro do Link: <Translate> só aceita um filho string */}
              {' '}
              <Translate id="home.liveExample" description="Nome da página de exemplo vivo">
                live example page
              </Translate>
            </Link>
            .
          </p>
          <LiveDemo variant="tema" />
          <p className="vf-caption">
            <Translate id="home.demoCaption" description="Legenda do demo ao vivo da homepage">
              vanilla-flow diagram running on the site — pure Web Components, no framework.
            </Translate>
          </p>
        </section>

        <section className="vf-section">
          <h2>
            <Translate id="home.recipesTitle" description="Título da seção de recipes">
              Recipes
            </Translate>
          </h2>
          <p>
            <Translate id="home.recipesLede" description="Texto da seção de recipes">
              Ready-made diagram patterns to adapt to your domain — each recipe
              brings the full configuration, layout decisions and a live demo
              that follows the site theme.
            </Translate>
          </p>
          <div className="vf-actions">
            <Link className="button button--secondary button--lg" to={`${prefix}/docs/recipes/aws-microservices`}>
              <Translate id="home.recipeAws" description="Nome do recipe de microsserviços AWS">
                AWS microservices
              </Translate>
            </Link>
            <Link className="button button--secondary button--lg" to={`${prefix}/docs/recipes/batch-processing`}>
              <Translate id="home.recipeBatch" description="Nome do recipe de batch processing">
                Batch processing
              </Translate>
            </Link>
            <Link className="button button--secondary button--lg" to={`${prefix}/docs/recipes/microfrontends`}>
              <Translate id="home.recipeMicrofrontends" description="Nome do recipe de micro frontends">
                Micro frontends
              </Translate>
            </Link>
            <Link className="button button--secondary button--lg" to={`${prefix}/docs/recipes/event-streaming`}>
              <Translate id="home.recipeStreaming" description="Nome do recipe de pipeline de eventos">
                Real-time event pipeline
              </Translate>
            </Link>
            <Link className="button button--secondary button--lg" to={`${prefix}/docs/recipes/cicd-pipeline`}>
              <Translate id="home.recipeCicd" description="Nome do recipe de pipeline CI/CD">
                CI/CD pipeline
              </Translate>
            </Link>
          </div>
        </section>
      </div>
    </Layout>
  );
}