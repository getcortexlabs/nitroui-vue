<script setup lang="ts">
import { ref } from 'vue'
import { useMotion } from './useMotion'
import { drawLayers } from './drawLayers'

const stage = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const expanded = ref(true)
let setExpansion: ((value: number) => void) | undefined

function select(value: boolean) {
  expanded.value = value
  setExpansion?.(value ? 1 : 0)
}

useMotion(scope => {
  const element = canvas.value!
  const ctx = element.getContext('2d')
  if (!ctx) return
  const input = scope.motionValue(0)
  const spread = scope.springValue(input, { stiffness: 130, damping: 19 })
  const pointer = scope.pointerFollow(stage.value!, {
    range: { x: [-0.18, 0.18], y: [-0.09, 0.09] },
    spring: { stiffness: 120, damping: 19 },
  })
  const preference = matchMedia('(prefers-reduced-motion: reduce)')
  const render = () => {
    drawLayers(ctx, preference.matches ? input.get() : spread.get(),
      preference.matches ? 0 : pointer.x.get(), preference.matches ? 0 : pointer.y.get())
  }
  for (const value of [spread, input, pointer.x, pointer.y]) scope.add(value.subscribe(render))
  const observer = new ResizeObserver(render)
  observer.observe(element)
  scope.add(() => observer.disconnect())
  preference.addEventListener('change', render)
  scope.add(() => preference.removeEventListener('change', render))
  setExpansion = value => input.set(value)
  input.set(1)
  render()
})
</script>

<template>
  <figure ref="stage" class="layer-stage">
    <div class="stage-top"><span>Renderer anatomy</span><span class="stage-glyph" aria-hidden="true">⌖</span></div>
    <canvas ref="canvas" aria-label="Three machined V shapes represent the Vue component, native view and layout node." role="img" />
    <figcaption>
      <div class="layer-legend"><span>Vue</span><span>Native view</span><span>Layout</span></div>
      <div class="segmented" aria-label="Layer spacing">
        <button type="button" :aria-pressed="!expanded" @click="select(false)">Stack</button>
        <button type="button" :aria-pressed="expanded" @click="select(true)">Explode</button>
      </div>
    </figcaption>
  </figure>
</template>
