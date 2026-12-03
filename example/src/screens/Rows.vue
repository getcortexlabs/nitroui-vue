<script setup lang="ts">
import { onBeforeUnmount, ref } from '@vue/runtime-core'
import { ListView, Pressable, Text, View, useNavigation } from '@getcortexlabs/nitroui-vue'
import ListRow from './ListRow.vue'

const live = ref(0)
const sampling = ref(false)
let frame = 0
onBeforeUnmount(() => cancelAnimationFrame(frame))
function measure() {
  if (sampling.value) return
  sampling.value = true
  const samples: number[] = []
  let peak = live.value
  let last: number | undefined
  function sample(now: number) {
    peak = Math.max(peak, live.value)
    if (last !== undefined) samples.push(now - last)
    last = now
    if (samples.length < 360) frame = requestAnimationFrame(sample)
    else {
      sampling.value = false
      console.log('NITRO_LIST_LIVE ' + JSON.stringify({ peak, end: live.value }))
      for (let i = 0; i < samples.length; i += 15) console.log('NITRO_LIST_FRAME ' + JSON.stringify(samples.slice(i, i + 15)))
    }
  }
  frame = requestAnimationFrame(sample)
}
const rows = ref(Array.from({ length: 1000 }, (_, i) => ({ id: String(i + 1), text: 'Row ' + (i + 1) })))
const navigation = useNavigation()
let serial = 1000
const key = (row: { id: string }) => row.id
function prepend() {
  const id = String(++serial)
  rows.value = [{ id, text: 'New row ' + id }, ...rows.value]
}
</script>

<template>
  <View :layout="{ flexGrow: 1, padding: 20, gap: 12 }">
    <View :layout="{ flexDirection: 'row', gap: 14 }">
      <Pressable @press="navigation.dismiss()"><Text>Close</Text></Pressable>
      <Pressable @press="prepend"><Text>Prepend</Text></Pressable>
      <Pressable @press="rows.reverse()"><Text>Reverse</Text></Pressable>
      <Pressable @press="rows.shift()"><Text>Remove</Text></Pressable>
    </View>
    <View :layout="{ flexDirection: 'row', gap: 12 }">
      <Text>Mounted {{ live }}</Text>
      <Pressable @press="measure"><Text>{{ sampling ? 'Sampling' : 'Measure scroll' }}</Text></Pressable>
    </View>
    <ListView :items="rows" :itemKey="key" :itemHeight="48">
      <template #default="{ item }">
        <ListRow :item="item" @live="live += $event" />
      </template>
    </ListView>
  </View>
</template>
