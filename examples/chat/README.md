# Relay

Relay is a local messenger demo for NitroUI Vue. Its inbox contains 2,000 synthetic chats, including six archived chats. Each thread generates its 10,000-message history when opened. The inbox starts with an index of chat IDs. It creates summaries when rows bind or a filter needs them, and keeps drafts and sent messages in session memory. Single-line labels in recycled rows opt into Core Text on iOS. Eligible Android photos use hardware bitmaps. Photos ship with the app.

![Relay inbox and message history running in the iOS simulator](./preview.jpg)

[SDK 0.4 upgrade measurements on the Android emulator](../../docs/guide/performance.md#paired-release-apks-on-android-15) · [Earlier Vue upgrade on the physical POCO](../../benchmarks/relay/sdk-parity.md)

## Run a release build

Use Bun 1.4.5 and the repository’s [native toolchain setup](../../docs/guide/getting-started.md). From the repository root:

```sh
bun install --frozen-lockfile
cd examples/chat
bun run setup
bun run typecheck
bun run android --release --device <adb-serial>
# Or use an iOS simulator
bun run ios --release --device <simulator-udid>
```

To install on a physical iPhone, open the generated `ios/NitroUI.xcodeproj`, choose a signing team, and run the Release configuration. The launcher name is **Relay**. The application ID is `com.getcortexlabs.papo`.

## Record the demo

Open **Saturday Hike** and scroll through its text and photo messages. Tap the gauge in the upper right to open **Scroll performance**. **First** and **Latest** jump between the ends of the history. **Measure scrolling** samples six seconds of manual scrolling and reports the 95th percentile of JavaScript animation-frame intervals, peak mounted message bubbles, and new bubble mounts. The clock measures callback spacing. Android system frame statistics are collected separately.

## Release measurements

To compare the Vue SDK upgrade, build the two Relay Release APKs from the `v0.4.0` tag and this checkout. Prepare each host, then install the same version of `benchmarks/relay/InboxProbe.java` with `python3 benchmarks/relay/probe.py install --apps chat` before each build. The runner takes the Android serial, baseline APK, candidate APK and output file. It runs four alternating blocks and restores the candidate at the end.

```sh
python3 benchmarks/relay/compare-upgrade.py --vue-only <adb-serial> before.apk after.apk results.json
```

On the Android 15 emulator with SwiftShader, the first inbox row took 1,124 ms (4 of 8 launches) on renderer 0.4.0 and 1,175.5 ms (8 of 8 launches) on 0.5.0. Times are medians. The corrected 0.5.0 splash also cleared on 12 consecutive cold launches. [All samples, discarded attempts and APK hashes](../../benchmarks/relay/android-sdk040-emulator.json)

An earlier renderer build on a physical POCO M3 Pro 5G running Android 16 rendered the same 10,000-message group chat in three runs. Each run started at the latest message and used ten vertical drag gestures. Android’s frame statistics were reset immediately before each measurement.

| Run | Android frames | Android janky frames | Android p95 | JS interval p95 | Peak mounted bubbles |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 399 | 0 | 8 ms | 11.1 ms | 13 |
| 2 | 404 | 0 | 8 ms | 11.1 ms | 18 |
| 3 | 399 | 0 | 8 ms | 11.1 ms | 21 |

The iPhone 17 simulator running iOS 26.2 reported a 16.7 ms JS interval p95 and a peak of 10 mounted bubbles during an automated drag test. These measurements cover Relay’s local, already-open chat. They do not include networking, database loading or a run of the official WhatsApp client.
