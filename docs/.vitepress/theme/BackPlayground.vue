<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { AndroidBackSwipeEdge, defaultBackTransition, zoomBackTransition } from '../../../packages/nitroui-vue/src/android-back'
import earth from '../../../example/src/assets/gallery/earthrise.jpg'

const viewport = ref<HTMLElement>()
const width = ref(360), height = ref(210)
const mode = ref<'Default' | 'Zoom'>('Default')
const progress = ref(0)
const open = ref(true)
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    width.value = entry.contentRect.width
    height.value = entry.contentRect.height
  })
  observer.observe(viewport.value!)
})
onUnmounted(() => observer?.disconnect())
const frame = computed(() => (mode.value === 'Zoom' ? zoomBackTransition : defaultBackTransition)({
  width: width.value, height: height.value, progress: progress.value / 100, completion: 0,
  swipeEdge: AndroidBackSwipeEdge.Left, touchOffsetY: 0,
}))
function commit() { open.value = false; progress.value = 0 }
</script>

<template>
  <div class="back-demo">
    <div class="back-toolbar">
      <span class="panel-heading">Browser preview</span>
      <div class="mask-options" role="group" aria-label="Back transition">
        <button v-for="preset in (['Default', 'Zoom'] as const)" :key="preset" :aria-pressed="mode === preset" @click="mode = preset">{{ preset }}</button>
      </div>
    </div>
    <div ref="viewport" class="back-viewport">
      <div class="back-gallery" :style="{ opacity: frame.incoming?.opacity ?? 1 }" :inert="open">
        <strong>Contact sheet</strong>
        <button @click="open = true"><img :src="earth" alt="" />Open Earthrise</button>
      </div>
      <div v-if="open" class="back-photo" :style="{ transform: 'translateX(' + frame.outgoing?.translateX + 'px) scale(' + frame.outgoing?.scale + ')', borderRadius: frame.outgoing?.cornerRadius + 'px' }">
        <img :src="earth" alt="Earth rising above the lunar horizon" />
        <strong>Earthrise</strong>
      </div>
    </div>
    <div class="back-controls">
      <label>Gesture progress <output>{{ progress }}%</output>
        <input v-model.number="progress" type="range" aria-label="Gesture progress" min="0" max="100" :disabled="!open" />
      </label>
      <button :disabled="!open || !progress" @click="progress = 0">Cancel gesture</button>
      <button :disabled="!open" @click="commit">Finish Back</button>
    </div>
  </div>
</template>

<style scoped>
.back-demo { overflow: hidden; border: 1px solid #cbbcac; border-radius: 12px; color: #382b22; background: #faf5eb; }
.back-toolbar, .back-controls { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 12px 16px; }
.back-viewport { position: relative; isolation: isolate; overflow: hidden; height: 220px; background: #25201b; }
.back-gallery, .back-photo { position: absolute; inset: 0; padding: 16px; background: #efe3cf; }
.back-gallery button { display: flex; align-items: center; gap: 12px; margin-top: 12px; }
.back-gallery img { width: 64px; height: 48px; object-fit: cover; border-radius: 4px; }
.back-photo { display: grid; align-content: end; padding: 0; overflow: hidden; background: #191814; }
.back-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 49%; }
.back-photo strong { position: relative; padding: 22px 16px 10px; color: #fff; background: linear-gradient(transparent, #13100edb); }
.back-controls label { flex: 1 1 160px; font-weight: 650; }
.back-controls output { font-variant-numeric: tabular-nums; }
.back-controls input { display: block; width: 100%; accent-color: #9e421e; }
.back-controls button { color: #843717; font-weight: 650; }
.back-controls button:disabled { opacity: .5; }
</style>
