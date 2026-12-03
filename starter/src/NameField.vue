<script setup lang="ts">
import { TextInput } from '@getcortexlabs/nitroui-vue'

defineProps<{ name: string }>()
const emit = defineEmits<{ rename: [name: string] }>()
</script>

<template>
  <TextInput :modelValue="name" placeholder="Your name" :layout="{ height: 48 }"
    @update:modelValue="emit('rename', $event)" />
</template>
