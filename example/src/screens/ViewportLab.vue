<script setup lang="ts">
import { computed, ref } from '@vue/runtime-core'
import { createListDataSource, Image, ListView, Pressable, Text, View, useSafeAreaInsets, type ListAnchor } from '@getcortexlabs/nitroui-vue'
import earth from '../assets/gallery/earthrise.jpg'
import ridge from '../assets/gallery/ridge.png'

const emit = defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const horizontal = ref(true), refreshing = ref(false), refreshes = ref(0)
const anchor = ref<ListAnchor>()
type Entry = { key: string; type: 'entry'; ordinal: number; width?: number }
const items: Entry[] = Array.from({ length: 48 }, (_, i) => ({ key: String(i + 1), type: 'entry', ordinal: i + 1 }))
const gallery = createListDataSource<Entry>(items.map(item => ({ ...item, width: item.ordinal % 2 ? 116 : 158 })))
const inbox = createListDataSource(items)
const source = computed(() => horizontal.value ? gallery : inbox)
function switchAxis() { anchor.value = undefined; refreshing.value = false; horizontal.value = !horizontal.value }
function waitForArrival() {
  const list = source.value
  if (list.getItem(list.itemCount - 1).key === 'arrival') list.removeItem(list.itemCount - 1, false)
  anchor.value = { type: 'entry', key: 'arrival', alignment: 0.5 }
}
function arrive() {
  const list = source.value
  if (list.getItem(list.itemCount - 1).key !== 'arrival') {
    list.insertItem(list.itemCount, { key: 'arrival', ordinal: 49, type: 'entry', width: horizontal.value ? 144 : undefined }, false)
  }
}
function refresh() { refreshing.value = true; refreshes.value++ }
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 10, paddingBottom: safe.bottom + 8, gap: 8 }" :style="{ background: '#fff8eb' }">
    <View :layout="{ paddingHorizontal: 16, gap: 7 }">
      <Text :fontSize="23">{{ horizontal ? 'Film strip' : 'Field inbox' }}</Text>
      <View :layout="{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }">
        <Pressable @press="emit('close')"><Text>Close list</Text></Pressable>
        <Pressable @press="switchAxis"><Text>{{ horizontal ? 'Show inbox' : 'Show gallery' }}</Text></Pressable>
        <Pressable @press="anchor = { type: 'entry', key: '20', alignment: 0.5 }"><Text>Center 20</Text></Pressable>
        <Pressable @press="waitForArrival"><Text>Await arrival</Text></Pressable>
        <Pressable @press="arrive"><Text>Add arrival</Text></Pressable>
        <Pressable v-if="!horizontal && refreshing" @press="refreshing = false"><Text>Finish refresh</Text></Pressable>
      </View>
      <Text v-if="!horizontal">Refreshes {{ refreshes }} · {{ refreshing ? 'refreshing' : 'idle' }}</Text>
    </View>
    <ListView :dataSource="source" :horizontal="horizontal" :anchorItem="anchor" :estimatedItemSize="horizontal ? 130 : 72"
      :contentPadding="{ left: 16, right: 16, top: 8, bottom: 8 }" :showsHorizontalScrollIndicator="true" :showsVerticalScrollIndicator="!horizontal"
      :refreshControl="horizontal ? undefined : { onRefresh: refresh, refreshing, tintColor: '#a8491d', progressViewOffset: 12 }"
      :layout="horizontal ? { height: 138, flexGrow: 0 } : { flex: 1 }">
      <template #entry="{ item }">
        <View v-if="horizontal" :layout="{ padding: 5, gap: 4 }">
          <Image :image="item.ordinal % 2 ? ridge : earth" :recyclingKey="item.key" :layout="{ height: 76, width: '100%' }" />
          <Text>{{ item.key === 'arrival' ? 'Arrival' : 'Frame ' + item.ordinal }}</Text>
        </View>
        <View v-else :layout="{ padding: 10, gap: 6 }" :style="{ background: item.ordinal % 2 ? '#f5e7d2' : '#fff9f0' }">
          <Text :fontWeight="'bold'">{{ item.key === 'arrival' ? 'Arrival' : 'Message ' + item.ordinal }}</Text>
          <Text v-if="item.ordinal % 3">Field observation</Text>
          <Text v-if="item.ordinal % 3 === 2">Follow-up requested</Text>
        </View>
      </template>
    </ListView>
  </View>
</template>
