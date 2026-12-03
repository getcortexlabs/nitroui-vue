<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
const state = ref<'Ready' | 'Pressed' | 'Released' | 'Cancelled'>('Ready')
let timer: ReturnType<typeof setTimeout> | undefined
function begin() {
  if (timer !== undefined || state.value === 'Pressed') return
  timer = setTimeout(() => { timer = undefined; state.value = 'Pressed' }, 120)
}
function pointerDown(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  event.preventDefault()
  const button = event.currentTarget as HTMLButtonElement
  button.focus({ preventScroll: true })
  button.setPointerCapture(event.pointerId)
  begin()
}
function finish(cancelled = false) {
  clearTimeout(timer)
  timer = undefined
  if (state.value === 'Pressed') state.value = cancelled ? 'Cancelled' : 'Released'
}
onBeforeUnmount(() => clearTimeout(timer))
</script>
<template>
  <div class="lab-panel">
    <div class="binding-preview motion-preview">
      <button class="motion-card" :class="{ held: state === 'Pressed' }" type="button"
        @pointerdown="pointerDown"
        @pointerup="$event.isPrimary && finish()" @pointercancel="$event.isPrimary && finish(true)" @lostpointercapture="finish(true)"
        @keydown.space.prevent="!$event.repeat && begin()" @keyup.space.prevent="finish()" @keydown.enter.prevent="!$event.repeat && begin()" @keyup.enter.prevent="finish()"
        @keydown.esc="finish(true)" @blur="finish(true)">Hold to preview</button>
      <output aria-live="polite">{{ state }}</output>
    </div>
    <div class="inspector">
      <span class="panel-heading">Native animation</span>
      <pre v-if="state === 'Pressed'"><code>motion.timing(0.14, AnimationCurve.EaseOut,
  view => view.setScale(0.88, 0.88, 1))</code></pre>
      <pre v-else><code>motion.spring(0.45, 0.76,
  view => view.setScale(1, 1, 1))</code></pre>
    </div>
  </div>
</template>
<style scoped>
.motion-preview { display: grid; justify-items: center; align-content: center; gap: 16px; min-height: 185px; }
.motion-card { border: 1px solid #b5764e; border-radius: 12px; background: #f6b88d; color: #37251a; padding: 25px 36px; font-weight: 650; touch-action: pan-y; user-select: none; transition: transform .45s cubic-bezier(.2, 1.35, .3, 1); }
.motion-card.held { transform: scale(.88); transition: transform .14s ease-out; }
.motion-card:focus-visible { outline: 2px solid #84421e; outline-offset: 4px; }
output { font: .84rem var(--vp-font-family-mono); color: #604838; }
@media (prefers-reduced-motion: reduce) { .motion-card, .motion-card.held { transition: none; } }
</style>
