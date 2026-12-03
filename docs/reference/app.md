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
