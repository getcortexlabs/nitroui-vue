# Relay on a physical POCO M3 Pro 5G

The Vue upgrade reduces the number of new message-bubble components during a fast scroll. The original NitroUI React build still displays the first conversation sooner. Both apps show the same English inbox with 2,000 local chats, 10,000 messages in the test thread and the same offline photos.

## Release measurements

Android 16, 1080 × 2400, 90 Hz. Each build had 18 measured process-cold launches and three scroll runs. The devices and apps in this table are from one experiment. [All observations, discarded attempts and APK hashes](./android-parity-results.json)

| Metric | Vue before | Vue after | Original NitroUI React |
| --- | ---: | ---: | ---: |
| Process start to committed first chat row, median | 289.5 ms | 287 ms | 218 ms |
| Android first display, median | 340 ms | 338 ms | 154.5 ms |
| Native frame p95 for each scroll run | 8 / 8 / 8 ms | 11 / 8 / 8 ms | 8 / 8 / 8 ms |
| JS frame interval p95, median of runs | 11.1 ms | 11.1 ms | 11.1 ms |
| New bubble mounts for each scroll run | 71 / 70 / 69 | 4 / 4 / 4 | 71 / 70 / 71 |
| Android janky frames / rendered frames | 0 / 1,216 | 0 / 1,216 | 0 / 1,217 |

The probe checks the visible bounds of the first chat label, “Saturday Hike”, and records the frame commit against Android’s process start time. Android's first-display metric uses a different start and end point. Each scroll traverses older messages with ten swipes. The bubble counter records Vue or React component mounts. An existing component can display many different messages. Four attempts failed the launch or scroll checks and were retried. The raw file retains their reasons.

Vue mounted about 94% fewer bubbles. The 2.5 ms launch difference is small relative to run-to-run variation. React led the upgraded Vue build by 69 ms to the first chat.

## Static Hermes experiment

A separate six-order comparison tested compiling the Vue runtime and renderer into the native framework. Each variant had 18 process-cold launches. The first-row median was 280 ms with Vue in app bytecode and 279.5 ms with Static Hermes. The native compilation reduced app bytecode from 256,544 to 63,752 bytes and increased the ARM64 APK by about 1.1 MiB. The plugin offers this as an opt-in with `staticFramework: true`. [Framework placement measurements](./android-framework-results.json)

## Reproduce on Android

Use Bun 1.4.5 and the Android SDK from the [native build guide](../../docs/guide/builds-and-upgrades.md). Build the pre-upgrade Vue APK from commit `ba62a2a` in a separate checkout. Save the resulting APK before building the updated app. In both checkouts, prepare the native hosts and add the same Release-only frame probe before assembling the APKs.

```sh
bun install --frozen-lockfile
(cd examples/chat && bun run setup)
(cd examples/chat-nitro-react && bun run setup)
python3 benchmarks/relay/probe.py install --apps chat chat-nitro-react
(cd examples/chat && bun run android --release --build-only --abi arm64-v8a)
(cd examples/chat-nitro-react && bun run android --release --build-only --abi arm64-v8a)
```

Install the React control on the same unlocked phone. Run the comparison with the saved baseline and updated Vue APKs. The script uses all six app orders, primes each version after installation, force-stops each process before timing, and restores the updated Vue APK at the end.

```sh
adb -s "$SERIAL" install -r examples/chat-nitro-react/android/app/build/outputs/apk/release/app-release.apk
python3 benchmarks/relay/compare-upgrade.py "$SERIAL" /path/to/before.apk \
  examples/chat/android/app/build/outputs/apk/release/app-release.apk results.json
```

The comparison controls the active phone for the duration of the run. The measured React APK and both Vue APKs are identified by SHA-256 in the results. The recorded video predates this upgrade.
