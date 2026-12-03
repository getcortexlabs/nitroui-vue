<script setup lang="ts">
import { Pressable, Text } from '@getcortexlabs/nitroui-vue'
defineProps<{ label: string }>()
const emit = defineEmits<{ press: [] }>()
</script>

<template>
  <Pressable :accessibilityLabel="label" :layout="{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }"
    :style="{ background: '#e9efd9', cornerRadius: 8 }" @press="emit('press')">
    <Text color="#243b24">{{ label }}</Text>
  </Pressable>
</template>
