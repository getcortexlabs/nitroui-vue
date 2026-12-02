<script setup lang="ts">
import { ref } from 'vue'
import { useMotion } from './useMotion'

const indicator = ref<HTMLElement>()
useMotion(scope => {
  const scroll = scope.scrollValue(document)
  const update = () => {
    const length = document.documentElement.scrollHeight - window.innerHeight
    indicator.value?.style.setProperty('--read', String(length > 0 ? scroll.get() / length : 1))
  }
  scope.add(scroll.subscribe(update))
  const resize = new ResizeObserver(update)
  resize.observe(document.body)
  scope.add(() => resize.disconnect())
  update()

  const heading = document.querySelector<HTMLElement>('.vp-doc h1')
  if (heading) scope.animate(heading, { y: [12, 0], opacity: [.6, 1] }, { duration: 350, ease: 'easeOut' })
})
</script>

<template><div ref="indicator" class="reading-progress" aria-hidden="true" /></template>
