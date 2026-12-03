<img src="docs/public/nitroui-vue.svg" width="72" height="72" alt="" />

# NitroUI Vue

A community Vue 3 renderer for [NitroUI](https://nitro-ui.com/). Write a screen in a Vue single-file component and mount it into a native iOS or Android window.

This example binds a native `TextInput` to a Vue ref. Typing a name updates the label above it.

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { View, Text, TextInput } from '@getcortexlabs/nitroui-vue'

const name = ref('')
</script>

<template>
  <View :layout="{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 16 }">
    <Text :fontSize="30">{{ name ? `Hello, ${name}!` : 'Hello, Vue!' }}</Text>
    <TextInput v-model="name" placeholder="Your name" :layout="{ height: 48 }" />
  </View>
</template>
```

## Install

In a NitroUI 0.3.0 app, add the renderer and Vue runtime:

```sh
bun add @getcortexlabs/nitroui-vue @vue/runtime-core@3.5.46
```

For an independent app, copy the starter and run it with the published renderer:

```sh
bunx degit@2.8.4 getcortexlabs/nitroui-vue/starter MyApp
cd MyApp
bun install --frozen-lockfile
bun run setup
bun run typecheck
bun run start
```

In another terminal in `MyApp/`, run `bun run watch` to reload edits to nested Vue components. The [getting-started guide](docs/guide/getting-started.md) includes device selection and SFC type checking.

## Run the workspace example

Start from a clone of this repository. The example resolves `@getcortexlabs/nitroui-vue` from the local workspace. You'll need Bun and the platform tools for NitroUI 0.3.0. On Android, set `ANDROID_HOME` to your SDK directory. [NitroUI installation guide](https://nitro-ui.com/docs/installation)

```sh
bun install
cd example
bun run setup
bun run start
```

Press **i** for an iOS simulator or **a** for Android. The first native build compiles Hermes. Open a second terminal in `example/` and run `bun run watch` while editing [App.vue](example/src/App.vue).

Typing `Rafa` produced **Hello, Rafa!** on both an iPhone 17 simulator (iOS 26.2, Release) and a Pixel 7 emulator (Android API 36, Debug).

<img src="docs/public/example-ios.png" width="168" alt="iOS simulator with the updated greeting and keyboard" /> <img src="docs/public/example-android.png" width="164" alt="Android emulator with the same greeting and keyboard" />

## What you can use

The standalone starter pins renderer 0.2.1 and includes the APIs below.

| API | What it does |
| --- | --- |
| `View` | Groups native children with flex layout, transforms, gradients and shadows. |
| `Text` | Renders slot text or a text prop with native typography, truncation and imported TTF/OTF faces. |
| `TextInput` | Single-line or multiline editing with `v-model`, initial text, selection notifications and synchronous edit decisions. |
| `registerApp(App)` | Creates a Vue app for each native window scene. |
| `mount(App, controller)` | Mounts into an existing NitroUI controller and returns a Vue app you can unmount. |
| `Pressable` | Use a native tap recognizer or supply an accessible button label for screen reader and keyboard activation. |
| `ScrollView` | Scroll Vue children with independent content layout, indicators and platform inset controls. |
| `MaskedView` | Reveal content through the alpha of a reactive mask slot. |
| `NavigationContainer` | Push named cards and sheets, preserve a stack per tab and arrange a sidebar, detail and inspector. Save or restore the route tree. |
| `Image` | Draw native images and asynchronous loaders with resize modes, tint and ordered drop shadows. |
| `ListView`, `NavigationStack` | Recycle typed rows from arrays or a caller-owned data source, and present Vue screens. |

Open **List viewport** to center a gallery item or refresh a measured inbox. **Gestures and motion** demonstrates a horizontal drag, double tap and cancellable press animation. Open **Images and scroll** for the release gallery, or **Mixed list** to inspect row identities while editing and recycling thumbnails. Open **Typography and editing** to resize a bundled two-line title, edit a multiline draft or try a six-character code. Open **Layout and paint** in the example to try percentage widths, wrapping, gradients and shadows. The [layout and style reference](docs/reference/layout.md) lists the supported properties. The [bundler setup](docs/guide/getting-started.md#import-a-vue-file-directly) covers direct SFC imports on plugin-capable NitroUI revisions and the compiler path for NitroUI 0.3.0.

The renderer uses Vue’s `createRenderer` with NitroUI’s public `/hybrids` bindings. It keeps the native view order and layout tree in sync when Vue moves or removes children. NitroUI 0.3.0 includes React as a dependency of its native renderer package.

Measure a control through a [native template ref](docs/reference/native-refs.md), or open **Screen and keyboard** to try controller size, safe area, appearance and keyboard overlap in the root and in a sheet. [Screen context](docs/reference/app.md#screen-context)

The workspace example also includes **Photo transitions**. Open a thumbnail to try a shared-element zoom, or choose an Android Back preset to compare finishing and cancelling a gesture. [Shared elements](docs/reference/shared-element.md) · [Android predictive Back](docs/reference/navigation-stack.md#android-predictive-back)

## Documentation

Run `bun run docs:dev` from the repository root to open the VitePress site. Explore the API index by topic, or try adaptive navigation, alpha masks, layout, text, images and motion in the playground.

- [Getting started](docs/guide/getting-started.md) covers the toolchain, build and dev server.
- [Field notes](examples/field-notes/README.md) runs a live HTTP and WebSocket feed, an MMKV draft and a Swift or Kotlin module in a standalone app with the published renderer.
- [Component references](docs/reference/components.md), [masked views](docs/reference/masked-view.md) and [named navigation](docs/reference/navigation.md) describe the Vue APIs.
- [App lifecycle](docs/reference/app.md) covers windows, controllers and unmounting.
- The development branch includes [custom native views](docs/reference/native-view.md), [Liquid Glass](docs/reference/liquid-glass.md) and [native Vue component tests](docs/guide/native-tests.md).
- [Builds and upgrades](docs/guide/builds-and-upgrades.md) covers offline release builds and native project migrations.
- [Performance](docs/guide/performance.md) profiles 1,000-row lists on a physical iPhone and Android phone and includes the Vue/React simulator baseline.
- [Layout engines](docs/guide/layout-engines.md) shows how to switch between Starlight and Yoga and compares their native frames on both phones.
- [How rendering works](docs/guide/renderer.md) follows a Vue update into the native tree.

## Working on the renderer

```sh
bun run typecheck
bun run test
bun run docs:build
```

The host implementation is in [renderer.ts](packages/nitroui-vue/src/renderer.ts). The [example app](example/src/App.vue) uses the nested Vue files, native screen stack, scrollable forms, taps and recycled lists introduced in 0.2.0. See the [component reference](docs/reference/components.md) and [navigation API](docs/reference/app.md).

To publish a version, update `packages/nitroui-vue/package.json` and publish a GitHub Release with the matching tag (for example, `v0.1.0`). GitHub Actions runs the typecheck and tests, then publishes the renderer to npm. Stable releases use `latest` and prereleases use `next`.
