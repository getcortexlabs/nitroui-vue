# Native renderer benchmarks

Run from the repository root on macOS with Bun 1.3.8, Xcode, an iOS simulator, an ARM64 Android emulator, Android SDK 36 and JDK 17. The capture script uses Python with Pillow, Facebook idb for iOS and adb for Android. The checked-in data used Xcode 27.2 and the display callback cadence was 60 Hz on both targets.

## Build and measure

Prepare the example with `bun install` and `(cd example && bun run setup && bun run compile)`. Pick a simulator UDID and an Android serial. Set `ANDROID_HOME` and `JAVA_HOME` for the local Android installation. Choose a new output directory for each comparison. The build script temporarily selects each fixture in `example/app.json` and restores the original configuration at the end.

```sh
export OUT="$(mktemp -d)"
python3 benchmarks/build.py "$OUT" --simulator "$IOS_UDID"
python3 benchmarks/device.py ios "$IOS_UDID" "$OUT" "$OUT/results"
python3 benchmarks/device.py android "$ANDROID_SERIAL" "$OUT" "$OUT/results"
bun benchmarks/bundle.ts "$OUT/audit"
python3 benchmarks/artifacts.py "$OUT/audit/bundles.json" "$OUT" "$OUT/results/bundles.json"
```

If idb uses a separate companion, pass `--idb /path/to/idb --companion localhost:PORT`. Both fixtures render the same form. The first edit starts the frame workload. Eight launches force-stop the app between samples. The device driver compares captured native label pixels and logs the app's edit-to-frame measurements. Results use ordinary median and nearest-rank p95. The estimated missed-refresh count sums `max(0, round(interval / frameBudget) - 1)`.

## Profile native updates

The keyed fixture includes the original renderer source from the 0.1.0 tag and the current renderer in one app. Build from a clone with that tag.

```sh
mkdir -p example/.nitro/perf-baseline
git archive v0.1.0 packages/nitroui-vue/src | tar -x -C example/.nitro/perf-baseline
python3 benchmarks/build.py "$OUT" --simulator "$IOS_UDID" --variants keyed demo
python3 benchmarks/traces.py ios "$IOS_UDID" keyed "$OUT" "$OUT/results"
python3 benchmarks/traces.py android "$ANDROID_SERIAL" keyed "$OUT" "$OUT/results"
RENDERER_SOURCE=example/.nitro/perf-baseline/packages/nitroui-vue/src RESULTS="$OUT/results/host-v0.1.0.json" bun benchmarks/host.ts
RESULTS="$OUT/results/host-current.json" bun benchmarks/host.ts
```

The native trials time updates through the Vue flush and native layout. The host-only fixture uses test doubles to count specific native calls and temporary sibling-array copies. Its wall-clock time is a JS-host diagnostic.

For recycling, run the trace script with `list` in place of `keyed`, open **1,000 rows** and tap **Measure scroll**. Perform seven forward and three backward swipes. The app records 360 display intervals and the peak live row count. The stored runs additionally read iOS process RSS with `ps -o rss=` and Android TOTAL PSS with `adb shell dumpsys meminfo com.example.nitrouivue` before and after scrolling.

[Measurements and interpretation](../docs/guide/performance.md) · [Raw results](results)

For native list measurements on physical phones and the Starlight/Yoga layout comparison, run the [handset fixture](handsets/README.md).
