// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// https://astro.build/config
export default defineConfig({
  site: 'https://aimayak-acr-docs.pages.dev',
  // Output: static HTML to dist/
  output: 'static',
  trailingSlash: 'ignore',

  integrations: [
    starlight({
      title: 'Agent Cost Radar',
      description: 'Open source LLM cost observability + routing recommendations. 3-line drop-in SDK.',
      logo: {
        light: './src/assets/logo.svg',
        dark: './src/assets/logo.svg',
        replacesTitle: false,
      },
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/hhcreativelab-lang/agent-cost-radar',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/hhcreativelab-lang/agent-cost-radar/edit/main/docs/',
      },
      lastUpdated: true,
      pagination: true,
      // Dark theme by default; users can toggle.
      customCss: ['./src/styles/custom.css'],
      head: [
        {
          tag: 'meta',
          attrs: { name: 'theme-color', content: '#0a0a0b' },
        },
        {
          tag: 'meta',
          attrs: { property: 'og:title', content: 'Agent Cost Radar — Docs' },
        },
        {
          tag: 'meta',
          attrs: { property: 'og:description', content: 'Stop guessing what your AI costs. SDK + API + integration guides.' },
        },
      ],
      sidebar: [
        {
          label: 'Start here',
          items: [
            { label: 'Overview', link: '/' },
            { label: 'Why ACR', slug: 'why' },
          ],
        },
        {
          label: 'Quickstart',
          items: [
            { label: 'Python (3 min)', slug: 'quickstart/python' },
            { label: 'JavaScript (3 min)', slug: 'quickstart/javascript' },
          ],
        },
        {
          label: 'Concepts',
          items: [
            { label: 'Cost attribution', slug: 'concepts/cost-attribution' },
            { label: 'Routing recommendations', slug: 'concepts/routing-recommendations' },
          ],
        },
        {
          label: 'Integrations',
          items: [
            { label: 'Anthropic', slug: 'integrations/anthropic' },
            { label: 'OpenAI', slug: 'integrations/openai' },
            { label: 'LangChain', slug: 'integrations/langchain' },
          ],
        },
        {
          label: 'Reference',
          items: [
            { label: 'API reference', slug: 'api-reference' },
            { label: 'Billing & pricing', slug: 'billing' },
            { label: 'FAQ', slug: 'faq' },
            { label: 'Changelog', slug: 'changelog' },
          ],
        },
      ],
    }),
  ],
});
