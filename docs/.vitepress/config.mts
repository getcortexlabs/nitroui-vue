import { defineConfig } from 'vitepress'
import { apiSidebar } from './catalog'

export default defineConfig({
  title: 'NitroUI Vue',
  description: 'A community Vue 3 renderer for native iOS and Android views in NitroUI.',
  appearance: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/nitroui-vue.svg' }]],
  themeConfig: {
    logo: { src: '/nitroui-vue.svg', alt: '' },
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'API', link: '/reference/', activeMatch: '/reference/' },
      { text: 'Playground', link: '/#playground' },
    ],
    search: { provider: 'local' },
    sidebar: [
      { text: 'Guide', items: [
        { text: 'Getting started', link: '/guide/getting-started' },
        { text: 'From React Native or Expo', link: '/guide/migrating-from-react-native' },
        { text: 'Your first screen', link: '/guide/first-screen' },
        { text: 'Hermes and networking', link: '/guide/runtime-and-networking' },
        { text: 'Storage with MMKV', link: '/guide/storage' },
        { text: 'Persistent drafts', link: '/guide/persistent-drafts' },
        { text: 'App-owned native modules', link: '/guide/native-modules' },
        { text: 'How rendering works', link: '/guide/renderer' },
        { text: 'Layout engines', link: '/guide/layout-engines' },
        { text: 'Native component tests', link: '/guide/native-tests' },
        { text: 'Builds and upgrades', link: '/guide/builds-and-upgrades' },
        { text: 'Performance', link: '/guide/performance' },
      ] },
      { text: 'API index', link: '/reference/' },
      ...apiSidebar,
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/getcortexlabs/nitroui-vue' }],
    footer: { message: 'NitroUI Vue · Independent community renderer' },
  },
})
