<script setup lang="ts">
import { Pressable, Text, View, useCurrentRoute, useRouteNavigation } from '@getcortexlabs/nitroui-vue'
import type { DemoRoutes } from './routeTypes'
const router = useRouteNavigation<DemoRoutes>()
const route = useCurrentRoute()
defineProps<{ title?: string }>()
</script>
<template>
  <View :layout="{ flex: 1, padding: 20, gap: 14 }" :style="{ background: router.theme.background }">
    <Text :fontSize="22" :color="router.theme.text">{{ title ?? route.name }}</Text>
    <Pressable v-if="route.name === 'Inbox'" @press="router.navigate('Note', { title: 'Coast walk' })"><Text>Open note</Text></Pressable>
    <Pressable v-if="route.name === 'Note'" @press="router.setParams('Note', { title: 'Revised walk' })"><Text>Rename note</Text></Pressable>
    <Pressable v-if="route.name === 'Folders'" @press="router.navigate('Entry', { title: 'Harbor' })"><Text>Open entry</Text></Pressable>
  </View>
</template>
