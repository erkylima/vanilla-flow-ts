import { HomePage } from './pages/home';
import { WorkflowsPage } from './pages/workflows';
import { DocsPage } from './pages/docs';
import { MicroservicesPage } from './pages/microservices-architecture';
import { BatchProcessingPage } from './pages/batch-processing';
import { MicrofrontendsPage } from './pages/microfrontends-composition';

const pages: Record<string, () => HTMLElement> = {
  home: () => new HomePage(),
  workflows: () => new WorkflowsPage(),
  docs: () => new DocsPage(),
  microservices: () => new MicroservicesPage(),
  batch: () => new BatchProcessingPage(),
  microfrontends: () => new MicrofrontendsPage(),
};

const sectionOf: Record<string, string> = {
  microservices: 'workflows',
  batch: 'workflows',
  microfrontends: 'workflows',
};

export class App extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <header class="topbar">
        <a class="brand" href="#home"><span class="brand-mark" aria-hidden="true"></span>vanilla-flow</a>
        <nav class="topnav" aria-label="Navegação principal">
          <a href="#home">Início</a>
          <a href="#workflows">Workflows</a>
          <a href="#docs">Docs</a>
        </nav>
        <a class="gh-link" href="https://github.com/erkylima/vanilla-flow-ts" target="_blank" rel="noopener">GitHub</a>
      </header>
      <main id="outlet"></main>
      <footer class="footer">
        <span>vanilla-flow — web components para diagramas de arquitetura</span>
        <a href="https://github.com/erkylima/vanilla-flow-ts" target="_blank" rel="noopener">erkylima/vanilla-flow-ts</a>
      </footer>
    `;

    const outlet = this.querySelector('#outlet') as HTMLElement;
    const links = this.querySelectorAll('.topnav a');

    const loadPage = () => {
      const hash = location.hash.replace('#', '') || 'home';
      const render = pages[hash];

      // hash desconhecido = âncora interna da página atual (ex.: #instalacao na docs)
      if (!render) {
        const anchor = document.getElementById(hash);
        if (anchor) {
          anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        outlet.replaceChildren(pages['home']());
        links.forEach(link =>
          link.classList.toggle('active', link.getAttribute('href') === '#home')
        );
        window.scrollTo(0, 0);
        return;
      }

      outlet.replaceChildren(render());
      const active = sectionOf[hash] ?? hash;
      links.forEach(link =>
        link.classList.toggle('active', link.getAttribute('href') === '#' + active)
      );
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', loadPage);
    loadPage();
  }
}

customElements.define('root-app', App);