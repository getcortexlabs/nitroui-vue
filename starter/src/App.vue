<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Text, View } from '@getcortexlabs/nitroui-vue'
import NameField from './NameField.vue'

const name = ref('')
</script>

<template>
  <View :layout="{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 16 }">
    <Text :fontSize="30">{{ name ? `Hello, ${name}!` : 'Hello, Vue!' }}</Text>
    <NameField :name="name" @rename="name = $event" />
  </View>
</template>
