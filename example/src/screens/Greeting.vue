<script setup lang="ts">
import { Pressable, Text } from '@getcortexlabs/nitroui-vue'
defineProps<{ name: string }>()
const emit = defineEmits<{ clear: [] }>()
</script>

<template>
  <Text :fontSize="30">{{ name ? `Hello, ${name}!` : 'Hello, Vue!' }}</Text>
  <Pressable v-if="name" @press="emit('clear')"><Text>Clear name</Text></Pressable>
</template>
