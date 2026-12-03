<script setup lang="ts">
import { defineComponent, h, onScopeDispose, provide, reactive, ref } from '@vue/runtime-core'
import { NavigationContainer, Pressable, Text, View, createRouteNavigation, useSafeAreaInsets, type NavigationState } from '@getcortexlabs/nitroui-vue'
import RoutePage from './RoutePage.vue'
import WorkspacePage from './WorkspacePage.vue'
import WorkspaceInspector from './WorkspaceInspector.vue'
import libraryIcon from '../assets/navigation/library.png'
import archiveIcon from '../assets/navigation/archive.png'
import workspaceIcon from '../assets/navigation/workspace.png'
import { routeCounts, type DemoRoutes } from './routeTypes'
const emit = defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const locked = ref(false), status = ref('Starting'), changes = ref(0)
const counts = reactive({ archiveMounts: 0, sheetCloses: 0 })
provide(routeCounts, counts)
const badge = ref(2), collapsed = ref(false)
const placeholder = defineComponent(() => () => h(Text, { text: 'Choose an entry in Folders.' }))
let saved: NavigationState | undefined
const nav = createRouteNavigation<DemoRoutes>({
  type: 'tabs', initialRoute: 'Library', groups: { collections: { lazy: true } }, screens: {
    Library: { group: 'collections', tabBarImage: libraryIcon, tabBarSFSymbol: 'books.vertical', navigator: {
      type: 'stack', initialRoute: 'Inbox', defaults: { headerShown: true, headerTintColor: '#80421a' },
      groups: { details: { beforeRemove: () => !locked.value } },
      screens: {
        Inbox: { component: RoutePage, title: 'Field notes' },
        Note: { component: RoutePage, group: 'details', title: 'Observation' },
        EditSheet: { component: RoutePage, title: 'Note tools', presentation: 'modal',
          sheetAllowedDetents: [0.5, 1], sheetInitialDetentIndex: 0, sheetGrabberVisible: true, sheetCornerRadius: 20 },
      },
    } },
    Archive: { group: 'collections', tabBarImage: archiveIcon, tabBarSFSymbol: 'archivebox', get tabBarBadge() { return badge.value || undefined },
      navigator: { type: 'stack', initialRoute: 'ArchiveHome', screens: {
        ArchiveHome: { component: RoutePage, title: 'Saved records' }, Record: { component: RoutePage },
      } } },
    Workspace: { group: 'collections', tabBarImage: workspaceIcon, tabBarSFSymbol: 'sidebar.left', navigator: { type: 'split', initialRoute: 'Folders',
      split: { placeholder, sidebarWidth: 250, inspectorWidth: 240, minimumDetailWidth: 300,
        displayMode: 'sidebarBesideDetail', splitBehavior: 'tile', get collapsed() { return collapsed.value } },
      screens: { Folders: { component: WorkspacePage }, Entry: { component: WorkspacePage, beforeRemove: () => !locked.value,
        inspector: WorkspaceInspector, inspectorTitle: 'Entry info' } },
    } },
  },
}, { theme: { background: '#fff8ec', text: '#442b20', primary: '#af421b' } })
onScopeDispose(nav.subscribe(event => {
  if (event.type === 'state') changes.value++
  if (event.type === 'focus') status.value = event.route.name
}))
function save() { saved = nav.getState(); status.value = 'Saved' }
function restore() { if (saved) { nav.restore(saved); status.value = 'Restored' } }
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 6 }" :style="{ background: '#fff8ec' }">
    <View :layout="{ paddingHorizontal: 12, gap: 5 }">
      <Text>Route lab · {{ status }} · Changes {{ changes }}</Text>
      <Text>Archive mounts {{ counts.archiveMounts }} · Sheets closed {{ counts.sheetCloses }}</Text>
      <View :layout="{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }">
        <Pressable @press="emit('close')"><Text>Close routes</Text></Pressable>
        <Pressable @press="save"><Text>Save state</Text></Pressable>
        <Pressable @press="restore"><Text>Restore state</Text></Pressable>
        <Pressable @press="locked = !locked"><Text>{{ locked ? 'Allow back' : 'Guard note' }}</Text></Pressable>
        <Pressable @press="nav.navigate('Archive')"><Text>Select archive</Text></Pressable>
        <Pressable @press="badge = badge ? 0 : 2"><Text>{{ badge ? 'Clear badge' : 'Add badge' }}</Text></Pressable>
        <Pressable @press="collapsed = !collapsed"><Text>{{ collapsed ? 'Auto columns' : 'Single column' }}</Text></Pressable>
        <Pressable @press="nav.back()"><Text>Go back</Text></Pressable>
      </View>
    </View>
    <NavigationContainer :navigation="nav" />
  </View>
</template>
