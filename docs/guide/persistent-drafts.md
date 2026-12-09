# Keep a draft across launches

The **Draft notebook** screen restores a short observation into a native text field. Edits stay in a Vue ref until the user taps **Save draft**. The app owns the MMKV instance, so leaving the screen releases the form while keeping the same store available to other screens.

## Install storage

With NitroUI 0.4.0, add MMKV to the app's direct dependencies, prepare and rebuild the native targets. The package supports iOS and 64-bit Android.

```sh
bun add --exact nitro-mmkv@0.4.0
bunx nitro-ui prepare
```

On iOS, the starter registers the generated app modules at startup. On Android, `NitroActivity` calls the package's initializer before JavaScript evaluates. If you embed Hermes in a custom Android host, run this before loading the bundle.

```kotlin
import com.margelo.nitro.storage.StorageModule

// Inside the host, before starting JavaScript
StorageModule.initialize(applicationContext)
```

## Restore, save and discard one key

Create one store in an app module with a stable ID. Every launch opens the same app-private store. MMKV operations are synchronous, so keep values small. Storage is unencrypted. Strings, numbers, booleans and `ArrayBuffer` values each have a matching getter. [Upstream storage guide](https://nitro-ui.com/docs/storage)

<<< ../../examples/field-notes/app/src/drafts.ts

`getString('observation')` returns `undefined` for a missing key. The component uses that to distinguish a new draft from a saved empty string. Saving writes the current text. Discarding removes just that key and clears the field.

<<< ../../examples/field-notes/app/src/Draft.vue

Run the [Field notes sample](https://github.com/getcortexlabs/nitroui-vue/tree/main/examples/field-notes). Save some text, terminate the app, relaunch and open the notebook. It should show **Restored draft** and the text you saved. Discard it and repeat the relaunch. The field should be empty and show **No saved draft**.
