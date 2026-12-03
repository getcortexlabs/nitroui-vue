# Getting started

Create an independent app from the Vue starter. It uses community renderer 0.2.1, Vue runtime and compiler 3.5.46, and NitroUI CLI 0.3.0.

## Before you start

| Target | Tools |
| --- | --- |
| iOS | An Apple Silicon Mac, Xcode 27 with an iOS simulator runtime, and Bun |
| Android | Bun, a JDK, Android SDK Platform 36, platform-tools and an emulator. Set `ANDROID_HOME` to the SDK directory and put `adb` on your path. The template requests NDK 29.0.14206865. |

The NitroUI installation guide covers platform setup. [Upstream installation guide](https://nitro-ui.com/docs/installation)

## Create a standalone app

From a directory where you keep projects, run:

```sh
bunx degit@2.8.4 getcortexlabs/nitroui-vue/starter MyApp
cd MyApp
bun install --frozen-lockfile
bun run setup
bun run typecheck
bun run start
```

The starter ships its own lockfile. Its setup script calls the same iOS and Android project initializers as the official generator, then runs `nitro-ui prepare`. Choose your bundle identifier and Android application ID in `setup.ts` before first setup. Commit the generated native projects if you customize them.

When upgrading an existing app from renderer 0.2.0, install 0.2.1, run `bunx nitro-ui prepare` from the app directory and rebuild each native target. This registers the native accessibility module used by labelled `Pressable` buttons.

Select **i** or **a** in the dev server, or use the device commands below from `MyApp/`. In another terminal in the same directory, run `bun run watch`. Type a name in the native field. The parent receives the typed `rename` event from `src/NameField.vue` and updates the greeting. Edit the field’s placeholder in that SFC to see it reload. Reloading remounts the root and resets the draft.

`bun run typecheck` uses `vue-tsc` on the authored SFCs, including their imported children's props and emits. For example, change `:name="name"` to `:name="42"` in `src/App.vue`, or call `$event.toFixed()` in the rename listener. Each reports an error on that template line. Restore the original binding after trying it.

The official `create-nitro-ui` starter includes a React entry and agent instructions for SDK package docs, native projects, migration and performance. The Vue starter supplies its own entry and SFC compiler. For platform requirements and native SDK behavior, consult the installed SDK package docs. For Vue templates, props and events, use this renderer’s [component reference](/reference/).

For a standalone release build and native revision checks, follow [Builds and upgrades](./builds-and-upgrades.md).

To connect a real service, save a draft across launches or call your own native code, try the three Field notes screens. [Hermes and networking](./runtime-and-networking.md) · [Persistent drafts](./persistent-drafts.md) · [App-owned native modules](./native-modules.md)

## Work on the example

To work on the renderer itself, clone this repository and run `bun install` at its root. In `example/`, run `bun run setup` and `bun run start`. In another terminal from the repository root, run:

```sh
cd example
bun run watch
```

Edit a component under `example/src/`, such as `screens/Greeting.vue`. The Bun compiler resolves relative imports, including nested Vue components and TypeScript, and writes `App.generated.ts` for the NitroUI bundler. Invalid templates report the source file and keep the last successful output. The next valid edit rebuilds it. The example accepts the generated module in its development entry and remounts the root component when it changes. Local state resets. For a single compilation, use `bun run compile`.

## Choose a device

From your standalone app directory or `example/`, with the dev server running, you can build and launch on a particular destination.

::: code-group

```sh [iOS]
xcrun simctl list devices available
bun run ios --device <simulator-udid>
```

```sh [Android]
adb devices
bun run android --device <adb-serial>
```

:::

If Gradle reports **SDK location not found**, set `ANDROID_HOME` in the terminal that starts the build. If the application reports a missing generated module, run `bun run compile` in the app directory.

## Check a change

From the repository root:

```sh
bun run typecheck
bun run test
bun run docs:dev
```

The renderer tests exercise text edits, listener cleanup, keyed reordering and reactive layout props. To check native behavior, run the screen on the target platform.

### Use the compiler in your own app

The compiler ships with `@getcortexlabs/nitroui-vue` starting in 0.2.0. Install the renderer and a matching Vue compiler in your NitroUI 0.3.0 app.

```sh
bun add @getcortexlabs/nitroui-vue@0.2.1 @vue/runtime-core@3.5.46
bun add -d @vue/compiler-sfc@3.5.46
```

In a build script, call `compileVue(entry, output)` from `@getcortexlabs/nitroui-vue/compiler`, or call `watchVue(entry, output, sourceDirectory)` to watch the source directory recursively. The native entry imports the generated module. To reload on save, accept that module in the development entry as shown below. Native styling uses layout props.

<<< ../../example/src/main.ts

## Import a .vue file directly

Renderer 0.2.1 includes a Rolldown plugin. Use it with a NitroUI CLI, bundler and harness revision that includes [upstream plugin support](https://github.com/margelo/nitro-ui/pull/927). On NitroUI 0.3.0, use the compiler instructions above.

Add the plugin to your existing `app.json`:

```json
{
  "entry": "src/main.ts",
  "reactCompiler": false,
  "bundler": { "plugins": ["@getcortexlabs/nitroui-vue/bundler"] }
}
```

Import the component from your TypeScript entry:

```ts
import { registerApp } from '@getcortexlabs/nitroui-vue'
import App from './App.vue'

registerApp(App)
```

If the app uses plain `tsc`, add an ambient module declaration in its source directory so TypeScript recognizes SFC imports. Vue-aware editor tooling can infer individual component props.

```ts
declare module '*.vue' {
  import type { DefineComponent } from '@vue/runtime-core'
  const component: DefineComponent
  export default component
}
```

The plugin compiles each SFC in place. Relative child components, TypeScript modules and bundled images or fonts resolve from the original file. NitroUI handles native resources during the platform build. Start the normal dev server and save a nested SFC to rebuild it. For an explicit hot-update boundary, use the registration pattern in the example’s `src/main.ts` and change **both** references to `./App.generated` to `./App.vue`. Editing a child template or script then remounts the root component and resets its local state. An invalid template reports the component and source location. Correct it and the screen updates in the same session. Native CSS is expressed with typed layout and style props.
