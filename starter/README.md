# My Nitro Vue app

This standalone starter uses NitroUI 0.3.0, the published Vue renderer 0.2.1 and Vue 3.5.46. Install Bun and the platform toolchain first. For Android, set `ANDROID_HOME` and put `adb` on your path. [Platform setup](https://nitro-ui.com/docs/installation)

```sh
bun install --frozen-lockfile
bun run setup
bun run typecheck
bun run start
```

Choose your app’s identifiers in `setup.ts` before the first setup. The script generates `ios/` and `android/` using the official CLI templates. Press **i** or **a** in the dev server to open the app. With multiple devices, use `bun run ios --device <simulator-udid>` or `bun run android --device <adb-serial>` in another terminal.

Run `bun run watch` in a second terminal. Type a name to update the native greeting. Edit the placeholder in `src/NameField.vue` to reload the nested component. The root remounts and the name resets. Edit the authored SFCs and use `bun run typecheck` to check template props and emitted event payloads.

The Vue entry and compiler live in `src/main.ts` and `compile.ts`. Consult the SDK package docs for the native hosts and the Vue guide for components, events and binding. [Vue getting-started guide](https://github.com/getcortexlabs/nitroui-vue/blob/main/docs/guide/getting-started.md)
