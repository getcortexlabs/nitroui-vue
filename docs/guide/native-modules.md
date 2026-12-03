# Call Swift and Kotlin from Vue

The **Native label** screen passes an observation title to an app-owned module called `FieldLabel`. Swift returns a label such as **Swift · North ridge**. Kotlin returns **Kotlin · North ridge**. Both implement the same TypeScript method.

## Generate the module

From the standalone Vue starter with its dependencies installed, run:

```sh
bunx nitro-ui module FieldLabel
```

The generator creates `Modules/FieldLabel/` and adds the private `app-fieldlabel` workspace dependency to the app. Keep the package manifest, `nitro.json`, platform build files and generated project structure. Edit the spec and both native implementations under that module.

::: code-group

<<< ../../examples/field-notes/app/Modules/FieldLabel/src/FieldLabel.nitro.ts [TypeScript]

<<< ../../examples/field-notes/app/Modules/FieldLabel/ios/HybridFieldLabel.swift [Swift]

<<< ../../examples/field-notes/app/Modules/FieldLabel/android/src/main/java/com/margelo/nitro/app/fieldlabel/HybridFieldLabel.kt [Kotlin]

:::

## Prepare and register

Run `bun run setup` on the starter's first build. After changing the spec, run `bunx nitro-ui prepare` from the app directory to regenerate the TypeScript bindings and native interfaces. Update both implementations to match and rebuild the native app. Changes to a Swift or Kotlin method body also need a native build. An edit to the Vue caller alone uses the starter's usual SFC compile or watch command.

On iOS, preparation links the module through the generated `NitroUIApp` package. The starter calls `nitroUIRegisterAppModules()` at startup. On Android, the generated native registration makes the class available to Hermes. A formatter needs no Android context. For a module that must initialize a service before JavaScript starts, implement `NitroActivityInitializer` and set `nitroUI.android.activityInitializer` in the **module's** package manifest to the Kotlin object's fully qualified name. Prepare and rebuild so `NitroActivity` can call it. MMKV is a working example. [Storage initialization](./persistent-drafts.md#install-storage) · [Upstream native module guide](https://nitro-ui.com/docs/native-modules)

## Call it from an SFC

The component imports the generated constructor from the app's workspace package. Pressing the button sends the current input to native code and displays the returned string.

<<< ../../examples/field-notes/app/src/NativeLabel.vue

The [Field notes sample](https://github.com/getcortexlabs/nitroui-vue/tree/main/examples/field-notes) includes the overlay for a fresh starter and commands to build both platforms.
