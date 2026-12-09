<script setup>
import relayPoster from '../../benchmarks/relay/relay-comparison.jpg'
import sdk040Samples from '../../benchmarks/relay/android-sdk040-emulator.json?url'
import listUpdateSamples from '../../benchmarks/list-updates-results.json?url'
</script>

# Renderer performance

## List and label updates in 0.5.0

This fixture mounts a Vue list, replaces its rows 20 times with equal content, then edits one row. The in-process native adapter counts calls and descriptors. The fixture also prints local JavaScript timings in Bun 1.4.5. The counts below measure the work sent across the native boundary.

| Rows | Native snapshots, 0.4.0 → 0.5.0 | Row descriptors, 0.4.0 → 0.5.0 | JS update time, 0.4.0 → 0.5.0 |
| ---: | ---: | ---: | ---: |
| 2,000 | 22 → 2 | 44,000 → 4,000 | 10.52 → 6.22 ms |
| 10,000 | 22 → 2 | 220,000 → 20,000 | 42.36 → 24.93 ms |

The snapshot counts include the initial mount. Timing starts after the mount and ends after the edit. Each version ran in five fresh Bun processes on ARM64 macOS, alternating their order, after the emulator stopped. The table gives the median of the five per-process medians. Changing a label’s text, size and color in one Vue update also reduced its native `afterUpdate()` calls from three to one. <a :href="listUpdateSamples" download="list-updates-results.json">Per-run counts and timings</a>

Run `bun test ./benchmarks/list-updates.bench.ts` from the workspace root. For the baseline, copy that same fixture into a checkout of the 0.4.0 renderer and run it there. The handset measurements below use earlier releases.

### Paired Release APKs on Android 15

We alternated two Release APKs on a 720 × 1280 ARM64 Android 15 emulator at 60 Hz with SwiftShader, after the native builds finished. Each cold launch starts a new process. The timer stops on the first submitted frame containing “Saturday Hike” in the 2,000-chat inbox.

| Metric | Vue 0.4.0 with SDK 0.3.0 | Vue 0.5.0 with SDK 0.4.0 |
| --- | ---: | ---: |
| First chat row, median | 1,124 ms (4 of 8 launches) | 1,175.5 ms (8 of 8 launches) |
| Android frame p95 for completed scroll runs (ms) | 65 | 150 / 109 |
| JS frame interval p95 for completed scroll runs (ms) | 33.3 | 50.0 / 33.3 |
| Peak mounted bubbles per completed run | 10 | 11 / 11 |

The runner attempted two scrolls per build. It records a discard when the first frame or a required scroll observation is missing. The startup medians include successful launches only. The sample sizes and software GPU limit comparisons of startup and frame times.

An earlier candidate could leave the system splash on screen after the first chat was already present in the Android view hierarchy. The patched starter bounds its automatic wait after the root has been laid out. The final APK presented the first chat on all 12 consecutive cold launches in a separate check. <a :href="sdk040Samples" download="android-sdk040-emulator.json">Raw observations, discarded attempts and APK hashes</a>

## Relay on Android

Watch NitroUI Vue, NitroUI (React) and React Native open the same 2,000-chat inbox on a POCO M3 Pro 5G running Android 16. Each timer starts when the app process starts and stops on the first frame showing the “Saturday Hike” chat title.

<video controls playsinline preload="none" :poster="relayPoster" aria-label="Relay launch and scrolling comparison on Android" style="display: block; width: 100%; aspect-ratio: 16 / 9; background: black">
  <source src="https://pub-38b90a5d8ac141cc9de645d4e6391562.r2.dev/nitroui-vue/relay-android-comparison.mp4" type="video/mp4" />
</video>

After the launch replay, the three release builds scroll through the same 10,000-message conversation using the same sequence of swipes. [Open the MP4](https://pub-38b90a5d8ac141cc9de645d4e6391562.r2.dev/nitroui-vue/relay-android-comparison.mp4)

A later Vue renderer update reused message components when native cells changed rows. On the same POCO, the median number of new bubble mounts per scroll dropped from 70 to 4. The updated median time to the first inbox row was 287 ms across 18 cold launches, compared with 289.5 ms for the previous Vue build and 218 ms for the original NitroUI React build. The video above shows the earlier renderer. [Paired measurements, APK hashes and reproduction](https://github.com/getcortexlabs/nitroui-vue/blob/main/benchmarks/relay/sdk-parity.md)

## List scrolling and edits on physical phones

An iPhone 17 Pro (iOS 27.3) and a POCO M3 Pro 5G (Android 16, API 36) ran the same ARM64 Release workload with the published Vue renderer 0.2.1, Vue runtime 3.5.46 and NitroUI 0.3.0. The list had 1,000 keyed items, eight visible rows and two variants: text only, then text with a bundled thumbnail. The native probe confirmed eight loaded thumbnails in the image viewport on both phones.

These results use the default Starlight provider. Each phone ran five rounds per variant. Scroll times use 240 intervals per variant. Edit and refresh times measure from changing the data until the last observed Vue row binding, with five observations per column.

| Device and row content | Scroll interval median / p95 (ms) | Edit one row median (ms) | Refresh all rows median (ms) | Peak mounted rows | Process memory range (MiB) |
| --- | ---: | ---: | ---: | ---: | ---: |
| iPhone · text | 16.67 / 16.67 | 9.75 | 11.66 | 8 | 38.8–52.1 RSS |
| iPhone · image | 16.67 / 16.67 | 10.12 | 17.10 | 8 | 56.0–67.6 RSS |
| POCO · text | 11.14 / 11.17 | 5.41 | 14.04 | 11 | 54.0–82.7 PSS |
| POCO · image | 11.14 / 11.17 | 4.65 | 11.47 | 11 | 85.6–122.3 PSS |

Every edit rebound only row 1. Replacing all 1,000 payloads rebound the eight visible rows. The 48 scroll steps triggered 96 row bindings on the iPhone and 94 on the POCO each round. The iPhone reported a 120 Hz display maximum and delivered JS callbacks around 60 Hz in this app. The POCO reported 90 Hz during the run.

Both phones used more process memory in the image phase. Text ran first in the same process, so the image phase includes earlier allocations and warm caches. RSS and PSS measure different things. The scroll input moved the native list by a fixed distance each callback, which makes the workload repeatable across phones. Touch latency and GPU presentation need separate measurements. [Fixture, timing definitions and reproduction](https://github.com/getcortexlabs/nitroui-vue/tree/main/benchmarks/handsets) · [Raw samples for both providers](https://github.com/getcortexlabs/nitroui-vue/tree/main/benchmarks/results/handsets)

## Simulator and emulator baseline

The same native form ran with NitroUI's React renderer and with Vue on an iPhone 17 simulator (iOS 26.2) and a Pixel 7 emulator (Android 16, API 36). Both hosts used ARM64 Release builds, NitroUI and Nitro Hermes 0.3.0, the same layout and 20 dynamic labels. The React fixture enabled NitroUI's React Compiler. The Vue fixture used runtime-core 3.5.46.

### Startup, edits and frame time

Times are in milliseconds. Each pair gives the median and p95. There were eight process-cold launches, eight native edits and 90 display intervals per build. With eight samples, the nearest-rank p95 is the slowest observation.

| Platform | Renderer | Launch to observed label | Native edit to next frame after commit | Input command to observed label | Frame interval | Missed refresh intervals |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| iOS | React | 1061 / 2071 | 17.5 / 57.0 | 488 / 757 | 16.67 / 16.67 | 0 |
| iOS | Vue | 1078 / 1725 | 26.0 / 35.7 | 531 / 703 | 16.67 / 16.67 | 0 |
| Android | React | 883 / 1120 | 23.3 / 27.8 | 299 / 466 | 16.67 / 16.67 | 2 |
| Android | Vue | 785 / 915 | 11.7 / 17.7 | 239 / 318 | 16.67 / 16.67 | 0 |

The first and third timings include the host command, input injection where applicable, and the screenshot in which the native label first matched or changed. They are upper bounds on pixel visibility at the sampling rate. The in-app edit timer starts at the native edit callback and stops on a display callback after the updated label commits. A fixed burst changes all 20 rows once per callback. Missed refresh intervals are estimated from callback gaps with a 16.67 ms budget. The OS and its caches remained warm across app launches.

On this form, the iOS median edit reached the next display callback sooner with React, while the Android median was lower with Vue. The sample size and simulated displays limit comparisons to this workload.

## What ships

| ARM64 artifact | Vue | React |
| --- | ---: | ---: |
| Standalone Hermes bytecode, either platform | 261,348 B | 379,856 B |
| App bytecode inside each installed artifact | 125,516 B | 2,908 B |
| iOS simulator .app, uncompressed file bytes | 19,400,336 B | 20,878,640 B |
| Android release APK | 25,825,694 B | 27,344,574 B |

NitroUI also compiles framework code into its native binary. That split accounts for the small React app bytecode. The Vue production entry had zero React or react-reconciler modules in the bundle audit. Its split app and framework chunks also had none of the React markers found in the React control. Both projects install React through NitroUI's dependencies. Different app imports can change the artifact.

## Layout updates and keyed moves

Changing a layout object to a fresh object with identical values used to trigger one native solve and apply per tick. In five native trials of 30 updates each on both platforms, that count went from 30 to zero. Changing text still triggered 30 solves, as did 30 ticks that each changed width ten times. The regression tests also cover controller resize, cancelled work after unmount and native input identity.

These are median times in milliseconds for reversing keyed Vue fragments, including Vue reconciliation, native view moves and queued layout. Each size has five trials per renderer version and platform. The two versions alternated order within the same native app.

| Rows | iOS 0.1.0 | iOS updated | Android 0.1.0 | Android updated |
| ---: | ---: | ---: | ---: | ---: |
| 50 | 1.83 | 1.86 | 1.76 | 1.88 |
| 250 | 11.06 | 9.29 | 8.24 | 6.37 |
| 1,000 | 105.31 | 73.56 | 102.06 | 52.48 |

At 1,000 rows the original lookup copied 3,002,000 sibling references into 1,000 temporary arrays in the instrumented host trace. The updated lookup scans for the next native view in place. Both versions still perform 1,000 native insert-before operations. Even after this change, the median full reversal exceeded a 60 Hz frame budget on both platforms. The raw traces also cover prepend, remove and reinsert.

## Cell recycling

The demo supplies 1,000 keyed items at 48 logical units per row. A six-second sampling window covered ten swipes. The final visible rows differed from the initial rows on both platforms.

| Platform | Mounted before / peak / after | Memory before / after | Frame interval median / p95 |
| --- | ---: | ---: | ---: |
| iOS | 16 / 16 / 16 | 276,688 / 285,632 KiB RSS | 16.67 / 16.67 ms |
| Android | 17 / 19 / 19 | 54,816 / 64,748 KiB PSS | 16.67 / 16.67 ms |

These memory readings cover the entire process at two points in a single session. The mounted-row counter covers Vue rows in the viewport and reuse pool. Scrolling, prepending, reversing, editing a reused row and removing an item were exercised in the native demo.

[Reproduction instructions and raw samples](https://github.com/getcortexlabs/nitroui-vue/tree/main/benchmarks)
