<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, ref } from '@vue/runtime-core'
import { createListDataSource, dismissKeyboard, Image, ListView, Pressable, Text, TextInput, View, useKeyboardInset, useRouteNavigation, useSafeAreaInsets, type ListRenderers } from '@getcortexlabs/nitroui-vue'
import Icon from './Icon.vue'
import MessageBubble from './MessageBubble.vue'
import { conversations, formatCount, makeHistory, type HistoryRow, type Routes } from './data'
import { photos } from './photos'
import { useInbox } from './store'
const props = defineProps<{ id: string }>()
const nav = useRouteNavigation<Routes>(), inbox = useInbox(), safe = useSafeAreaInsets(), keyboard = useKeyboardInset()
const chat = conversations.find(c => c.id === props.id)!
const source = createListDataSource(makeHistory(chat, inbox.messages(chat.id)))
const count = computed(() => chat.count + inbox.messages(chat.id).length)
const draft = ref(inbox.drafts.get(chat.id) ?? '')
const panel = ref(false), measuring = ref(false), summary = ref('')
let live = 0, peak = 0, bindings = 0, frameToken = 0
const currentAnchor = ref<{ type: string; key: string; alignment: number }>()
function position(end: boolean) {
  const row = source.getItem(end ? source.itemCount - 1 : 0)
  currentAnchor.value = { type: row.type, key: row.key, alignment: end ? 1 : 0 }
}
position(true)
function track(_index: number, delta: number) {
  live += delta
  if (measuring.value) {
    peak = Math.max(live, peak)
    if (delta > 0) bindings++
  }
}
const renderers: ListRenderers<HistoryRow> = {
  message: ({ item }) => h(MessageBubble, { message: item, group: chat.group, track }),
  day: ({ item }) => h(View, { layout: { height: 36, alignItems: 'center', justifyContent: 'center' } }, () =>
    h(Text, { text: item.label, fontSize: 12, fontWeight: 'semibold', color: '#c1d2c5', style: { background: '#232c28', cornerRadius: 10 }, layout: { paddingHorizontal: 10, paddingVertical: 3 } })),
}
function saveDraft(value: string) { draft.value = value; inbox.drafts.set(chat.id, value) }
async function send() {
  const value = draft.value.trim()
  if (!value) return
  if (chat.time === 'Yesterday' && !inbox.messages(chat.id).length) {
    source.insertItem(source.itemCount, { type: 'day', key: 'day-0', label: 'Today', height: 36 }, false)
  }
  const item = inbox.send(chat.id, value)
  source.insertItem(source.itemCount, item, false)
  saveDraft('')
  await nextTick()
  position(true)
}
function measure() {
  if (measuring.value) return
  measuring.value = true
  bindings = 0
  peak = live
  summary.value = ''
  const intervals: number[] = []
  let start: number | undefined, previous: number | undefined
  function tick(time: number) {
    if (start === undefined) start = time
    if (previous !== undefined) intervals.push(time - previous)
    previous = time
    if (time - start < 6000) { frameToken = requestAnimationFrame(tick); return }
    intervals.sort((a, b) => a - b)
    const p95 = intervals[Math.ceil(intervals.length * .95) - 1]
    measuring.value = false
    summary.value = bindings ? 'p95 ' + p95.toFixed(1) + ' ms · peak ' + peak + ' bubbles · ' + bindings + ' mounts' : 'No new bubbles appeared. Try again and scroll.'
  }
  frameToken = requestAnimationFrame(tick)
}
onBeforeUnmount(() => { if (frameToken) cancelAnimationFrame(frameToken) })
async function jump(end: boolean) {
  currentAnchor.value = undefined
  await nextTick()
  position(end)
}
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top }" :style="{ background: '#101111' }">
    <View :layout="{ minHeight: 64, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 6 }">
      <Pressable accessibilityLabel="Back" :layout="{ width: 36, height: 46, justifyContent: 'center', alignItems: 'center' }" @press="nav.back()"><Icon name="back" color="#e9eee9" :size="22" /></Pressable>
      <Image :image="photos[chat.photo]" :layout="{ width: 41, height: 41, marginRight: 4, overflow: 'hidden' }" :style="{ cornerRadius: 21 }" />
      <View :layout="{ flex: 1, gap: 2 }">
        <Text :fontSize="17" :numberOfLines="1" fontWeight="bold" color="#f4f4f4">{{ chat.name }}</Text>
        <Text :fontSize="12" color="#a6aaa7">{{ formatCount(count) }} messages</Text>
      </View>
      <Pressable accessibilityLabel="Scroll performance" :layout="{ width: 43, height: 43, justifyContent: 'center', alignItems: 'center' }" :style="{ background: '#292b2a', cornerRadius: 22 }" @press="panel = !panel; dismissKeyboard()"><Icon name="gauge" color="#e9eee9" :size="22" /></Pressable>
    </View>
    <View v-if="panel" :layout="{ paddingHorizontal: 14, paddingVertical: 9, gap: 6 }" :style="{ background: '#1e2923' }">
      <View :layout="{ flexDirection: 'row', alignItems: 'center', gap: 8 }">
        <Pressable accessibilityLabel="Measure scrolling" :disabled="measuring" :layout="{ height: 35, paddingHorizontal: 12, justifyContent: 'center' }" :style="{ background: '#145636', cornerRadius: 15 }" @press="measure"><Text :fontSize="13" fontWeight="semibold" color="#ffffff">{{ measuring ? 'Measuring…' : 'Measure scrolling' }}</Text></Pressable>
        <Pressable accessibilityLabel="Jump to first message" :layout="{ height: 38, flexDirection: 'row', gap: 4, alignItems: 'center' }" @press="jump(false)"><Icon name="up" color="#c7d9cc" :size="14" /><Text :fontSize="13" color="#e2f2df">First</Text></Pressable>
        <Pressable accessibilityLabel="Jump to latest message" :layout="{ height: 38, flexDirection: 'row', gap: 4, alignItems: 'center' }" @press="jump(true)"><Icon name="down" color="#c7d9cc" :size="14" /><Text :fontSize="13" color="#e2f2df">Latest</Text></Pressable>
      </View>
      <Text :fontSize="12" color="#bfccbf">{{ measuring ? 'Scroll through the chat for six seconds.' : summary || 'Measure JavaScript frame intervals while you scroll.' }}</Text>
    </View>
    <ListView :dataSource="source" :renderers="renderers" :estimatedItemSize="80" :anchorItem="currentAnchor" :layout="{ flex: 1, overflow: 'hidden' }" :contentPadding="{ top: 8, bottom: 8 }" :style="{ background: '#0c1411' }" />
    <View :layout="{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingTop: 8, paddingBottom: safe.bottom + keyboard + 8 }">
      <View :layout="{ flex: 1, minHeight: 45, justifyContent: 'center', paddingHorizontal: 12 }" :style="{ background: '#262b28', cornerRadius: 23 }">
        <TextInput :modelValue="draft" placeholder="Message" :layout="{ height: 44 }" @update:modelValue="saveDraft" />
      </View>
      <Pressable accessibilityLabel="Send message" :disabled="!draft.trim()" :layout="{ width: 45, height: 45, alignItems: 'center', justifyContent: 'center' }" :style="{ background: draft.trim() ? '#20c366' : '#283d32', cornerRadius: 23 }" @press="send"><Icon name="send" :size="21" :color="draft.trim() ? '#ffffff' : '#9baa9e'" /></Pressable>
    </View>
  </View>
</template>
