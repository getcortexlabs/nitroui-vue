<script setup lang="ts">
import { computed, ref } from 'vue'
import { cardLayout, cardStyle, finishes, type Finish } from '../../../example/src/screens/cardDesign'

const finish = ref<Finish>('Gradient')
const compact = ref(false)
const inspect = ref<'layout' | 'style'>('style')
const layout = computed(() => cardLayout(compact.value))
const paint = computed(() => cardStyle(finish.value))
const surface = computed(() => {
  const fill = paint.value.background
  const shadow = paint.value.boxShadow?.[0]
  return {
    width: layout.value.width as string,
    background: typeof fill === 'object' ? `linear-gradient(135deg, ${fill.colors.map((c, i) => c + ' ' + ((fill.locations?.[i] ?? 0) * 100) + '%').join(', ')})` : String(fill ?? 'transparent'),
    borderColor: String(paint.value.borderColor),
    boxShadow: shadow ? `${shadow.offsetX}px ${shadow.offsetY}px ${shadow.blurRadius}px ${shadow.color}` : 'none',
  }
})
const source = computed(() => JSON.stringify(inspect.value === 'layout' ? layout.value : paint.value, null, 2))
</script>

<template>
  <div class="lab-panel paint-panel">
    <div class="binding-preview">
      <span class="panel-heading">Browser preview</span>
      <div class="paint-stage">
        <div class="paint-card" :style="surface">
          <i class="paint-anchor" aria-hidden="true" />
          <span>Vue component</span><span>Native view</span><span>Layout node</span>
        </div>
      </div>
      <div class="paint-controls">
        <div role="group" aria-label="Card finish"><span>Finish</span><div class="segmented">
          <button v-for="value in finishes" :key="value" :aria-pressed="finish === value" @click="finish = value">{{ value }}</button>
        </div></div>
        <div role="group" aria-label="Card width"><span>Width</span><div class="segmented">
          <button :aria-pressed="!compact" @click="compact = false">Full</button>
          <button :aria-pressed="compact" @click="compact = true">Compact</button>
        </div></div>
      </div>
    </div>
    <div class="inspector">
      <div class="inspector-bar"><span class="panel-heading">View props</span>
        <div class="segmented" role="group" aria-label="Inspect a native prop">
          <button :aria-pressed="inspect === 'style'" @click="inspect = 'style'">Style</button>
          <button :aria-pressed="inspect === 'layout'" @click="inspect = 'layout'">Layout</button>
        </div>
      </div>
      <pre tabindex="0" :aria-label="inspect + ' object'"><code>{{ source }}</code></pre>
    </div>
  </div>
</template>
