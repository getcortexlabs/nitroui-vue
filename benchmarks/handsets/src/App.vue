<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Text, View } from '@getcortexlabs/nitroui-vue'
import { ListProbe } from 'app-listprobe'
import LayoutCases from './LayoutCases.vue'
import RunList from './RunList.vue'
const phase = ref<'layout' | 'text' | 'image' | 'done' | 'failed'>('layout')
const probe = new ListProbe()
const data: { layout?: unknown; samples: unknown[]; error?: string; complete?: boolean } = { samples: [] }
function save() { probe.save(JSON.stringify(data)) }
function measured(layout: unknown) { data.layout = layout; save(); phase.value = 'text' }
function sample(value: unknown) { data.samples.push(value) }
function done() {
  if (phase.value === 'text') phase.value = 'image'
  else { data.complete = true; save(); phase.value = 'done' }
}
function failed(error: string) { data.error = error; save(); phase.value = 'failed' }
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: 64, alignItems: 'center' }">
    <Text>Benchmark · {{ phase }}</Text>
    <LayoutCases v-if="phase === 'layout'" @measured="measured" />
    <RunList v-if="phase === 'text' || phase === 'image'" :key="phase" :images="phase === 'image'" @sample="sample" @done="done" @failed="failed" />
  </View>
</template>
