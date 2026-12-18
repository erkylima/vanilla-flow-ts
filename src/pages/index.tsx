import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import LiveDemo from '@site/src/components/LiveDemo';

export default function Home(): JSX.Element {
  const { siteConfig } = useDocusaurusContext();

  return (
    <Layout
      description={`Documentação da biblioteca ${siteConfig.title} — Web Components para diagramas de fluxo interativos, sem framework e sem dependências de runtime`}>
      <div className="container">
        <section className="vf-hero">
          <h1>{siteConfig.title}</h1>
          <p className="vf-lede">
            Web Components para construir diagramas de fluxo interativos: API
            declarativa, interação completa (seleção, marquee, reconexão,
            teclado) e componentes visuais prontos — sem React e sem
            dependências de runtime.
          </p>
          <div className="vf-actions">
            <Link className="button button--primary button--lg" to="/docs/comeco-rapido">
              Começo rápido
            </Link>
            <Link className="button button--secondary button--lg" to="/docs/instalacao">
              Documentação
            </Link>
          </div>
        </section>

        <section className="vf-section">
          <h2>Experimente agora</h2>
          <p>
            Arraste os nodes, zome com a roda do mouse e dê clique duplo em uma
            conexão para removê-la. O diagrama abaixo é o mesmo exemplo da{' '}
            <Link to="/docs/exemplo-vivo">página de exemplo vivo</Link>.
          </p>
          <LiveDemo variant="tema" />
          <p className="vf-caption">
            Diagrama vanilla-flow rodando no site — Web Components puros, sem framework.
          </p>
        </section>

        <section className="vf-section">
          <h2>Recipes de reúso</h2>
          <p>
            Padrões de diagrama prontos para adaptar ao seu domínio — cada
            recipe traz a configuração completa, as decisões de layout e um
            demo ao vivo.
          </p>
          <div className="vf-actions">
            <Link className="button button--secondary button--lg" to="/docs/recipes/microsservicos-aws">
              Microsserviços AWS
            </Link>
            <Link className="button button--secondary button--lg" to="/docs/recipes/batch-processing">
              Processamento batch
            </Link>
            <Link className="button button--secondary button--lg" to="/docs/recipes/microfrontends">
              Micro frontends
            </Link>
          </div>
        </section>
      </div>
    </Layout>
  );
}