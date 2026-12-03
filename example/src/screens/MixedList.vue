<script setup lang="ts">
import { defineComponent, h, nextTick, onBeforeUnmount, ref, shallowRef, type PropType } from '@vue/runtime-core'
import { ListView, Pressable, Text, View, useSafeAreaInsets, type ListRenderers } from '@getcortexlabs/nitroui-vue'
import MediaNote from './MediaNote.vue'
import { mediaSource, type MediaRow, type Note } from './mediaRows'

const emit = defineEmits<{ close: [] }>()
const source = shallowRef(mediaSource())
const safe = useSafeAreaInsets()
const stats = new Map<string, { serial: number; updates: number }>()
const inspection = ref('Inspect rows to read mounted note identities.')
let serial = 0, inserted = 0
let timer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(timer))
function report(key: string, serial: number) {
  const last = stats.get(key)
  stats.set(key, { serial, updates: last?.serial === serial ? last.updates + 1 : 1 })
}
const NoteCell = defineComponent({
  props: { item: { type: Object as PropType<Note>, required: true } },
  setup(props) {
    const id = ++serial
    return () => h(MediaNote, { item: props.item, serial: id, report })
  },
})
const renderers: ListRenderers<MediaRow> = {
  header: ({ item }) => h(Text, { text: item.title, fontSize: 21, layout: { height: 40 } }),
  note: ({ item }) => h(NoteCell, { item }),
}
function inspect() {
  inspection.value = ['n1', 'n2'].map(k => {
    const row = stats.get(k)
    return row ? `${k} #${row.serial} ×${row.updates}` : k + ' offscreen'
  }).join(' · ')
}
function edit() {
  const list = source.value
  if (list.itemCount < 2) return
  const row = list.getItem(1)
  if (row.type === 'note') list.updateItem(1, { ...row, title: row.title + '!' })
}
function insert() {
  source.value.insertItem(1, { type: 'note', key: 'new' + ++inserted, title: 'New ' + inserted, photo: 'Ridge', height: 64 })
}
function race() {
  clearTimeout(timer)
  const list = source.value
  if (list.itemCount < 2) return
  const row = list.getItem(1)
  if (row.type !== 'note') return
  list.updateItem(1, { ...row, photo: 'Earth' }, false)
  timer = setTimeout(() => {
    if (source.value === list && list.itemCount > 1 && list.getItem(1).key === row.key) list.updateItem(1, { ...row, photo: 'Ridge' }, false)
  }, 100)
}
async function replace(close = false) {
  const list = source.value
  if (list.itemCount > 1) list.removeItem(1)
  await nextTick()
  if (list.itemCount > 1) {
    const row = list.getItem(1)
    list.updateItem(1, { ...row, title: row.title + '!' })
    await nextTick()
  }
  if (close) emit('close')
  else source.value = mediaSource()
}
</script>
<template>
  <View :layout="{ flex: 1, paddingHorizontal: 16, paddingTop: safe.top + 8, paddingBottom: safe.bottom + 8, gap: 6 }">
    <Text :fontSize="21">Mixed list</Text>
    <View :layout="{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }">
      <Pressable @press="edit"><Text>Edit note</Text></Pressable>
      <Pressable @press="insert"><Text>Insert</Text></Pressable>
      <Pressable @press="source.itemCount > 2 && source.moveItem(1, 2)"><Text>Move</Text></Pressable>
      <Pressable @press="source.itemCount > 1 && source.removeItem(1)"><Text>Remove</Text></Pressable>
      <Pressable @press="race"><Text>Race photos</Text></Pressable>
      <Pressable @press="inspect"><Text>Inspect rows</Text></Pressable>
      <Pressable @press="replace()"><Text>Replace source</Text></Pressable>
      <Pressable @press="replace(true)"><Text>Remove and close</Text></Pressable>
    </View>
    <Text :fontSize="14">{{ inspection }}</Text>
    <ListView :dataSource="source" :renderers="renderers" :itemHeight="64" :layout="{ flex: 1 }" />
  </View>
</template>
