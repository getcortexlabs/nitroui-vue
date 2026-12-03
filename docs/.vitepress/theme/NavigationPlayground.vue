<script setup lang="ts">
import { computed, ref } from 'vue'
import { createRouteNavigation } from '../../../packages/nitroui-vue/src/routes'
import ridge from '../../../example/src/assets/gallery/ridge@3x.png'

const places = [
  { title: 'Coast walk', region: 'West shore', detail: 'A sandstone ridge rises above the tidal flats.' },
  { title: 'North inlet', region: 'North shore', detail: 'A narrow inlet sheltered by two headlands.' },
] as const
type Routes = { Folders: undefined; Entry: { title: string }; Observation: { title: string } }
const nav = createRouteNavigation<Routes>({ type: 'split', initialRoute: 'Folders',
  screens: { Folders: { component: {} }, Entry: { component: {} }, Observation: { component: {} } } })
const compact = ref(false), inspector = ref(false)
const route = computed(() => nav.state.routes[nav.state.index])
const place = computed(() => places.find(item => item.title === route.value.params?.title))
function open(title: string) { nav.showDetail('Entry', { title }) }
function back() { nav.back(); if (!place.value) inspector.value = false }
open(places[0].title)
</script>

<template>
  <div class="nav-lab">
    <div class="nav-lab-tools">
      <span class="panel-heading">Browser preview</span>
      <div class="mask-options" role="group" aria-label="Navigation layout">
        <button :aria-pressed="!compact" @click="compact = false">Columns</button>
        <button :aria-pressed="compact" @click="compact = true">Stack</button>
      </div>
    </div>
    <div class="nav-lab-window" :class="{ compact }">
      <div class="nav-lab-folders" v-if="!compact || !place">
        <strong>Field notes</strong>
        <button v-for="item in places" :key="item.title" :aria-pressed="item === place" @click="open(item.title)">
          {{ item.title }}
        </button>
      </div>
      <div v-if="place" class="nav-lab-detail">
        <div class="nav-lab-actions">
          <button @click="back">← Back</button>
          <button :aria-expanded="inspector" @click="inspector = !inspector">Inspector</button>
        </div>
        <img :src="ridge" alt="Illustrated sandstone ridges" width="288" height="192" />
        <h3>{{ route.name === 'Observation' ? 'Observation' : place.title }}</h3>
        <p>{{ place.detail }}</p>
        <button v-if="route.name === 'Entry'" class="nav-lab-push" @click="nav.push('Observation', { title: place.title })">Open observation →</button>
      </div>
      <div v-else-if="!compact" class="nav-lab-detail"><p>Choose a field note.</p></div>
      <aside v-if="inspector && place" class="nav-lab-inspector" aria-label="Entry inspector">
        <strong>Entry info</strong><dl><dt>Location</dt><dd>{{ place.region }}</dd><dt>Screen</dt><dd>{{ route.name }}</dd></dl>
        <button @click="inspector = false">Close inspector</button>
      </aside>
    </div>
    <output class="nav-lab-history" aria-live="polite"><span>Route history</span> {{ nav.state.routes.map(item => item.name).join(' / ') }}</output>
  </div>
</template>

<style scoped>
.nav-lab { overflow: hidden; border: 1px solid #ccb9a8; border-radius: 12px; background: #fbf7ee; color: #3b2720; }
.nav-lab-tools, .nav-lab-actions { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.nav-lab-tools { padding: 12px 16px; border-bottom: 1px solid #e0cebb; }
.nav-lab button { font-size: .84rem; font-weight: 650; }
.nav-lab-window { display: flex; position: relative; min-height: 260px; }
.nav-lab-folders, .nav-lab-inspector { padding: 16px; background: #f2e9db; }
.nav-lab-folders { display: flex; flex-direction: column; align-items: stretch; gap: 5px; min-width: 24%; border-right: 1px solid #dfcfbf; }
.nav-lab-folders strong { margin-bottom: 5px; }
.nav-lab-folders button { padding: 6px 8px; text-align: left; border-radius: 4px; }
.nav-lab-folders button[aria-pressed=true] { background: #e4cfba; color: #693213; }
.nav-lab-detail { flex: 1; min-width: 0; padding: 14px 18px; }
.nav-lab-detail img { width: 100%; height: 112px; margin: 10px 0; border-radius: 5px; object-fit: cover; }
.nav-lab-detail h3 { font: 700 1.3rem/1.3 var(--vp-font-family-base); }
.nav-lab-detail p, .nav-lab-inspector dl { font-size: .86rem; line-height: 1.45; }
.nav-lab-push, .nav-lab-actions button, .nav-lab-inspector button { color: #853c15; }
.nav-lab-inspector { border-left: 1px solid #dfcfbf; }
.nav-lab-inspector dt { color: #715c50; }
.nav-lab-inspector dd { margin: 0 0 8px; }
.compact .nav-lab-inspector { position: absolute; inset: auto 8px 8px; padding: 16px; border: 1px solid #c1a88e; border-radius: 8px; box-shadow: 0 6px 20px #49352425; }
.nav-lab-history { display: block; background: #312118; color: #ffdab8; padding: 10px 16px; font: .81rem/1.5 var(--vp-font-family-mono); }
.nav-lab-history span { margin-right: 8px; color: #ddc8b9; }
@media(max-width:600px) {
  .nav-lab-window { flex-wrap: wrap; }
  .nav-lab-folders { width: 100%; flex-direction: row; flex-wrap: wrap; align-items: center; padding: 8px 12px; border: 0; border-bottom: 1px solid #dfcfbf; }
  .nav-lab-folders strong { width: 100%; margin: 0; }
  .nav-lab-inspector { width: 100%; border: 0; }
  .compact .nav-lab-inspector { width: auto; border: 1px solid #c1a88e; }
}
</style>
