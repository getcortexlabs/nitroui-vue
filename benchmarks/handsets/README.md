# Profile the standalone app on a phone

This fixture builds on the published Vue renderer 0.2.1 and NitroUI 0.3.0. It measures native layout, then runs the list workload automatically. It saves results in the app's own storage. Use a development-signed iPhone build or an arm64 Android Release build.

## Set up

From the repository root, create a fresh sibling app. Use Bun 1.3.8 and the toolchain in the [build guide](../../docs/guide/builds-and-upgrades.md).

```sh
repo="$PWD"
cd ..
bunx degit@2.8.4 'getcortexlabs/nitroui-vue/starter#v0.2.1' ListProfile
cd ListProfile
bun install --frozen-lockfile
bunx nitro-ui module ListProbe
bun add --exact nitro-ui-layout-yoga@0.3.0
cp "$repo"/benchmarks/handsets/src/* src/
cp "$repo"/example/src/assets/gallery/{earthrise.jpg,ridge.png} src/
cp "$repo/benchmarks/handsets/native/ListProbe.nitro.ts" Modules/ListProbe/src/
cp "$repo/benchmarks/handsets/native/HybridListProbe.swift" Modules/ListProbe/ios/
cp "$repo/benchmarks/handsets/native/HybridListProbe.kt" Modules/ListProbe/android/src/main/java/com/margelo/nitro/app/listprobe/
```

Set your own application ID in `setup.ts`, then generate the projects.

```sh
bun run setup
bun run typecheck
bun run compile
```

## Run and collect

On Android, set `ANDROID_HOME` and `JAVA_HOME` (JDK 21 in the recorded runs). On iOS, open `ios/NitroUI.xcodeproj`, select your development team and physical device, and use the **Release** build configuration for Run. Keep the app in the foreground until **Benchmark · done** appears.

```sh
bun run android --release --device "$ANDROID_SERIAL"
adb -s "$ANDROID_SERIAL" pull "/sdcard/Android/data/$APP_ID/files/samples.json" android-starlight.json

xcrun devicectl device copy from --device "$IPHONE_UDID" \
  --domain-type appDataContainer --domain-identifier "$IOS_BUNDLE_ID" \
  --source Documents/samples.json --destination ios-starlight.json
```

For Yoga, set `"layoutEngine": "nitro-ui-layout-yoga"` in `app.json`, run `bunx nitro-ui prepare` and rebuild both apps. Save the new captures as `android-yoga.json` and `ios-yoga.json`. To return to Starlight, remove the setting, prepare and rebuild. Each launch replaces the previous capture in the app. A finished capture has `complete: true` and 30 samples.

## Workload and units

- **Layout** measures native frames twice, changing the root width from 301 to 307 logical units through Vue. Frames are relative to the immediate parent. `small` and `large` are the label bounds in a baseline-aligned row. `viewport` and `content` give both dimensions of the scrollable area.
- **Lists** use 1,000 stable keys, 48-unit rows and a 300 × 384 viewport. Each mode runs five rounds of scroll, edit and refresh. Text runs first. Image rows add one 44 × 44 thumbnail alternating between two bundled assets. `loadedImages` counts attached list images with a native drawable or bitmap at the end of each operation.
- **Scroll** moves the native list 96 logical units per display callback, 24 steps forward followed by 24 back. **Edit** changes row 1. **Refresh** replaces all 1,000 payloads while preserving their keys. Both updates disable item animations. Five callbacks settle the viewport before each operation.
- **Timing** stores all 48 scroll intervals and eight intervals around each edit or refresh in milliseconds. `lastBindMs` times a data change through the last observed call to the Vue row renderer in that eight-frame window. The `bindings` array contains the actual row indices. A callback interval includes scheduling and is not a GPU presentation timestamp.
- **Memory and cells** record process RSS on iOS and total PSS on Android in KiB, sampled just outside the timed work. `peak` counts simultaneously mounted Vue rows, including retained cells. `hz` is the iPhone screen's reported maximum or the Android display's reported refresh rate at sampling time.

The [raw captures](../results/handsets/) include both providers. Run `python3 benchmarks/handsets/report.py` from the repository root to validate the saved samples and print per-device summaries.
