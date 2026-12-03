<script setup lang="ts">
import { onMounted, onBeforeUnmount } from '@vue/runtime-core'
import { Pressable, Text } from '@getcortexlabs/nitroui-vue'
const props = defineProps<{ item: { id: string; text: string } }>()
const emit = defineEmits<{ live: [change: number] }>()
onMounted(() => emit('live', 1))
onBeforeUnmount(() => emit('live', -1))
</script>
<template>
  <Pressable :layout="{ height: 48 }" @press="props.item.text += '!'"><Text>{{ item.text }}</Text></Pressable>
</template>
