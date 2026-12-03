# Getting started

In an existing NitroUI 0.3.0 app, install the renderer and Vue runtime:

```sh
bun add @getcortexlabs/nitroui-vue @vue/runtime-core@3.5.46
```

To try a single-file component, follow the example below. It uses the renderer from this repository and includes the compiler setup for `App.vue`.

## Before you start

| Target | Tools |
| --- | --- |
| iOS | An Apple Silicon Mac, Xcode 27 with an iOS simulator runtime, and Bun |
| Android | Bun, a JDK, Android SDK Platform 36, platform-tools and an emulator. Set `ANDROID_HOME` to the SDK directory and put `adb` on your path. The template requests NDK 29.0.14206865. |

The NitroUI installation guide covers platform setup. [Upstream installation guide](https://nitro-ui.com/docs/installation)

## Open your first window

```sh
git clone https://github.com/getcortexlabs/nitroui-vue.git
cd nitroui-vue
bun install
cd example
bun run setup
bun run start
```

`setup` creates the sample's `ios/` and `android/` projects from NitroUI's templates and links their native dependencies. You can run it again after reinstalling dependencies. The first native build also compiles Hermes.

Press **i** for an iOS simulator or **a** for Android in the dev server. Type your name into the field. The label should change from **Hello, Vue!** to your greeting with every edit.

## Work on the example

Leave the dev server running. In another terminal, from the repository root, run:

```sh
cd example
bun run watch
```

Edit a component under `example/src/`, such as `screens/Greeting.vue`. The Bun compiler resolves relative imports, including nested Vue components and TypeScript, and writes `App.generated.ts` for the NitroUI bundler. Invalid templates report the source file and keep the last successful output. The next valid edit rebuilds it. The example accepts the generated module in its development entry and remounts the root component when it changes. Local state resets. For a single compilation, use `bun run compile`.

## Choose a device

From `example/`, with the dev server running, you can build and launch on a particular destination.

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

If Gradle reports **SDK location not found**, set `ANDROID_HOME` in the terminal that starts the build. If the application reports a missing generated module, run `bun run compile` in `example/`.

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
bun add @getcortexlabs/nitroui-vue@^0.2.0 @vue/runtime-core@3.5.46
bun add -d @vue/compiler-sfc@3.5.46
```

In a build script, call `compileVue(entry, output)` from `@getcortexlabs/nitroui-vue/compiler`, or call `watchVue(entry, output, sourceDirectory)` to watch the source directory recursively. The native entry imports the generated module. To reload on save, accept that module in the development entry as shown below. Native styling uses layout props.

<<< ../../example/src/main.ts

## Import a .vue file directly

The workspace also includes a Rolldown plugin. Use this path with a NitroUI CLI, bundler and harness revision that includes [upstream plugin support](https://github.com/margelo/nitro-ui/pull/927). The published NitroUI 0.3.0 predates that hook. For that release use the compiler instructions above. The new plugin is available from this checkout.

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
