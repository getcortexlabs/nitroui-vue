# Build and upgrade a Vue app

The standalone starter builds an iOS simulator app and an Android APK from the renderer package. The app owns its Xcode and Gradle projects, including bundle identifiers, entitlements, signing and version numbers. Commit those projects after the initial setup. NitroUI regenerates the links and build inputs under `.nitro/`.

## Build from this checkout

Run from the repository root to use the same package contents that will be published to npm.

```sh
cp -R starter ../MyApp
npm pack ./packages/nitroui-vue --pack-destination ../MyApp --ignore-scripts
cd ../MyApp
bun add --exact ./getcortexlabs-nitroui-vue-0.6.0.tgz
bun run setup
bun run typecheck
```

The starter pins Bun **1.4.5**, renderer **0.6.0**, Vue runtime and SFC compiler **3.5.46**, and NitroUI CLI, core, renderer, layout and runtime **0.8.0**. The renderer peers on the SDK's exact `nitro-core@1.0.0-alpha.nightly.137.gd4793c40b8b8`. Keep the native packages aligned when upgrading. For Android, the build below used JDK 21, Android SDK 36 and NDK 29.0.14206865. [Platform setup](./getting-started.md#before-you-start)

Both configurations start at `src/main.ts`, the `entry` in `app.json`. The starter sets `reactCompiler` to `false`. The Vue Rolldown plugin compiles SFCs directly for the CLI, Xcode and Gradle. The starter includes four Android patches covering build inputs, startup and list rendering for the pinned SDK.

| Configuration | What the host loads |
| --- | --- |
| Debug | The entry enables hot updates under `__DEV__`. Run `bun run start` while editing an SFC. |
| Release | The entry registers the compiled Vue component. The iOS app embeds `main.hbc`. The Android APK embeds Hermes bytecode in `assets/main.js`. The SDK also compiles its static framework segment. Both apps launch without a dev server. |

With an iOS simulator selected and an ARM64 Android target, build without launching:

```sh
bun run ios --build-only --release --device <simulator-udid>
bun run android --build-only --release --abi arm64-v8a
```

Install the resulting artifacts and launch them directly with the dev server stopped:

```sh
xcrun simctl install <simulator-udid> .nitro/build/Build/Products/Release-iphonesimulator/NitroUI.app
xcrun simctl launch <simulator-udid> com.example.mynitrovueapp

adb -s <serial> install -r android/app/build/outputs/apk/release/app-release.apk
adb -s <serial> shell am start -n com.example.mynitrovueapp/.MainActivity
```

These identifiers belong to the starter. Substitute the IDs from your native projects after renaming the app. The Android template signs its sample Release APK with its debug key. Configure your own release signing before distribution. The iOS CLI commands above build for the simulator. Use your app's signing team and an archive for device distribution.

Import images and fonts as modules from Vue or TypeScript. The SFC compiler forwards those imports to the NitroUI bundler. The platform build generates the iOS image catalog and Android drawable resources and packages supported font assets. Keep each asset in the import graph and rebuild after changing it. [Image reference](../reference/image.md) · [Font reference](../reference/text.md) · [Reproducible bundle audit](https://github.com/getcortexlabs/nitroui-vue/tree/main/benchmarks)

To check that the installed build contains your edit, change the empty greeting in `src/App.vue` from **Hello, Vue!** to **Hello from Release!**. Repeat the build, install and launch commands. On an iOS 26.2 simulator and Android API 36 emulator, both installed apps showed the new greeting and both packaged bytecode hashes changed.

## Android cold starts

The 0.3.0 starter stores `assets/main.js` uncompressed so the Android runtime can read Hermes bytecode directly from the APK. On a physical POCO M3 Pro 5G running Android 16, both Release APKs contained the same 161,948 bytes of bytecode (SHA-256 `f5055cc8110de95fae7b6b008467b45db759f1e8633cf1504cac88f0973be751`). Both builds used the SFC plugin. The optimized build also included the upstream bytecode and splash patches.

| ARM64 build | APK compression | Six cold launches in ms | Median |
| --- | --- | --- | --- |
| Control | Deflate | 197, 205, 197, 197, 206, 187 | 197 ms |
| Patched | Stored | 173, 197, 211, 200, 198, 195 | 197.5 ms |

The comparison alternated installation order across six pairs, force-stopped the app before every launch and recorded Android's `am start -W` TotalTime. The first Vue greeting and text field appeared on every launch. The difference between medians was smaller than the variation between runs.

## Keep the launch screen until Vue is ready

The stock starter uses `registerApp(App)` and reveals its greeting automatically. If your first screen depends on local data, create the window yourself and release the splash when Vue has mounted the content you want to show. For example, a root component can emit `ready` from its mounted hook after rendering the first usable screen.

```ts
import { defineComponent, h } from '@vue/runtime-core'
import { Application, ViewController, Window } from 'nitro-ui-renderer/hybrids'
import { mount } from '@getcortexlabs/nitroui-vue'
import App from './App.vue'

Application.registerRoot(scene => {
  const controller = new ViewController()
  const window = new Window(scene, controller)
  window.showSplashScreen('LaunchScreen')
  const root = defineComponent(() => () =>
    h(App, { onReady: () => window.hideSplashScreen() }))
  mount(root, controller)
  return window
})
```

On iOS, bundle a `LaunchScreen.storyboard` with an initial view controller or pass the name of your own storyboard. Android uses the activity's launch theme and ignores the resource name. The patched Android starter waits for the root layout and gives pending child layout one extra frame. A recycling list can keep requesting layout while the inbox is already ready to draw. An explicit `showSplashScreen` call before mounting keeps the splash visible until the app calls `hideSplashScreen`. Give offline and error screens a path to emit `ready` as well.

## Upgrade the SDK

Update the compatible SDK packages and renderer in the app, run `bun install`, then ask the installed CLI which native projects need migration:

```sh
bunx nitro-ui upgrade
bunx nitro-ui upgrade --json
```

On a fresh host at template revision 2 the CLI reports:

```text
ios: current (revision 2/2).
android: current (revision 2/2).
```

The baselines are `ios/nitro-ui.json` and `android/nitro-ui.json`. For a pending platform the JSON lists its adopted revision, required revision and local migration files. Apply those files in order to the app-owned project, preserving your signing, targets and custom native code. After applying the migration, record completion for that platform:

```sh
bunx nitro-ui upgrade --complete --platform android
bunx nitro-ui upgrade
bunx nitro-ui prepare
```

Use `--platform ios` for an iOS migration. The completion flag updates the revision marker. The project edits come from the migration instructions. Rebuild and reopen both Release apps to check the integration. [Upstream builds and upgrades](https://nitro-ui.com/docs/builds)


## Upgrade from renderer 0.5.0

Renderer 0.6.0 moves from SDK 0.4.0 to 0.8.0. Update every NitroUI package together, replace the starter patches as described below and rebuild both native targets.

| Change | What to do |
| --- | --- |
| `Linking` left `nitro-ui-core` | Add `nitro-links` and import it from there. [Links](./linking.md) |
| `scaleZ` was removed from `style` | Delete it. It had no visible effect. |
| `createListDataSource` was removed from `nitro-ui-renderer` | Use `new ListDataSource(config)` in React code. The Vue package keeps both. |
| A long press continues outside the view on Android | Check `gesture.location(view)` in `Ended` before running a button's action. |
| A `Text` with `gestureRecognizers` receives touches on iOS by default | Remove an `isUserInteractionEnabled` that only enabled them. Set it to `false` to keep the gestures off. |
| `tabPress` is a new navigation event | Handle or ignore it where `navigation.subscribe` checks every event type. |
| Uncaught component errors reach `reportError` | Crash reporting now sees them. Set `app.config.errorHandler` to change that. |

Existing Android apps can add `android:windowSoftInputMode="adjustResize"` to the main activity. New apps have it, and it keeps a screen without a scroll view in place when the keyboard opens. Release builds also write a source map for the app's bytecode. [Release source maps](https://nitro-ui.com/docs/builds#release-source-maps)

Home screen widgets work next to a Vue app. They are TSX files compiled by `nitro-ui-widgets`, which runs neither React nor Vue, so there is no SFC form. [Upstream widgets guide](https://github.com/margelo/nitro-ui/blob/v0.8.0/packages/nitro-ui-widgets/README.md)

## Adopt the current starter patches in an existing host

Remove the entries of the previous SDK version from `patchedDependencies` and copy the four 0.8.0 entries and matching files from this starter. Install with Bun 1.4.5, check the template revisions, run `nitro-ui prepare` and rebuild the native hosts. The local patches cover incremental bundles of Vue components, the first Android navigation screen, initial list and splash layout, and runtime preloading. Apps using MMKV retain native initializer order. [NitroUI release](https://github.com/margelo/nitro-ui/releases/tag/v0.8.0)

New iOS hosts include the ProMotion setting. For an existing iPhone target, add the following entry to the top-level dictionary of its Info.plist and rebuild. iOS chooses the active refresh rate according to the device and system conditions.

```xml
<key>CADisableMinimumFrameDurationOnPhone</key>
<true/>
```

The Vue bundler plugin supports `["@getcortexlabs/nitroui-vue/bundler", { "optionsApi": false }]` in `bundler.plugins` for apps whose components all use the Composition API. The default includes the Options API. Production builds compile single-file components with Vue's production settings.

To compile the Vue runtime and renderer into the native Static Hermes framework, pass `"staticFramework": true` alongside the plugin options and rebuild both native targets. The default keeps Vue in application bytecode. The two choices affect app bytecode size, native binary size and launch time differently.

## Compatibility with the React SDK

The workspace builds against the public 0.8.0 SDK packages. The starter applies its local Android changes on top of that release. [Upstream release notes](https://github.com/margelo/nitro-ui/releases/tag/v0.8.0)

The workspace typecheck fails when the renderer or navigation package exports a runtime value without a Vue counterpart. It also compares the original public prop names for views, text, inputs, masks, images, scroll views and their content, lists, layout, styles, refresh controls, list data sources and stack, tab and split screen options against their Vue equivalents. Native harness tests exercise mounting, updates and cleanup on Android and iOS. Vue uses slots for children, template handles for native refs and composables for lifecycle subscriptions. Apps using React Navigation plugins or experimental router overrides can mount Vue screens under the original navigator through the [optional React adapter](../reference/navigation.md#use-a-vue-screen-with-the-original-react-navigator).
