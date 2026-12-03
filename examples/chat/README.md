# Relay

Relay is a local messenger demo for NitroUI Vue. Its inbox contains 2,000 synthetic chats, including six archived chats. Each thread generates its 10,000-message history when opened. The inbox keeps only chat summaries, drafts and messages sent during the current app session. Photos ship with the app.

![Relay inbox and message history running in the iOS simulator](./preview.jpg)

[Latest Vue upgrade measurements on the physical POCO](../../benchmarks/relay/sdk-parity.md)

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

A physical POCO M3 Pro 5G running Android 16 rendered the same 10,000-message group chat in three runs. Each run started at the latest message and used ten vertical drag gestures. Android’s frame statistics were reset immediately before each measurement.

| Run | Android frames | Android janky frames | Android p95 | JS interval p95 | Peak mounted bubbles |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 399 | 0 | 8 ms | 11.1 ms | 13 |
| 2 | 404 | 0 | 8 ms | 11.1 ms | 18 |
| 3 | 399 | 0 | 8 ms | 11.1 ms | 21 |

The iPhone 17 simulator running iOS 26.2 reported a 16.7 ms JS interval p95 and a peak of 10 mounted bubbles during an automated drag test. These measurements cover Relay’s local, already-open chat. They do not include networking, database loading or a run of the official WhatsApp client.
