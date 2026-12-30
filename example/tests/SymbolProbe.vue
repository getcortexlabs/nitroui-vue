<script setup lang="ts">
import { Image, type ImageHandle } from '@getcortexlabs/nitroui-vue'

defineProps<{ bind: (image: ImageHandle | null) => void }>()
</script>

<template>
  <Image :ref="bind as any" :image="{ materialSymbol: 'star', fill: true }" :layout="{ width: 24, height: 24 }" />
</template>
