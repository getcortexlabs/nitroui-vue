# App lifecycle

## registerApp(component)

Call `registerApp` once from the application's JavaScript entry. Each native window scene receives a new controller and a separate Vue app instance.

```ts
import { registerApp } from '@getcortexlabs/nitroui-vue'
import App from './App.generated'

registerApp(App)
```

## mount(component, controller)

Use `mount` when your host already owns the NitroUI controller. The function returns the mounted Vue app. Hold onto it for the lifetime of that screen, then call `unmount()` when the screen is disposed.

```ts
import { mount } from '@getcortexlabs/nitroui-vue'
import type { ViewController } from 'nitro-ui-renderer/hybrids'
import Profile from './App.generated'

export function attachProfile(controller: ViewController) {
  const app = mount(Profile, controller)
  return () => app.unmount()
}
```

Unmounting detaches the native subtree and releases the input and controller listeners.

## Present a screen

Put the first screen inside `<NavigationStack>`. A descendant calls `useNavigation()` during setup. Call `navigation.present(Detail, { name })` to open a component with props or `navigation.dismiss()` to close the top screen.

```vue
<NavigationStack><Profile /></NavigationStack>
```

The stack uses the native navigation module included with the NitroUI 0.3.0 CLI host. The previous screen stays mounted while a modal is visible. A completed iOS sheet dismissal or Android system Back removes the dismissed Vue subtree. A cancelled gesture keeps it mounted. The example includes a form and a detail screen so you can type a value, dismiss the sheet and read the same value again.

## Screen context

Call these composables during component setup. Each reactive value belongs to the nearest native view controller. A presented screen can have a different size, safe area and keyboard overlap from the screen beneath it. A recycled list row inherits its parent screen’s context.

| API | Return value |
| --- | --- |
| `useViewController()` | The native controller hosting this subtree |
| `useViewControllerSize()` | Readonly ref with the current width and height in logical units |
| `useSafeAreaInsets()` | Readonly ref with top, right, bottom and left insets in logical units |
| `useKeyboardInset()` | Readonly ref with the additional overlap of the docked software keyboard below the safe area |
| `useColorScheme()` | Readonly ref containing the app’s effective `'light'` or `'dark'` appearance |

The renderer establishes the controller in `mount`. A custom host that embeds children inside a different native controller can call `provideViewController(controller)` in its own setup. Descendants then read that controller. Observers read initial values during setup and release their subscriptions with the Vue scope.

`setColorScheme('light' | 'dark' | 'auto')` applies an app-wide override for the process. Choose `'auto'` to follow the system again. The iOS SDK reads appearance from an existing window. `registerApp` creates the window before mounting Vue. Embedded hosts using `mount` should also create their window first.

## Keep a composer above the keyboard

Add the bottom safe area and the keyboard overlap once to a container that covers the controller. For a floating or detached keyboard, the SDK can report zero docked overlap. Vue templates unwrap the refs automatically.

```vue
<script setup lang="ts">
import {
  dismissKeyboard, Pressable, Text, TextInput, useSafeAreaInsets, useKeyboardInset, View,
} from '@getcortexlabs/nitroui-vue'

const safe = useSafeAreaInsets()
const keyboard = useKeyboardInset()
</script>

<template>
  <View :layout="{ flex: 1, justifyContent: 'flex-end', paddingBottom: safe.bottom + keyboard }">
    <TextInput placeholder="Message" :layout="{ height: 44 }" />
    <Pressable @press="dismissKeyboard()"><Text>Done</Text></Pressable>
  </View>
</template>
```

`await dismissKeyboard()` requests dismissal from the SDK and resolves when its window finishes dismissing or already has a hidden keyboard. The default clears focus and animates. Pass `{ keepFocus: true }` to keep the input focused, or `{ animated: false }` to request immediate dismissal. Android 10 and earlier use the system animation.

An Android navigation sheet has its own dialog window. Expand the sheet to reach the composer. Material resizes the screen above the keyboard, so its height can decrease while the additional keyboard inset stays at zero. In SDK 0.3.0 the global dismiss command targets the activity window. Inside a sheet, call `field.value?.native?.blur()` on a `TextInputHandle` to hide the keyboard and release focus. Android’s system Back hides it while preserving focus. On iOS the sheet supports both options on `dismissKeyboard`.

Open **Screen and keyboard** in the native example to compare the root and sheet, change appearance, focus the input and inspect the live insets. To explore the recorded measurements in a browser, select **Screen insets** in the [playground](/#playground).
