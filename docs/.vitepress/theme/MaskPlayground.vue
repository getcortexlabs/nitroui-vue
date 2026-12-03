<script setup lang="ts">
import { computed, ref } from 'vue'
import earthrise from '../../../example/src/assets/gallery/earthrise.jpg'

const shapes = ['Text', 'Surface', 'Empty'] as const
const shape = ref<(typeof shapes)[number]>('Text')
const alpha = ref(100)
const color = computed(() => '#ffffff' + Math.round(alpha.value * 255 / 100).toString(16).padStart(2, '0'))
const snippet = computed(() => {
  const layer = shape.value === 'Empty' ? '' : shape.value === 'Text'
    ? '    <Text :fontSize="54"\n      fontWeight="bold" color="' + color.value + '">ORBIT</Text>\n'
    : '    <View :layout="{ flex: 1 }"\n      :style="{ background: ' + "'" + color.value + "'" + ' }" />\n'
  return '<MaskedView :layout="frame">\n  <template #mask>\n' + layer + '  </template>\n  <Image :image="earthrise"\n    :layout="{ flex: 1 }" resizeMode="cover" />\n</MaskedView>'
})
</script>
<template>
  <div class="lab-panel mask-panel">
    <div class="binding-preview mask-preview">
      <span class="panel-heading">Browser preview</span>
      <div class="mask-stage" role="img" :aria-label="'Earthrise through a ' + shape.toLowerCase() + ' mask at ' + alpha + '% opacity'">
        <div class="mask-art" :class="shape.toLowerCase()" :style="{ backgroundImage: 'url(' + earthrise + ')', opacity: alpha / 100 }">ORBIT</div>
      </div>
      <div class="mask-controls">
        <div class="mask-options" role="group" aria-label="Mask shape"><button v-for="item in shapes" :key="item" :aria-pressed="shape === item" @click="shape = item">{{ item }}</button></div>
        <label>Alpha <input v-model.number="alpha" type="range" min="0" max="100" /> <output>{{ alpha }}%</output></label>
      </div>
    </div>
    <div class="inspector mask-source">
      <span class="panel-heading">Vue template</span>
      <pre><code>{{ snippet }}</code></pre>
    </div>
  </div>
</template>
