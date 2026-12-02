# NitroUI Vue

An experimental Vue 3 renderer for [NitroUI](https://nitro-ui.com/), the native iOS and Android framework from Margelo. This is an independent community project.

The example has one text field. Type a name and the label above it updates through Vue's `v-model`.

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { View, Text, TextInput } from '@rafaelaugusto/nitroui-vue'

const name = ref('')
</script>

<template>
  <View :layout="{ padding: 28, gap: 16 }">
    <Text>{{ name ? `Hello, ${name}!` : 'Hello, Vue!' }}</Text>
    <TextInput v-model="name" placeholder="Your name" :layout="{ height: 48 }" />
  </View>
</template>
```

## Run the example

You'll need Bun and the [NitroUI development tools](https://nitro-ui.com/docs/installation) for your platform. On Android, set `ANDROID_HOME` to your SDK directory.

```sh
bun install
cd example
bun run setup
bun run start
```

Press `i` for the iOS simulator or `a` for Android. The first build compiles the native runtime. To work on the screen, run `bun run watch` in a second terminal in `example/` and edit [App.vue](example/src/App.vue).

## Renderer

[The renderer](packages/nitroui-vue/src/renderer.ts) mounts a Vue tree into a NitroUI controller. It creates a native label for `Text`, a single-line native input for `TextInput`, and a container for `View`. Layout currently accepts `width`, `height`, `padding`, `gap`, `flexGrow`, and `justifyContent`.

The example uses the local workspace package. It targets NitroUI 0.3.0, whose renderer package also installs React. The Vue integration uses its public `/hybrids` entry point.

Run `bun run typecheck` and `bun test packages` from the repository root to check the renderer.
