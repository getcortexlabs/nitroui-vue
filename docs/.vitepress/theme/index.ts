import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import DocsLayout from './DocsLayout.vue'
import DocsHome from './DocsHome.vue'
import '@fontsource/archivo-black/latin-400.css'
import '@fontsource-variable/dm-sans/wght.css'
import './theme.css'

export default {
  extends: DefaultTheme,
  Layout: DocsLayout,
  enhanceApp({ app }) {
    app.component('DocsHome', DocsHome)
  },
} satisfies Theme
