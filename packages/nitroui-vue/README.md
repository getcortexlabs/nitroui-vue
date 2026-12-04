# NitroUI Vue

A community Vue 3 renderer for NitroUI. Build native iOS and Android screens with Vue components, scrollable content, recycled lists and a native navigation stack.

## Install

In a NitroUI 0.3.0 app:

```sh
bun add @getcortexlabs/nitroui-vue @vue/runtime-core@3.5.46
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

The [0.4.0 starter](https://github.com/getcortexlabs/nitroui-vue/tree/v0.4.0/starter) imports Vue single-file components directly in the dev server, release builds and native harness. Install with Bun 1.4.5 to apply the included SDK patches. For device selection and migration from a generated entry, see the [getting-started guide](https://github.com/getcortexlabs/nitroui-vue/blob/v0.4.0/docs/guide/getting-started.md).

Version 0.4.0 reuses Vue row components when a native list cell is rebound. Use the optional `@getcortexlabs/nitroui-vue/react` entry to mount a Vue screen inside an existing NitroUI React navigator. [ListView](https://github.com/getcortexlabs/nitroui-vue/blob/v0.4.0/docs/reference/list-view.md) · [Navigation](https://github.com/getcortexlabs/nitroui-vue/blob/v0.4.0/docs/reference/navigation.md)
