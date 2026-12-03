<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { useMotion } from './useMotion'
import LayerStage from './LayerStage.vue'
import PaintPlayground from './PaintPlayground.vue'
import MaskPlayground from './MaskPlayground.vue'
import BackPlayground from './BackPlayground.vue'
import NavigationPlayground from './NavigationPlayground.vue'
import CodePlayground from './CodePlayground.vue'
import MotionPlayground from './MotionPlayground.vue'
import ImagePlayground from './ImagePlayground.vue'
import InsetPlayground from './InsetPlayground.vue'

const home = ref<HTMLElement>()
const name = ref('Vue')
const demos = [
  { id: 'back', label: 'Predictive Back', api: 'navigation-stack#android-predictive-back' },
  { id: 'navigation', label: 'Adaptive navigation', api: 'adaptive-split' },
  { id: 'mask', label: 'Alpha mask', api: 'masked-view' },
  { id: 'paint', label: 'Layout & paint', api: 'layout' },
  { id: 'binding', label: 'Text binding', api: 'text-input' },
  { id: 'insets', label: 'Screen insets', api: 'app#screen-context' },
  { id: 'code', label: 'Code input', api: 'text-input' },
  { id: 'motion', label: 'Press motion', api: 'motion' },
  { id: 'image', label: 'Image fit', api: 'image' },
] as const
const demo = ref<(typeof demos)[number]['id']>('back')
const active = computed(() => demos.find(item => item.id === demo.value)!)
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
  { title: 'Layout & paint', text: 'Size a wrapping row and paint a gradient behind it.', path: '/reference/layout' },
  { title: 'Inside the renderer', text: 'Follow a Vue update through to the native tree.', path: '/guide/renderer' },
]

useMotion(scope => {
  const root = home.value!
  const items = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
  scope.animate(items('.intro-line'), { y: [30, 0], opacity: [.45, 1] },
    { duration: 680, stagger: 75, ease: 'easeOut' })
  for (const section of items('.guide-link')) {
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
          <p class="intro-text intro-line">Write a screen in a .vue file. Render it with native controls on iOS and Android.</p>
          <div class="hero-actions intro-line">
            <a class="primary-link" :href="withBase('/guide/getting-started')">Get started</a>
            <a class="plain-link" href="#playground">Try the playground</a>
            <a class="plain-link" :href="withBase('/guide/performance#relay-on-android')">Watch the Android comparison</a>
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
        <p class="overline"><i aria-hidden="true" /> Playground</p>
        <div class="lab-intro">
          <h2 v-if="demo === 'back'">Preview the <em>Back gesture.</em></h2>
          <h2 v-else-if="demo === 'navigation'">Explore a <em>split view.</em></h2>
          <h2 v-else-if="demo === 'mask'">Cut a <em>mask.</em></h2>
          <h2 v-else-if="demo === 'paint'">Style a <em>view.</em></h2>
          <h2 v-else-if="demo === 'binding'">Meet <em>v-model.</em></h2>
          <h2 v-else-if="demo === 'code'">Edit a <em>code.</em></h2>
          <h2 v-else-if="demo === 'image'">Frame a <em>photo.</em></h2>
          <h2 v-else-if="demo === 'motion'">Press and <em>release.</em></h2>
          <h2 v-else>Make room for the <em>keyboard.</em></h2>
          <p v-if="demo === 'back'">Scrub the gesture to compare the two Vue transition presets. Cancel to keep the photograph open or finish to return to the contact sheet.</p>
          <p v-else-if="demo === 'navigation'">Open a field note, inspect it, then switch from columns to a stack. The preview uses the same Vue route state as the native example.</p>
          <p v-else-if="demo === 'mask'">Reveal the Apollo 8 photograph through a word or a solid surface. Adjust the alpha to see how much of the image gets through.</p>
          <p v-else-if="demo === 'paint'">Change the finish or narrow the card to wrap its labels. The preview uses the layout and style values from the native example.</p>
          <p v-else-if="demo === 'binding'">Edit the name to update the greeting. Switch to the view tree to see which native controls receive each value.</p>
          <p v-else-if="demo === 'code'">Type or paste up to six letters and digits. The native example uses the same rule to uppercase letters and reject invalid edits.</p>
          <p v-else-if="demo === 'image'">Change how a square photograph fits a wide frame. The native gallery uses the same bundled JPEG and four resize modes.</p>
          <p v-else-if="demo === 'motion'">Hold the card with a pointer or the space bar. Release to restore its scale, or press Escape to cancel.</p>
          <p v-else>Toggle the keyboard to compare two screens measured in the native example. All readings are in logical units.</p>
        </div>
        <div class="lab-workbench">
          <nav class="demo-switch" aria-label="Playground example">
            <button v-for="item in demos" :key="item.id" :aria-pressed="demo === item.id" @click="demo = item.id">
              {{ item.label }}<span aria-hidden="true">↗</span>
            </button>
          </nav>
          <div class="lab-example">
            <BackPlayground v-if="demo === 'back'" />
            <NavigationPlayground v-else-if="demo === 'navigation'" />
            <MaskPlayground v-else-if="demo === 'mask'" />
            <PaintPlayground v-else-if="demo === 'paint'" />
            <MotionPlayground v-else-if="demo === 'motion'" />
            <ImagePlayground v-else-if="demo === 'image'" />
            <CodePlayground v-else-if="demo === 'code'" />
            <InsetPlayground v-else-if="demo === 'insets'" />
            <div v-else class="lab-panel">
              <div class="binding-preview">
                <span class="panel-heading">Browser preview</span>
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
            <a class="lab-reference" :href="withBase('/reference/' + active.api)">Read the {{ active.label.toLowerCase() }} API <span aria-hidden="true">→</span></a>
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
