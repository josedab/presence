import { defineConfig } from 'vitepress';

export default defineConfig({
  title: 'Presence',
  description: 'Universal Real-time Collaboration Engine',

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#4ECDC4' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: 'Presence - Real-time Collaboration Engine' }],
    ['meta', { property: 'og:description', content: 'Add Figma-like collaboration to any app in days, not months.' }],
  ],

  themeConfig: {
    logo: '/logo.svg',

    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'API', link: '/api/' },
      { text: 'Examples', link: '/examples/' },
      {
        text: 'Packages',
        items: [
          { text: '@presence/core', link: '/packages/core' },
          { text: '@presence/react', link: '/packages/react' },
          { text: '@presence/vue', link: '/packages/vue' },
          { text: '@presence/svelte', link: '/packages/svelte' },
        ],
      },
      {
        text: 'Resources',
        items: [
          { text: 'FAQ', link: '/FAQ' },
          { text: 'Troubleshooting', link: '/TROUBLESHOOTING' },
          { text: 'Migration Guide', link: '/MIGRATION' },
          { text: 'Changelog', link: 'https://github.com/presence/presence/blob/main/CHANGELOG.md' },
        ],
      },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'What is Presence?', link: '/guide/what-is-presence' },
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'Quick Start', link: '/guide/quick-start' },
          ],
        },
        {
          text: 'Core Concepts',
          items: [
            { text: 'Client & Connection', link: '/guide/client-connection' },
            { text: 'Rooms', link: '/guide/rooms' },
            { text: 'Presence', link: '/guide/presence' },
            { text: 'Cursors', link: '/guide/cursors' },
            { text: 'Collaborative Data', link: '/guide/collaborative-data' },
          ],
        },
        {
          text: 'Framework Guides',
          items: [
            { text: 'React', link: '/guide/react' },
            { text: 'Vue', link: '/guide/vue' },
            { text: 'Svelte', link: '/guide/svelte' },
            { text: 'Vanilla JS', link: '/guide/vanilla' },
          ],
        },
        {
          text: 'Advanced',
          items: [
            { text: 'Authentication', link: '/guide/authentication' },
            { text: 'Self-Hosting', link: '/guide/self-hosting' },
            { text: 'Performance', link: '/guide/performance' },
            { text: 'TypeScript', link: '/guide/typescript' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'API Reference',
          items: [
            { text: 'Overview', link: '/api/' },
            { text: '@presence/core', link: '/api/core' },
            { text: '@presence/react', link: '/api/react' },
            { text: '@presence/vue', link: '/api/vue' },
            { text: '@presence/svelte', link: '/api/svelte' },
          ],
        },
      ],
      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Overview', link: '/examples/' },
            { text: 'React Basic', link: '/examples/react-basic' },
            { text: 'Vue Basic', link: '/examples/vue-basic' },
            { text: 'Svelte Basic', link: '/examples/svelte-basic' },
            { text: 'Text Editor', link: '/examples/text-editor' },
            { text: 'Whiteboard', link: '/examples/whiteboard' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/presence/presence' },
    ],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2024 Presence Team',
    },

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://github.com/presence/presence/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },
  },

  markdown: {
    theme: {
      light: 'github-light',
      dark: 'github-dark',
    },
  },

  vite: {
    server: {
      port: 5174,
    },
  },
});
