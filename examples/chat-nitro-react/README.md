# Relay · NitroUI React

This version uses React and the official NitroUI renderer, its self-sizing List and its native stack. It shares the Relay screens with the [React Native app](../chat-react-native) and the offline data and photos with the [Vue app](../chat).

From the repository root, run `bun install --frozen-lockfile` using Bun 1.4.5. Then, from this directory:

```sh
bun run setup
bun run typecheck
bun run android --release --device <android-serial>
# Or build and run on an iOS simulator
bun run ios --release --device <simulator-udid>
```

For a physical iPhone, open the generated `ios/NitroUI.xcodeproj`, select your signing team, and run the Release configuration. Run setup again after editing the shared screens, photos or fixtures. The bundle ID is `com.getcortexlabs.relaynitro`.

[Three-way comparison and reproduction instructions](../../benchmarks/relay/README.md)
