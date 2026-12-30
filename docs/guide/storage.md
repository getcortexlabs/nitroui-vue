# Storage with MMKV

Use a named MMKV store for small values that should survive process termination on iOS and 64-bit Android. Add the native package to the app, prepare it and rebuild each native target.

```sh
bun add --exact nitro-mmkv@0.8.0
bunx nitro-ui prepare
```

Import the optional storage entry in the screens or services that need persistence. It exposes the SDK's original class, including its complete typed API. Applications may also import it directly from `nitro-mmkv`.

```ts
import { MMKV } from '@getcortexlabs/nitroui-vue/storage'

const preferences = new MMKV({ id: 'preferences' })
preferences.set('compact', false)
const compact = preferences.getBoolean('compact') ?? true
```

| Operation | Behavior |
| --- | --- |
| `new MMKV({ id })`, `id` | Reopening a nonempty ID opens the same app-private store. Omitting it uses `mmkv.default`. |
| `new MMKV({ id, appGroup })` | Stores the data in an iOS App Group so extensions such as widgets read the same store. Android ignores the group. |
| `set(key, value)` | Writes a string, number, boolean or `ArrayBuffer` synchronously. Keys must be nonempty. |
| `getString`, `getNumber`, `getBoolean`, `getBuffer` | Read a value using the type that wrote it. A missing key returns `undefined`. Buffer reads return a copy. |
| `contains(key)`, `remove(key)` | Test for a key or delete one. Removal returns whether the key existed. |
| `getAllKeys()`, `length`, `byteSize` | Read the keys in unspecified order, their count and the storage size in bytes. |
| `clearAll()`, `trim()` | Clear the selected store or reclaim unused space after deleting values. |

Keep the store at app scope and bind the editor to a Vue ref. A Save action makes the write explicit. MMKV stores unencrypted data. The standard hosts initialize the module automatically. A custom Android host must call `StorageModule.initialize(applicationContext)` before evaluating JavaScript. [Upstream storage](https://nitro-ui.com/docs/storage)

Open **Storage and drafts** in the example app or **Draft notebook** in Field notes to save, relaunch and discard an observation. [Draft screen and source](./persistent-drafts.md)
