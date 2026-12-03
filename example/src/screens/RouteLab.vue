<script setup lang="ts">
import { onScopeDispose, ref } from '@vue/runtime-core'
import { NavigationContainer, Pressable, Text, View, createRouteNavigation, useSafeAreaInsets, type NavigationState } from '@getcortexlabs/nitroui-vue'
import RoutePage from './RoutePage.vue'
import type { DemoRoutes } from './routeTypes'
const emit = defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const locked = ref(false), status = ref('Starting'), changes = ref(0)
let saved: NavigationState | undefined
const nav = createRouteNavigation<DemoRoutes>({
  type: 'tabs', initialRoute: 'Library', screens: {
    Library: { navigator: { type: 'stack', initialRoute: 'Inbox', defaults: { headerShown: true },
      groups: { details: { beforeRemove: () => !locked.value } },
      screens: { Inbox: { component: RoutePage, title: 'Field notes' }, Note: { component: RoutePage, group: 'details' } } } },
    Workspace: { navigator: { type: 'split', initialRoute: 'Folders',
      screens: { Folders: { component: RoutePage }, Entry: { component: RoutePage } } } },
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
      <View :layout="{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }">
        <Pressable @press="emit('close')"><Text>Close routes</Text></Pressable>
        <Pressable @press="save"><Text>Save state</Text></Pressable>
        <Pressable @press="restore"><Text>Restore state</Text></Pressable>
        <Pressable @press="locked = !locked"><Text>{{ locked ? 'Allow back' : 'Guard note' }}</Text></Pressable>
        <Pressable @press="nav.back()"><Text>Go back</Text></Pressable>
      </View>
    </View>
    <NavigationContainer :navigation="nav" />
  </View>
</template>
