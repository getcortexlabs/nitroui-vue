# Build and upgrade a Vue app

The standalone starter builds an iOS simulator app and an Android APK from the renderer on npm. The app owns its Xcode and Gradle projects, including bundle identifiers, entitlements, signing and version numbers. Commit those projects after the initial setup. NitroUI regenerates the links and build inputs under `.nitro/`.

## Build from the published starter

```sh
bunx degit@2.8.4 getcortexlabs/nitroui-vue/starter#v0.2.1 MyApp
cd MyApp
bun install --frozen-lockfile
bun run setup
bun run typecheck
```

The starter pins renderer **0.2.1**, Vue runtime and SFC compiler **3.5.46**, and NitroUI CLI, core, renderer, layout and runtime **0.3.0**. The renderer peers on the SDK's exact `nitro-core@1.0.0-alpha.nightly.137.gd4793c40b8b8`. Keep the native packages aligned when upgrading. For Android, the build below used JDK 21, Android SDK 36 and NDK 29.0.14206865. [Platform setup](./getting-started.md#before-you-start)

Both configurations start at `src/main.ts`, the `entry` in `app.json`. The starter sets `reactCompiler` to `false`. Its `ios` and `android` scripts compile the Vue files into `src/App.generated.ts` before calling the native CLI. Run `bun run compile` yourself before building directly in Xcode or Gradle.

| Configuration | What the host loads |
| --- | --- |
| Debug | The entry enables hot updates under `__DEV__`. Run `bun run start` and, in another terminal, `bun run watch` while editing an SFC. |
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

## Upgrade the SDK

Update the compatible SDK packages and renderer in the app, run `bun install`, then ask the installed CLI which native projects need migration:

```sh
bunx nitro-ui upgrade
bunx nitro-ui upgrade --json
```

On a fresh 0.3.0 starter the CLI reports:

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
