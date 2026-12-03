<script setup lang="ts">
import { Pressable, ScrollView, Text, useCurrentRoute, useRouteNavigation, useSafeAreaInsets, useSplitView } from '@getcortexlabs/nitroui-vue'
import type { DemoRoutes } from './routeTypes'

const split = useSplitView()
const safe = useSafeAreaInsets()
const nav = useRouteNavigation<DemoRoutes>()
const route = useCurrentRoute()
defineProps<{ title?: string }>()
</script>
<template>
  <ScrollView contentInsetAdjustmentBehavior="never" :layout="{ flex: 1 }"
    :contentLayout="{ paddingTop: safe.top + 16, paddingLeft: safe.left + 16, paddingRight: safe.right + 16, paddingBottom: safe.bottom + 16, gap: 12 }">
    <Text :fontSize="22">{{ title ?? 'Field folders' }}</Text>
    <Text>{{ split.isCollapsed ? 'Single column' : 'Expanded columns' }} · {{ split.displayMode }}</Text>
    <Pressable v-if="route.name === 'Folders'" @press="nav.showDetail('Entry', { title: 'Harbor' })"><Text>Open entry</Text></Pressable>
    <Pressable v-else @press="nav.showDetail('Entry', { title: 'Inlet' })"><Text>Replace detail</Text></Pressable>
    <Pressable v-if="route.name === 'Entry'" @press="nav.push('Entry', { title: 'Tide chart' })"><Text>Push detail</Text></Pressable>
    <Pressable v-if="route.name === 'Entry'" @press="split.showInspector()"><Text>Inspect entry</Text></Pressable>
    <Pressable v-if="!split.isCollapsed" @press="split.displayMode === 'detailOnly' ? split.showSidebar() : split.hideSidebar()">
      <Text>{{ split.displayMode === 'detailOnly' ? 'Show sidebar' : 'Hide sidebar' }}</Text>
    </Pressable>
  </ScrollView>
</template>
