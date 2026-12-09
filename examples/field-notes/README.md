# Field notes

Run three Vue screens in a standalone NitroUI app. **Live observations** talks to a local HTTP and WebSocket service, **Draft notebook** keeps an edit across app launches, and **Native label** calls Swift or Kotlin.

## Create the app

Start in the root of this repository. The commands create a sibling directory named `FieldNotes` using the starter in this checkout and the matching local renderer package. The module generator supplies the native scaffolding, and `app/` contains the files specific to this example.

```sh
sample_dir="$PWD/examples/field-notes"
cp -R starter ../FieldNotes
npm pack ./packages/nitroui-vue --pack-destination ../FieldNotes --ignore-scripts
cd ../FieldNotes
bun add --exact ./getcortexlabs-nitroui-vue-0.5.0.tgz
bunx nitro-ui module FieldLabel
bun add --exact nitro-networking@0.4.0 nitro-mmkv@0.4.0
cp -R "$sample_dir/app/." .
```

Choose an unused application ID in `setup.ts` before the first build. Then prepare the native projects and check the Vue files.

```sh
bun run setup
bun run typecheck
mkdir -p android/app/src/release
cp -R "$sample_dir/android-release/." android/app/src/release/
```

## Run on a simulator or emulator

From the root of the repository, start the service and keep it running.

```sh
bun examples/field-notes/server.ts
```

The iOS Simulator can reach the service at `127.0.0.1:47831`. The sample's Android Release manifest allows HTTP to `127.0.0.1` for this local service. Forward the same port from your selected emulator. In the standalone app directory, build for the target you want.

```sh
xcrun simctl list devices available
bun run ios --device <simulator-udid> --release
```

```sh
adb devices
adb -s <adb-serial> reverse tcp:47831 tcp:47831
bun run android --device <adb-serial> --release
```

## Try the screens

| Screen | What to try |
| --- | --- |
| Live observations | Open the screen and wait for **North ridge observation** and a station update. Try the HTTP 503, refresh, then start a slow request and cancel it. Start another slow request and go back before eight seconds elapse. With one client, the service reports zero live connections. Reopen to fetch again and receive fresh updates. To see a transport error, stop the service and refresh. |
| Draft notebook | Type a note, select **Save draft**, terminate the app and relaunch it. Reopen the notebook to read the same text. Select **Discard draft**, terminate and relaunch again, and check that the field is empty. |
| Native label | Enter a title and select **Make native label**. The native implementation prefixes your title with **Swift ·** on iOS or **Kotlin ·** on Android. |

For the package contracts and how the screens work, see [Hermes and networking](../../docs/guide/runtime-and-networking.md), [persistent drafts](../../docs/guide/persistent-drafts.md) and [app-owned native modules](../../docs/guide/native-modules.md).
