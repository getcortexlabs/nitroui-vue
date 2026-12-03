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

Create an independent app from the [Vue starter](https://github.com/getcortexlabs/nitroui-vue/tree/main/starter). The [getting-started guide](https://github.com/getcortexlabs/nitroui-vue/blob/main/docs/guide/getting-started.md) covers SFC type checking and device selection. For the latest native demos, see the [single-file component and compiler setup](https://github.com/getcortexlabs/nitroui-vue/tree/main/example). The package uses the public NitroUI native bindings and ships TypeScript for the NitroUI bundler.

For direct SFC imports on NitroUI builds that include [bundler plugins](https://github.com/margelo/nitro-ui/pull/927), register `@getcortexlabs/nitroui-vue/bundler` in app.json. The NitroUI 0.3.0 release uses the `/compiler` entry.
