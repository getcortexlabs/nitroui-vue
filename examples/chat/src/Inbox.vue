<script setup lang="ts">
import { computed, ref } from '@vue/runtime-core'
import { dismissKeyboard, Image, ListView, Pressable, Text, TextInput, View, useCurrentRoute, useRouteNavigation, useSafeAreaInsets } from '@getcortexlabs/nitroui-vue'
import ContactRow from './ContactRow.vue'
import Icon from './Icon.vue'
import { archivedCount, featuredId, formatCount, type Routes } from './data'
import { useInbox } from './store'
import { photos } from './photos'

const inbox = useInbox(), nav = useRouteNavigation<Routes>(), safe = useSafeAreaInsets()
const picker = useCurrentRoute().value.name === 'Contacts'
const search = ref(''), filter = ref('All'), tab = ref('Chats'), menu = ref(false), archived = ref(false), media = ref(false)
const tabs = [{ name: 'Updates', icon: 'status' }, { name: 'Calls', icon: 'phone' }, { name: 'Communities', icon: 'people' }, { name: 'Chats', icon: 'chat' }, { name: 'You', icon: 'star' }] as const
const filters = ['All', 'Unread', 'Favorites', 'Groups']
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const unreadCount = computed(() => inbox.unreadCount)
const list = computed(() => {
  const term = fold(search.value.trim())
  const showArchived = archived.value
  const mode = filter.value
  const groupsOnly = tab.value === 'Communities' || mode === 'Groups'
  const rows = picker || showArchived ? inbox.order : inbox.active
  if (!term && (picker || (!showArchived && !groupsOnly && mode === 'All'))) return rows
  return rows.filter(index => {
    const chat = inbox.chatAt(index)
    return (picker || !!chat.archived === showArchived) &&
      (!groupsOnly || chat.group) &&
      (mode !== 'Unread' || chat.unread > 0) &&
      (mode !== 'Favorites' || chat.favorite) &&
      (!term || fold(chat.name).includes(term))
  })
})
const showsList = computed(() => !media.value && (picker || tab.value === 'Chats' || tab.value === 'Communities'))
const title = computed(() => picker ? 'New chat' : media.value ? 'Media' : archived.value ? 'Archived' : tab.value)
const rowKey = (index: number) => String(index)
const circle = { width: 43, height: 43, alignItems: 'center', justifyContent: 'center' } as const
function open(id: string) {
  void dismissKeyboard()
  inbox.markRead(id)
  if (picker) nav.replace('Chat', { id })
  else nav.push('Chat', { id })
}
function selectTab(value: string) {
  void dismissKeyboard()
  tab.value = value; filter.value = 'All'; search.value = ''; archived.value = false; media.value = false; menu.value = false
}
function showArchive() { selectTab('Chats'); archived.value = true }
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 4 }" :style="{ background: '#0b0b0b' }">
    <View :layout="{ paddingHorizontal: 16, gap: 10 }">
      <View :layout="{ height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }">
        <Pressable v-if="picker || archived || media" accessibilityLabel="Back" :layout="circle" :style="{ background: '#252525', cornerRadius: 22 }" @press="picker ? nav.back() : selectTab('Chats')"><Icon name="back" color="#ffffff" /></Pressable>
        <Pressable v-else accessibilityLabel="More options" :layout="circle" :style="{ background: '#252525', cornerRadius: 22 }" @press="menu = !menu"><Icon name="dots" color="#ffffff" /></Pressable>
        <View v-if="!picker && !archived && !media" :layout="{ flexDirection: 'row', gap: 10 }">
          <Pressable accessibilityLabel="Chat media" :layout="circle" :style="{ background: '#252525', cornerRadius: 22 }" @press="media = true; menu = false"><Icon name="camera" color="#ffffff" /></Pressable>
          <Pressable accessibilityLabel="New chat" :layout="circle" :style="{ background: '#21c362', cornerRadius: 22 }" @press="nav.push('Contacts')"><Icon name="plus" color="#08130c" :size="26" /></Pressable>
        </View>
      </View>
      <View v-if="menu" :layout="{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 12, height: 40 }" :style="{ background: '#242424', cornerRadius: 12 }">
        <Pressable accessibilityLabel="Show archived chats" @press="showArchive"><Text color="#ffffff" :fontSize="14">Archived</Text></Pressable>
        <Pressable accessibilityLabel="About this demo" @press="selectTab('You')"><Text color="#ffffff" :fontSize="14">About this demo</Text></Pressable>
      </View>
      <Text :fontSize="34" fontWeight="bold" color="#ffffff">{{ title }}</Text>
      <View v-if="showsList" :layout="{ height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 6 }" :style="{ background: '#222222', cornerRadius: 16 }">
        <Icon name="search" :size="19" color="#959595" />
        <TextInput v-model="search" :placeholder="picker ? 'Search contacts' : 'Search chats'" :layout="{ flex: 1, height: 40 }" />
        <Pressable v-if="search" accessibilityLabel="Clear search" :layout="{ width: 34, height: 38, justifyContent: 'center', alignItems: 'center' }" @press="search = ''"><Icon name="close" color="#aaaaaa" :size="16" /></Pressable>
      </View>
      <View v-if="showsList && !picker && !archived && tab === 'Chats'" :layout="{ flexDirection: 'row', gap: 6, paddingVertical: 3 }">
        <Pressable v-for="f in filters" :key="f" :accessibilityLabel="f" :layout="{ height: 33, paddingHorizontal: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 1 }" :style="{ background: f === filter ? '#103429' : '#181818', borderColor: f === filter ? '#28493c' : '#303030', cornerRadius: 17 }" @press="filter = f">
          <Text :fontSize="13" fontWeight="semibold" :color="f === filter ? '#e1f9db' : '#aaa9a9'">{{ f }}{{ f === 'Unread' && unreadCount > 99 ? ' 99+' : '' }}</Text>
        </Pressable>
      </View>
    </View>
    <Pressable v-if="showsList && !picker && !archived && tab === 'Chats' && filter === 'All' && !search" accessibilityLabel="Archived" :layout="{ height: 55, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 14 }" @press="showArchive">
      <View :layout="{ width: 54, alignItems: 'center' }"><Icon name="archive" color="#a0a0a0" :size="21" /></View>
      <Text :layout="{ flex: 1 }" fontWeight="semibold" :fontSize="16" color="#a0a0a0">Archived</Text>
      <Text :fontSize="13" color="#999999">{{ archivedCount }}</Text>
    </Pressable>
    <ListView v-if="showsList && list.length" :items="list" :itemKey="rowKey" :itemHeight="74" :contentPadding="{ bottom: picker ? safe.bottom + 10 : safe.bottom + 86 }" :layout="{ flex: 1, overflow: 'hidden' }" :style="{ background: '#0b0b0b' }">
      <template #default="{ item }"><ContactRow :chat="inbox.chatAt(item)" :picker="picker" @open="open" /></template>
    </ListView>
    <Text v-else-if="showsList" :layout="{ padding: 20 }" color="#a9a9a9">No chats found.</Text>
    <View v-else-if="media || tab === 'Updates'" :layout="{ padding: 16, gap: 10 }">
      <Text :fontSize="14" color="#aaa">{{ media ? 'Photos from chats' : 'Recent updates' }}</Text>
      <Pressable accessibilityLabel="Open trail photo" :layout="{ height: 200, overflow: 'hidden', justifyContent: 'flex-end' }" :style="{ background: '#242424', cornerRadius: 18 }" @press="open(featuredId)">
        <Image :image="photos[0]" :layout="{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }" />
        <View :layout="{ padding: 12 }" :style="{ background: '#121212b8' }"><Text fontWeight="bold" color="#fff">Saturday Hike</Text></View>
      </Pressable>
    </View>
    <View v-else-if="tab === 'You'" :layout="{ padding: 20, gap: 12 }">
      <Image :image="photos[11]" :layout="{ width: 76, height: 76, overflow: 'hidden' }" :style="{ cornerRadius: 38 }" />
      <Text :fontSize="22" fontWeight="bold" color="#fff">Riley</Text>
      <Text :fontSize="15" color="#a8a8a8">{{ formatCount(inbox.order.length) }} local chats · 10,000 messages per chat</Text>
    </View>
    <View v-else :layout="{ padding: 20, gap: 10 }"><Text :fontSize="18" fontWeight="semibold" color="#efefef">No recent calls</Text></View>
    <View v-if="!picker" :layout="{ position: 'absolute', left: 13, right: 13, bottom: Math.max(7, safe.bottom - 12), height: 62, flexDirection: 'row', padding: 4, borderWidth: 1 }" :style="{ cornerRadius: 32, background: '#272727', borderColor: '#424242' }">
      <Pressable v-for="t in tabs" :key="t.name" :accessibilityLabel="'Tab ' + t.name" :layout="{ flex: 1, gap: 2, alignItems: 'center', justifyContent: 'center' }" :style="{ cornerRadius: 27, background: tab === t.name ? '#131313' : '#272727' }" @press="selectTab(t.name)">
        <Image v-if="t.name === 'You'" :image="photos[11]" :layout="{ width: 24, height: 24, overflow: 'hidden' }" :style="{ cornerRadius: 12 }" />
        <Icon v-else :name="t.icon" color="#ffffff" :size="23" />
        <View v-if="t.name === 'Chats' && unreadCount" :layout="{ position: 'absolute', top: 0, right: 1, paddingHorizontal: 4 }" :style="{ background: '#21c362', cornerRadius: 9 }"><Text :fontSize="10" fontWeight="bold" color="#06180d">{{ unreadCount > 99 ? '99+' : unreadCount }}</Text></View>
        <Text :fontSize="10" fontWeight="semibold" :numberOfLines="1" color="#f4f4f4">{{ t.name }}</Text>
      </Pressable>
    </View>
  </View>
</template>
