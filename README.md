<p align="center">
  <img src="docs/public/nitroui-vue.svg" width="72" height="72" alt="" />
</p>

<h1 align="center">NitroUI Vue</h1>

<p align="center"><strong>Build native iOS and Android apps with Vue 3.</strong></p>

<p align="center">
  <a href="https://nitroui-vue.getcortexlabs.com/">Documentation</a> ·
  <a href="#start-an-app">Quick start</a> ·
  <a href="docs/reference/components.md">Component reference</a> ·
  <a href="#explore-the-example-app">Example app</a> ·
  <a href="https://www.npmjs.com/package/@getcortexlabs/nitroui-vue">npm</a>
</p>

NitroUI Vue is a community renderer for [NitroUI](https://nitro-ui.com/). Write screens as Vue single-file components with TypeScript, slots and reactive state. Vue handles component updates. NitroUI creates the native views, lays them out and presents them in an iOS or Android window.

## Android performance comparison

Watch the same Relay chat app launch and scroll through a 10,000-message conversation in **NitroUI Vue**, **NitroUI (React)** and **React Native**. All three recordings use release builds on the same POCO M3 Pro 5G running Android 16.

The timer runs from process creation until the first “Saturday Hike” title appears in the inbox. The scrolling sequence then repeats the same swipes in each app.

[![Relay running side by side in NitroUI Vue, NitroUI (React) and React Native on Android](benchmarks/relay/relay-comparison.jpg)](https://pub-38b90a5d8ac141cc9de645d4e6391562.r2.dev/nitroui-vue/relay-android-comparison.mp4)

[Watch the side-by-side video (MP4)](https://pub-38b90a5d8ac141cc9de645d4e6391562.r2.dev/nitroui-vue/relay-android-comparison.mp4)

## A native text field in Vue

<p align="center">
  <img src="docs/public/example-ios.png" width="184" alt="iOS Simulator showing Hello, Rafa! above the native keyboard" />
  <img src="docs/public/example-android.png" width="180" alt="Android emulator showing the same greeting with its keyboard open" />
</p>

Type a name and the label updates on each keystroke. The field binds to a Vue ref through `v-model`. The `layout` prop controls how NitroUI arranges the two native views.

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Text, TextInput, View } from '@getcortexlabs/nitroui-vue'

const name = ref('')
</script>

<template>
  <View :layout="{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 16 }">
    <Text :fontSize="30">{{ name ? `Hello, ${name}!` : 'Hello, Vue!' }}</Text>
    <TextInput v-model="name" placeholder="Your name" :layout="{ height: 48 }" />
  </View>
</template>
```

## Start an app

From the root of this checkout, create a standalone app with the local renderer package.

The starter in this checkout pairs NitroUI Vue **0.5.0** with NitroUI **0.4.0** and Vue **3.5.46**. Use **Bun 1.4.5** to install its SDK patches. For iOS, set up Xcode and a simulator on an Apple Silicon Mac. For Android, install the JDK and Android SDK, set `ANDROID_HOME` and put `adb` on your path. [Platform requirements](docs/guide/getting-started.md#before-you-start)

```sh
cp -R starter ../MyApp
npm pack ./packages/nitroui-vue --pack-destination ../MyApp --ignore-scripts
cd ../MyApp
bun add --exact ./getcortexlabs-nitroui-vue-0.5.0.tgz
# To use your own app identifiers, edit setup.ts before the next step.
bun run setup
bun run start
```

Press **i** for iOS or **a** for Android. Type a name in the starter, then edit the placeholder in `src/NameField.vue` and save. The dev server reloads the component and the greeting resets. Run `bun run typecheck` to check props and emitted events in your templates.

Already have a NitroUI app? The bundler guide includes the dependencies, SDK patches and `app.json` configuration for importing `.vue` files directly. [Add Vue to an existing app](docs/guide/getting-started.md#import-a-vue-file-directly)

## Explore the example app

The example runs against the renderer in this checkout. From the repository root, run the following commands, then press **i** or **a**.

```sh
bun install
cd example
bun run setup
bun run start
```

| Open this screen | Try it on a device |
| --- | --- |
| **Photo transitions** | Open a thumbnail, then go back to the gallery. Try finishing and cancelling a predictive Back gesture on a supported Android device. [Shared elements](docs/reference/shared-element.md) |
| **Named routes** | Switch tabs and return to the screen you left open. Explore the sidebar, detail and inspector in the adaptive workspace. [Navigation](docs/reference/navigation.md) |
| **Mixed list** | Edit a row and scroll through the thumbnails to see how native cells are reused for different items. [ListView](docs/reference/list-view.md) |
| **Gestures and motion** | Move the drag card sideways, double-tap the counter or hold the preview to animate it. [Gestures and animation](docs/reference/motion.md) |
| **Liquid Glass** | Compare the glass controls on iOS 26 or later with their fallback on Android and earlier iOS versions. [Liquid Glass](docs/reference/liquid-glass.md) |

For an example that talks to a service, **Field notes** includes a live HTTP and WebSocket feed, a draft saved across launches with MMKV and a Vue screen that calls Swift or Kotlin. [Run Field notes](examples/field-notes/README.md)

## How many rows stay mounted?

In the **1,000-item** list benchmark, eight rows fit in the viewport. Peak mounted rows were **8 on iPhone 17 Pro** and **11 on POCO M3 Pro 5G**, for both text-only rows and rows with thumbnails. Editing one item rebound only that row on both phones.

Those measurements used ARM64 Release builds of **NitroUI Vue 0.2.1** with NitroUI 0.3.0 and the Starlight layout engine. The report includes scroll callback intervals, memory measurements and the fixture for reproducing the run. [Performance report](docs/guide/performance.md) · [Physical-device fixture](benchmarks/handsets/README.md)

## Working on the renderer

The host uses Vue’s `createRenderer` and NitroUI’s native bindings. When Vue moves a keyed child, the host updates both its native view order and its position in the layout tree. Use `registerApp(App)` to create an app per window scene, or `mount(App, controller)` to embed Vue in an existing controller. [Renderer internals](docs/guide/renderer.md) · [Windows and controllers](docs/reference/app.md)

- Wrap a custom native view for use in Vue templates. [Native view registration](docs/reference/native-view.md)
- Mount a Vue component in the native harness and run it on iOS or Android. [Native component tests](docs/guide/native-tests.md)
- Build an app with embedded bytecode or upgrade its generated native projects. [Builds and upgrades](docs/guide/builds-and-upgrades.md)

From the repository root, run `bun run typecheck` and `bun run test` to check the renderer. Use `bun run docs:dev` to browse the documentation and playground locally, or `bun run docs:build` to build the site.
