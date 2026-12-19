---
title: Installation
sidebar_position: 1
description: Install vanilla-flow — an npm package with TypeScript types and zero runtime dependencies
---

# Installation

The library is an npm package with TypeScript types included and **no runtime
dependencies**.

```bash
npm i vanilla-flow
```

It works in any project that supports Web Components — React, Vue, Svelte or
plain HTML. The examples in this documentation use TypeScript, but plain
JavaScript works the same.

Browser requirements: Custom Elements and Shadow DOM (every modern browser,
plus the latest Firefox/Chrome/Edge/Safari releases). The package ships as ESM
with types included — in projects without a bundler, serve the modules with an
import map or use a bundler (Vite, RSPACK, webpack).

In this site's recipes and live example, the diagrams run exactly with the
code shown — every page has its live demo.