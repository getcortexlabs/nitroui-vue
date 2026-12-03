<script setup lang="ts">
import { Pressable, Text, View, useNavigation } from '@getcortexlabs/nitroui-vue'
defineProps<{ name: string }>()
const navigation = useNavigation()
</script>

<template>
  <View :layout="{ padding: 28, gap: 16 }">
    <Text :fontSize="28">Details for {{ name || 'guest' }}</Text>
    <Pressable @press="navigation.dismiss()"><Text>Close details</Text></Pressable>
  </View>
</template>
