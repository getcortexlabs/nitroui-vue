# My Nitro Vue app

This standalone starter uses NitroUI 0.4.0, Vue renderer 0.5.0 and Vue 3.5.46. Install Bun 1.4.5 and the platform toolchain first. For Android, set `ANDROID_HOME` and put `adb` on your path. [Platform setup](https://nitro-ui.com/docs/installation)

When working from a source checkout, create the standalone app and install the packed renderer using the repository’s getting-started guide. For a published package, install the locked versions directly.

```sh
bun install --frozen-lockfile
bun run setup
bun run typecheck
bun run start
```

Choose your app’s identifiers in `setup.ts` before the first setup. The script generates `ios/` and `android/` using the official CLI templates. Press **i** or **a** in the dev server to open the app. With multiple devices, use `bun run ios --device <simulator-udid>` or `bun run android --device <adb-serial>` in another terminal.

Type a name to update the native greeting. Edit the placeholder in `src/NameField.vue` to reload the nested component. The root remounts and the name resets. Edit the authored SFCs and use `bun run typecheck` to check template props and emitted event payloads.

The entry imports `App.vue` directly. The Vue bundler plugin is configured in `app.json`. Keep the [SDK patches](patches/README.md) with your app. Consult the SDK package docs for the native hosts and the Vue guide for components, events and binding. [Vue getting-started guide](https://github.com/getcortexlabs/nitroui-vue/blob/main/docs/guide/getting-started.md)
