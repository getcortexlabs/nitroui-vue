# Move a React Native or Expo screen to Vue

Start with one screen and a NitroUI host that can run on both of your target platforms. Move the data model and service code first. Replace rendering, events, native dependencies and navigation where the screen uses them. Existing NitroUI React apps can adopt a Vue screen inside their current navigator. [Getting started](./getting-started.md) · [React navigator integration](../reference/navigation.md#use-a-vue-screen-with-the-original-react-navigator)

| React Native or Expo code | NitroUI Vue equivalent |
| --- | --- |
| Function component, JSX, state | A Vue SFC with `<script setup>`, `ref`, `computed` and a template. Put subscriptions in lifecycle hooks and clean them up on unmount. |
| `View`, `Text`, `StyleSheet` | Import the Vue components. Put sizes, flex and padding in `layout`, paint in `style`, and font options directly on `Text`. |
| `TextInput` with `onChangeText`, touch handlers | Use `v-model` and `Pressable @press`. The viewport emits `@scroll` with `event.contentOffset` in logical units. |
| `FlatList`, `keyExtractor`, `renderItem` | Use `ListView` with `items`, a stable `itemKey` and a scoped slot. Use a typed data source for mixed or incrementally updated rows. |
| Local images, safe areas, keyboard | Import bundled assets, pass `image` to `Image`, and use `useSafeAreaInsets()` and `useKeyboardInset()` for native geometry. |
| React Navigation, Expo Router | Declare stack, tab and split screens with `createRouteNavigation`. Map file-based routes to named screens. Keep an original NitroUI React navigator when a plugin needs its router and providers. |
| AsyncStorage | Use an app-owned MMKV store and its typed synchronous methods. Migrate existing data explicitly if maintaining an installed app. |
| Expo modules, React Native bridge modules | Check the NitroUI package catalog. For an app-owned Swift, Kotlin or C++ integration, generate a Nitro module, prepare the host and rebuild it. |
| Metro and Expo Go | The NitroUI CLI bundles a native entry and the Vue plugin compiles SFCs. Run the generated iOS or Android host. Adding a native module requires a new native build. |

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { ListView, Text, TextInput, View } from '@getcortexlabs/nitroui-vue'
const query = ref('')
const contacts = [{ id: 'ana', name: 'Ana' }, { id: 'rui', name: 'Rui' }]
const key = (contact: typeof contacts[number]) => contact.id
</script>

<template>
  <View :layout="{ flex: 1, padding: 16 }">
    <TextInput v-model="query" placeholder="Find a contact" />
    <ListView :items="contacts.filter(c => c.name.includes(query))" :itemKey="key" :itemHeight="48">
      <template #default="{ item }"><Text>{{ item.name }}</Text></template>
    </ListView>
  </View>
</template>
```

Exercise the migrated screen on each target. Check keyboard dismissal, Back, safe areas, list recycling and a full application restart wherever the screen persists data. [Native tests](./native-tests.md) · [Networking](./runtime-and-networking.md) · [Storage](./storage.md) · [Native modules](./native-modules.md)
