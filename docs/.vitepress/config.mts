import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'NitroUI Vue',
  description: 'A community Vue 3 renderer for native iOS and Android views in NitroUI.',
  appearance: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/nitroui-vue.svg' }]],
  themeConfig: {
    logo: { src: '/nitroui-vue.svg', alt: '' },
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'API', link: '/reference/components', activeMatch: '/reference/' },
      { text: 'Playground', link: '/#playground' },
    ],
    search: { provider: 'local' },
    sidebar: [
      { text: 'Guide', items: [
        { text: 'Getting started', link: '/guide/getting-started' },
        { text: 'Your first screen', link: '/guide/first-screen' },
        { text: 'How rendering works', link: '/guide/renderer' },
        { text: 'Performance', link: '/guide/performance' },
      ] },
      { text: 'API reference', items: [
        { text: 'Components', link: '/reference/components' },
        { text: 'Layout', link: '/reference/layout' },
        { text: 'App lifecycle', link: '/reference/app' },
      ] },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/getcortexlabs/nitroui-vue' }],
    footer: { message: 'NitroUI Vue · Independent community renderer' },
  },
})
