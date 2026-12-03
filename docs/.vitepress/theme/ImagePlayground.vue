<script setup lang="ts">
import { ref } from 'vue'
import earthrise from '../../../example/src/assets/gallery/earthrise.jpg'
const fits = { cover: 'cover', contain: 'contain', center: 'none', stretch: 'fill' } as const
const mode = ref<keyof typeof fits>('cover')
</script>
<template>
  <div class="lab-panel">
    <figure class="binding-preview image-preview">
      <div class="photo-frame">
        <img :src="earthrise" :style="{ objectFit: fits[mode] }" width="640" height="640" alt="Earth rising above the lunar horizon" />
      </div>
      <figcaption>Earthrise, Apollo 8 · <a href="https://images.nasa.gov/details/as08-14-2383">NASA</a></figcaption>
    </figure>
    <div class="inspector">
      <span class="panel-heading">Resize mode</span>
      <div class="segmented fit-modes" role="group" aria-label="Image resize mode">
        <button v-for="(_, name) in fits" :key="name" :aria-pressed="mode === name" @click="mode = name">{{ name }}</button>
      </div>
      <pre><code>&lt;Image :image="earthrise"
  resizeMode="{{ mode }}"
  :layout="{ width: '100%', height: 180 }" /&gt;</code></pre>
    </div>
  </div>
</template>
<style scoped>
.image-preview { margin: 0; }
.photo-frame { height: 180px; overflow: hidden; border-radius: 6px; background: #d5c6b8; }
.photo-frame img { width: 100%; height: 100%; }
figcaption { margin-top: 8px; color: #5c4738; font-size: .85rem; }
figcaption a { text-decoration: underline; }
.fit-modes { display: flex; flex-wrap: wrap; width: fit-content; margin-top: 14px; }
</style>
