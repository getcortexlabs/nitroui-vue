<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'

// Logical units measured in the native Composer example, with the Android sheet expanded.
const screens = {
  'iOS root': { height: 874, shownHeight: 874, safe: 34, overlap: 301 },
  'Android sheet': { height: 790, shownHeight: 478, safe: 0, overlap: 0 },
}
const screen = ref<keyof typeof screens>('iOS root')
const keyboard = ref(false)
const values = computed(() => {
  const host = screens[screen.value]
  const height = keyboard.value ? host.shownHeight : host.height
  const overlap = keyboard.value ? host.overlap : 0
  return { height, overlap, safe: host.safe, padding: overlap + host.safe,
    keyboardRegion: (host.height - height + overlap) / host.height * 100,
    safeRegion: host.safe / host.height * 100 }
})
</script>

<template>
  <div class="lab-panel">
    <div class="binding-preview">
      <span class="panel-heading">Browser preview</span>
      <div class="inset-stage" aria-hidden="true">
        <div class="inset-field">Write a message</div>
        <div v-if="keyboard" class="inset-keyboard" :style="{ height: values.keyboardRegion + '%' }">Keyboard</div>
        <div :style="{ height: values.safeRegion + '%' }" />
      </div>
      <div class="paint-controls">
        <div role="group" aria-label="Screen">
          <div class="segmented"><button v-for="(_, label) in screens" :key="label" :aria-pressed="screen === label" @click="screen = label">{{ label }}</button></div>
        </div>
        <label><input v-model="keyboard" type="checkbox" /> Show keyboard</label>
      </div>
    </div>
    <div class="inspector">
      <span class="panel-heading">Controller readings</span>
      <pre aria-live="polite"><code>screen.height   {{ values.height }}
safe.bottom     {{ values.safe }}
keyboardInset   {{ values.overlap }}

paddingBottom = {{ values.safe }} + {{ values.overlap }} = {{ values.padding }}</code></pre>
      <a class="inset-guide" :href="withBase('/reference/app#keep-a-composer-above-the-keyboard')">Open the native example guide ↗</a>
    </div>
  </div>
</template>

<style scoped>
.inset-stage { display: flex; flex-direction: column; justify-content: flex-end; max-width: 300px; height: 180px; margin: 14px auto 18px; overflow: hidden; border: 1px solid #c9ac96; border-radius: 12px; background: #eee5d7; }
.inset-field { padding: 5px 12px; margin: 0 8px 4px; border: 1px solid #ab8b71; border-radius: 6px; background: #fffaf4; color: #65503f; font-size: .85rem; }
.inset-keyboard { display: grid; place-items: center; background: #d6c5b7; color: #49372a; font-size: .8rem; }
.inset-guide { color: #f5c6a1; text-decoration: underline; }
.paint-controls label { display: flex; align-items: center; gap: 6px; font-size: .88rem; }
</style>
