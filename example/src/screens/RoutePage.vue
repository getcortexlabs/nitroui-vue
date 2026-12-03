<script setup lang="ts">
import { inject, onMounted, onUnmounted, ref } from '@vue/runtime-core'
import { Pressable, ScrollView, Text, TextInput, View, useCurrentRoute, useRouteNavigation, type TextInputHandle } from '@getcortexlabs/nitroui-vue'
import { routeCounts, type DemoRoutes } from './routeTypes'

const router = useRouteNavigation<DemoRoutes>()
const route = useCurrentRoute()
const name = route.value.name
const counts = inject(routeCounts)!
const draft = ref('')
const input = ref<TextInputHandle>()
onMounted(() => { if (name === 'ArchiveHome') counts.archiveMounts++ })
onUnmounted(() => { if (name === 'EditSheet') counts.sheetCloses++ })
defineProps<{ title?: string }>()
</script>
<template>
  <ScrollView :layout="{ flex: 1 }" :contentLayout="{ padding: 18, gap: 12 }" :style="{ background: router.theme.background }">
    <Text :fontSize="22" :color="router.theme.text">{{ title ?? route.name }}</Text>
    <Pressable v-if="name === 'Inbox'" @press="router.push('Note', { title: 'Coast walk' })"><Text>Open note</Text></Pressable>
    <View v-if="name === 'Note'" :layout="{ gap: 12 }">
      <TextInput ref="input" v-model="draft" placeholder="Observation draft" :layout="{ height: 46 }" />
      <Text>Draft: {{ draft }}</Text>
      <Pressable @press="input?.native?.blur()"><Text>Finish editing</Text></Pressable>
      <Pressable @press="router.setParams('Note', { title: 'Revised walk' })"><Text>Rename note</Text></Pressable>
      <Pressable @press="router.push('Note', { title: 'Second note' })"><Text>Push another note</Text></Pressable>
      <Pressable @press="router.replace('Note', { title: 'Replacement' })"><Text>Replace this note</Text></Pressable>
      <Pressable @press="router.popTo('Inbox')"><Text>Return to inbox</Text></Pressable>
      <Pressable @press="router.popToTop()"><Text>Return to stack root</Text></Pressable>
      <Pressable @press="router.push('EditSheet')"><Text>Open tools</Text></Pressable>
      <Text v-for="n in 28" :key="n">Field sample {{ n }}</Text>
    </View>
    <Pressable v-if="name === 'EditSheet'" @press="router.back()"><Text>Done with tools</Text></Pressable>
    <Pressable v-if="name === 'ArchiveHome'" @press="router.push('Record', { title: 'Winter record' })"><Text>Open record</Text></Pressable>
  </ScrollView>
</template>
