<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { useMotion } from './useMotion'
import LayerStage from './LayerStage.vue'

const home = ref<HTMLElement>()
const name = ref('Vue')
const tab = ref<'template' | 'tree'>('template')
const greeting = computed(() => name.value ? `Hello, ${name.value}!` : 'Hello, Vue!')
const tree = computed(() => [
  'ViewController.view',
  '└─ View',
  `   ├─ Label     ${JSON.stringify(greeting.value)}`,
  `   └─ TextInput ${JSON.stringify(name.value)}`,
].join('\n'))
const guides = [
  { title: 'Your first screen', text: 'Wire a native text field to a Vue ref.', path: '/guide/first-screen' },
  { title: 'Components & layout', text: 'Look up supported props and dimensions.', path: '/reference/components' },
  { title: 'Inside the renderer', text: 'Follow a Vue update through to the native tree.', path: '/guide/renderer' },
]

useMotion(scope => {
  const root = home.value!
  const items = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
  scope.animate(items('.intro-line'), { y: [30, 0], opacity: [.45, 1] },
    { duration: 680, stagger: 75, ease: 'easeOut' })
  for (const button of items('.primary-link, .segmented button, .guide-link')) {
    scope.press(button, { scale: .97 }, { transition: 'bouncy' })
  }
  for (const section of items('.lab-panel, .guide-link')) {
    scope.viewportEnter(section, { once: true, threshold: .12,
      keyframes: { y: [18, 0], opacity: [.65, 1] }, transition: { duration: 440 } })
  }
})
</script>

<template>
  <main ref="home" class="docs-home">
    <section class="hero-shell">
      <div class="studio-hero">
        <div class="hero-copy">
          <p class="overline intro-line"><i aria-hidden="true" /> Community renderer</p>
          <h1><span class="intro-line">Vue for</span><span class="intro-line accent">NitroUI.</span></h1>
          <p class="intro-text intro-line">Build native iOS and Android screens with Vue components, TypeScript and NitroUI.</p>
          <div class="hero-actions intro-line">
            <a class="primary-link" :href="withBase('/guide/getting-started')">Get started</a>
            <a class="plain-link" href="#playground">Try the playground</a>
          </div>
        </div>
        <LayerStage />
      </div>
      <dl class="spec-strip">
        <div><dt>Framework</dt><dd>Vue 3</dd></div>
        <div><dt>Native SDK</dt><dd>NitroUI 0.3.0</dd></div>
        <div><dt>Runtime</dt><dd>Hermes</dd></div>
        <div><dt>Targets</dt><dd>iOS &amp; Android</dd></div>
      </dl>
    </section>

    <section id="playground" class="lab-section">
      <div class="inner">
        <p class="overline"><i aria-hidden="true" /> Binding playground</p>
        <div class="lab-intro">
          <h2>Meet <em>v-model.</em></h2>
          <p>Edit the name and inspect the view tree. This browser demo mirrors the example app’s text binding.</p>
        </div>
        <div class="lab-panel">
          <div class="binding-preview">
            <span class="panel-heading">Preview</span>
            <div class="field-preview">
              <output for="demo-name">{{ greeting }}</output>
              <label for="demo-name">Your name</label>
              <input id="demo-name" v-model="name" maxlength="48" autocomplete="off" placeholder="Your name" />
            </div>
          </div>
          <div class="inspector">
            <div class="inspector-bar"><span class="panel-heading">Inspector</span>
              <div class="segmented" aria-label="Inspector view">
                <button :aria-pressed="tab === 'template'" @click="tab = 'template'">Template</button>
                <button :aria-pressed="tab === 'tree'" @click="tab = 'tree'">View tree</button>
              </div>
            </div>
            <pre v-if="tab === 'template'"><code v-pre><b>&lt;View&gt;</b>
  <b>&lt;Text&gt;</b>{{ greeting }}<b>&lt;/Text&gt;</b>
  <b>&lt;TextInput</b> <i>v-model</i>=<s>"name"</s> <b>/&gt;</b>
<b>&lt;/View&gt;</b></code></pre>
            <pre v-else><code>{{ tree }}</code></pre>
          </div>
        </div>
      </div>
    </section>

    <section class="guide-section inner">
      <h2>Read the docs.</h2>
      <div class="guide-grid">
        <a v-for="guide in guides" :key="guide.path" class="guide-link" :href="withBase(guide.path)">
          <strong>{{ guide.title }}</strong><span>{{ guide.text }}</span>
        </a>
      </div>
    </section>
  </main>
</template>
