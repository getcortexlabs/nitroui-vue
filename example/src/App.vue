<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { View, Text, TextInput } from '@rafaelaugusto/nitroui-vue'

const name = ref('')
</script>

<template>
  <View :layout="{ flexGrow: 1, padding: 28, gap: 16, justifyContent: 'center' }">
    <Text :fontSize="30">{{ name ? `Hello, ${name}!` : 'Hello, Vue!' }}</Text>
    <TextInput v-model="name" placeholder="Your name" :layout="{ height: 48 }" />
  </View>
</template>
