# Getting started

Create an independent app from the Vue starter. It uses community renderer 0.5.0, Vue runtime and compiler 3.5.46, and NitroUI CLI 0.4.0.

Use Bun 1.4.5 to install the SDK patches included with this starter.

## Before you start

| Target | Tools |
| --- | --- |
| iOS | An Apple Silicon Mac, Xcode 27 with an iOS simulator runtime, and Bun |
| Android | Bun, a JDK, Android SDK Platform 36, platform-tools and an emulator. Set `ANDROID_HOME` to the SDK directory and put `adb` on your path. The template requests NDK 29.0.14206865. |

The NitroUI installation guide covers platform setup. [Upstream installation guide](https://nitro-ui.com/docs/installation)

## Create a standalone app

From the root of this checkout, copy the starter and install the locally packed renderer. This also works before publication.

```sh
cp -R starter ../MyApp
npm pack ./packages/nitroui-vue --pack-destination ../MyApp --ignore-scripts
cd ../MyApp
bun add --exact ./getcortexlabs-nitroui-vue-0.5.0.tgz
bun run setup
bun run typecheck
bun run start
```

The starter ships its own lockfile. Its setup script calls the same iOS and Android project initializers as the official generator, then runs `nitro-ui prepare`. Choose your bundle identifier and Android application ID in `setup.ts` before first setup. Commit the generated native projects if you customize them.

Select **i** or **a** in the dev server, or use the device commands below from `MyApp/`. Type a name in the native field. The parent receives the typed `rename` event from `src/NameField.vue` and updates the greeting. Edit the field’s placeholder in that SFC to see it reload. Reloading remounts the root and resets the draft.

`bun run typecheck` uses `vue-tsc` on the authored SFCs, including their imported children's props and emits. For example, change `:name="name"` to `:name="42"` in `src/App.vue`, or call `$event.toFixed()` in the rename listener. Each reports an error on that template line. Restore the original binding after trying it.

The official `create-nitro-ui` starter includes a React entry and agent instructions for SDK package docs, native projects, migration and performance. The Vue starter supplies its own entry and SFC compiler. For platform requirements and native SDK behavior, consult the installed SDK package docs. For Vue templates, props and events, use this renderer’s [component reference](/reference/).

For a standalone release build and native revision checks, follow [Builds and upgrades](./builds-and-upgrades.md).

To connect a real service, save a draft across launches or call your own native code, try the three Field notes screens. [Hermes and networking](./runtime-and-networking.md) · [Persistent drafts](./persistent-drafts.md) · [App-owned native modules](./native-modules.md)

## Work on the example

To work on the renderer itself, clone this repository and run `bun install` at its root. In `example/`, run `bun run setup` and `bun run start`. Edit `src/screens/Greeting.vue` in the running example. NitroUI resolves child components, TypeScript and assets relative to their importing SFC. A template error reports its source location. Fixing it triggers another build in the same session.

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

If Gradle reports **SDK location not found**, set `ANDROID_HOME` in the terminal that starts the build.

## Check a change

From the repository root:

```sh
bun run typecheck
bun run test
bun run docs:dev
```

The renderer tests exercise text edits, listener cleanup, keyed reordering and reactive layout props. To check native behavior, run the screen on the target platform.

## Import a .vue file directly

The starter and workspace both configure the Vue Rolldown plugin in `app.json`. The native entry imports the root SFC and accepts the same module for hot updates.

```json
{
  "entry": "src/main.ts",
  "reactCompiler": false,
  "bundler": { "plugins": ["@getcortexlabs/nitroui-vue/bundler"] }
}
```

<<< ../../starter/src/main.ts

### Migrate an app using generated modules

1. Install renderer 0.5.0 with NitroUI 0.4.0, Vue runtime and compiler 3.5.46. Copy the starter's four Android patches and the matching `patchedDependencies` from its manifest. Install with Bun 1.4.5 and commit the updated lockfile.
2. Add the plugin configuration above. Change both the entry import and its hot-accept dependency from `./App.generated` to `./App.vue`. Update native harness tests to import their SFCs directly.
3. Remove the generated-file build and watch steps. Run `bunx nitro-ui prepare`, rebuild the hosts and start the dev server. Relative asset imports stay in the SFC that owns them. Use `vue-tsc --noEmit` to check component props and emits.

When upgrading an Android app previously built against the unpatched runtime, move the generated `.nitro/android/cxx` and `.nitro/android/runtime-build` directories aside before the first rebuild. This forces the Gradle build to compile the new native bytecode loader alongside its Kotlin binding. A stale JNI library causes an `UnsatisfiedLinkError` for `evaluateAssetNative` at startup.

Apps staying on the unpatched SDK 0.3.0 can continue to use `compileVue` and `watchVue` from `@getcortexlabs/nitroui-vue/compiler` with their existing generated entry.
