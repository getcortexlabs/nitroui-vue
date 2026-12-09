# NitroUI Vue

A community Vue 3 renderer for NitroUI. Build native iOS and Android screens with Vue components, scrollable content, recycled lists and a native navigation stack.

## Install

Renderer 0.5.0 targets NitroUI 0.4.0. For installs from a registry containing this version, use the matching package.

```sh
bun add @getcortexlabs/nitroui-vue@0.5.0 @vue/runtime-core@3.5.46
```

## Mount a screen

```ts
import { defineComponent, h, ref } from '@vue/runtime-core'
import { registerApp, Text, TextInput, View } from '@getcortexlabs/nitroui-vue'

const App = defineComponent(() => {
  const name = ref('')
  return () => h(View, { layout: { padding: 24, gap: 12 } }, () => [
    h(Text, null, () => name.value ? `Hello, ${name.value}!` : 'Hello, Vue!'),
    h(TextInput, {
      placeholder: 'Your name',
      modelValue: name.value,
      'onUpdate:modelValue': (value: string) => { name.value = value },
    }),
  ])
})

registerApp(App)
```

The matching starter compiles single-file components in development, Release and native tests. From a source checkout, pack this package locally and install the archive in the standalone app. [Getting started](https://github.com/getcortexlabs/nitroui-vue/blob/main/docs/guide/getting-started.md)

Version 0.5.0 adds SDK 0.4 scroll events, Core Text labels, Android image and shadow options, original list data source subscriptions and split route identity. Use the optional `/storage` entry with `nitro-mmkv@0.4.0` for persistence. Use `/react` for Vue screens in a NitroUI React navigator. [Upstream release](https://github.com/margelo/nitro-ui/releases/tag/v0.4.0)
