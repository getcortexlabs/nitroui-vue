import { defineConfig } from 'vitepress'
import { apiSidebar } from './catalog'

const site = 'https://nitroui-vue.getcortexlabs.com'

function canonical(relativePath: string) {
  const path = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
  return `${site}/${path}`
}

const analytics = 'G-F51F0TLE62'

const googleTag = `window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
gtag("js", new Date());
gtag("set", "allow_ad_personalization_signals", false);
gtag("config", "${analytics}");
(() => {
  const fromAd = /[?&](gclid|gbraid|wbraid|utm_[a-z]+)=/.test(location.search) || /(?:^|;\\s*)_gcl_(aw|gb|gs)=/.test(document.cookie);
  const triggers = ["pointerdown", "pointermove", "keydown", "touchstart", "scroll", "wheel"];
  const load = () => {
    triggers.forEach((type) => removeEventListener(type, load, true));
    if (document.querySelector("script[data-gtag]")) return;
    const tag = document.createElement("script");
    tag.async = true;
    tag.dataset.gtag = "";
    tag.src = "https://www.googletagmanager.com/gtag/js?id=${analytics}";
    document.head.append(tag);
  };
  if (fromAd) load();
  else triggers.forEach((type) => addEventListener(type, load, { capture: true, passive: true }));
})();`

export default defineConfig({
  title: 'NitroUI Vue',
  description: 'A community Vue 3 renderer for native iOS and Android views in NitroUI.',
  appearance: true,
  cleanUrls: true,
  sitemap: { hostname: site },
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/nitroui-vue.svg' }],
    ['script', {}, googleTag],
  ],
  transformHead: ({ pageData }) =>
    pageData.isNotFound ? [] : [['link', { rel: 'canonical', href: canonical(pageData.relativePath) }]],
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
        { text: 'Links', link: '/guide/linking' },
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
