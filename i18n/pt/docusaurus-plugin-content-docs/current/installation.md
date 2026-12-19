# Instalação

A biblioteca é um pacote npm com tipos TypeScript incluídos e **nenhuma dependência de runtime**.

```bash
npm i vanilla-flow
```

Funciona em qualquer projeto que suporte Web Components — React, Vue, Svelte ou HTML puro. Os exemplos desta documentação usam TypeScript, mas JavaScript puro funciona igual.

Requisitos do navegador: Custom Elements e Shadow DOM (todos os browsers
modernos e o Firefox/Chrome/Edge/Safari das últimas versões). O pacote é ESM
com tipos incluídos — em projetos sem bundler, sirva os módulos com um
import map ou use um bundler (Vite, RSPACK, webpack).

Nos recipes e no exemplo vivo deste site, os diagramas rodam exatamente com
o código mostrado — cada página tem seu demo ao vivo.