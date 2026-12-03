<script setup lang="ts">
import { h, onMounted } from '@vue/runtime-core'
import { ListView, createListDataSource } from '@getcortexlabs/nitroui-vue'
import { ListProbe } from 'app-listprobe'
import Row from './Row.vue'
import { frame, settle } from './frames'

const props = defineProps<{ images: boolean }>()
const emit = defineEmits<{ sample: [unknown]; done: []; failed: [string] }>()
const probe = new ListProbe()
const rows = Array.from({ length: 1000 }, (_, i) => ({ key: String(i), type: 'row', title: 'Station ' + i }))
const source = createListDataSource(rows)
let live = 0, peak = 0, bindings: number[] = []
let changeStarted: number | undefined, lastBindMs: number | undefined
function count(change: number) { live += change; peak = Math.max(peak, live) }
const renderers = { row: ({ item, index }: { item: typeof rows[number]; index: number }) => {
  bindings.push(index)
  if (changeStarted !== undefined) lastBindMs = performance.now() - changeStarted
  return h(Row, { title: item.title, index, images: props.images, count })
} }

async function trial(operation: 'scroll' | 'edit' | 'refresh', round: number) {
  await settle()
  const memoryBefore = probe.memoryKiB()
  const liveBefore = live
  const hz = probe.refreshHz()
  const intervals = []
  let previous = await frame()
  bindings = []
  peak = live
  const steps = operation === 'scroll' ? 48 : 8
  changeStarted = operation === 'scroll' ? undefined : performance.now()
  lastBindMs = undefined
  for (let i = 0; i < steps; i++) {
    if (operation === 'scroll') probe.scroll(i < 24 ? 96 : -96)
    else if (i === 0 && operation === 'edit') source.updateItem(1, { ...source.getItem(1), title: 'Edited ' + round }, false)
    else if (i === 0 && operation === 'refresh') source.replaceData(rows.map(row => ({ ...row, title: row.title + '/' + round })))
    const time = await frame()
    intervals.push(time - previous)
    previous = time
  }
  changeStarted = undefined
  emit('sample', { mode: props.images ? 'image' : 'text', operation, round, intervals, hz,
    liveBefore, peak, liveAfter: live, bindings, lastBindMs, loadedImages: probe.loadedImages(),
    memoryBefore, memoryAfter: probe.memoryKiB() })
}
onMounted(async () => {
  try {
    for (let round = 1; round <= 5; round++) {
      await trial('scroll', round)
      await trial('edit', round)
      await trial('refresh', round)
    }
    emit('done')
  } catch (error) { emit('failed', String(error)) }
})
</script>
<template>
  <ListView :dataSource="source" :renderers="renderers" :itemHeight="48" :layout="{ width: 300, height: 384, flexGrow: 0 }" />
</template>
