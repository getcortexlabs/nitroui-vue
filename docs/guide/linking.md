# Links

Each window receives its own links. Read the launch links from the scene during setup and subscribe to later ones with `useOpenURL`.

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Text, useOpenURL, useWindowScene } from '@getcortexlabs/nitroui-vue'

const url = ref(useWindowScene().initialURLs[0])
useOpenURL(next => { url.value = next })
</script>

<template><Text>{{ url ?? 'Home' }}</Text></template>
```

`initialURLs` holds every link received before the root was created and stays the same afterwards. It is empty for a normal launch. Subscribe in a component that stays mounted, such as the app root, because `useOpenURL` stops listening with its component. The listener also runs when the same link is opened twice.

`registerApp` provides the scene. A custom root passes it to `mount(component, controller, scene)`. A Vue screen inside the original React navigator reads the scene of its React root.

## Register your links

On iOS, add your scheme to `CFBundleURLTypes` in `Info.plist`. Universal links also need the Associated Domains entitlement and an `apple-app-site-association` file on your domain.

On Android, add an intent filter with `android.intent.action.VIEW`, the `DEFAULT` and `BROWSABLE` categories and your scheme or host to the Activity. Set `android:launchMode="singleTask"` so a link reaches the running Activity.

## Open another app or the settings

Since SDK 0.5, `Linking` lives in its own package. Replace imports from `nitro-ui-core`, then rebuild both native targets.

```sh
bun add --exact nitro-links@0.8.0
bunx nitro-ui prepare
```

```ts
import { Linking } from 'nitro-links'

await Linking.openURL('https://nitro-ui.com')
await Linking.openSettings()
```

`openURL` rejects when no app can open the link, so call it directly for web links. Use `canOpenURL` to decide what to show, such as a button for another app. It returns `false` for anything the app has not declared: custom schemes go in `LSApplicationQueriesSchemes` on iOS. Android 11 and later need every scheme in the manifest, `https` included:

```xml
<queries>
  <intent>
    <action android:name="android.intent.action.VIEW" />
    <data android:scheme="https" />
  </intent>
</queries>
```

[Upstream linking guide](https://nitro-ui.com/docs/linking)
