# NavigationStack

Put the first screen inside `<NavigationStack>`. A descendant calls `useNavigation()` during setup. Call `navigation.present(Detail, { name })` to open a component with props or `navigation.dismiss()` to close the top screen.

```vue
<NavigationStack><Profile /></NavigationStack>
```

The stack uses the native navigation module included with the NitroUI 0.3.0 CLI host. The previous screen stays mounted while a modal is visible. A completed iOS sheet dismissal or Android system Back removes the dismissed Vue subtree. A cancelled gesture keeps it mounted. The example includes a form and a detail screen so you can type a value, dismiss the sheet and read the same value again.

## Named screens and sheets

For a typed stack, define the screens in a [NavigationContainer](./navigation.md). `push` always creates a fresh route key, including when another instance of the same screen is already on top. `back()` removes the top route. A screen's `initialParams` provide defaults that the parameters passed to `push` override.

```ts
type Routes = { Inbox: undefined; Note: { id: string }; Tools: undefined }
const nav = createRouteNavigation<Routes>({
  type: 'stack', initialRoute: 'Inbox',
  defaults: { headerShown: true, headerTintColor: '#80421a' },
  groups: { sheets: { presentation: 'modal', sheetGrabberVisible: true } },
  screens: {
    Inbox: { component: Inbox, title: 'Field notes' },
    Note: { component: Note, title: 'Observation' },
    Tools: { component: Tools, group: 'sheets', title: 'Note tools',
      sheetAllowedDetents: [0.5, 1], sheetInitialDetentIndex: 0, sheetCornerRadius: 20 },
  },
})
nav.push('Note', { id: 'coast' })
nav.push('Tools')
```

| Option | Native behavior |
| --- | --- |
| `title`, `headerShown`, `headerTintColor` | Set the native title, header visibility and title/back tint. Omit the tint for the system color. |
| `presentation` | A `card` pushes onto the stack. A `modal` opens a page sheet on iOS or a bottom sheet on Android. |
| `sheetAllowedDetents` | Fractions above zero and at most one, ordered shortest to tallest. Android supports up to three. Platform defaults are full height on iOS and half/full on Android. |
| `sheetInitialDetentIndex` | A zero-based index into the allowed heights, or `'last'` for the largest. The default is the lowest. |
| `sheetGrabberVisible`, `sheetCornerRadius` | Control the grabber and top corner radius. The native defaults hide the grabber on iOS and show it on Android. |

Navigator defaults apply first, then group options, then screen overrides. A native dismissal or a call to `back()` removes the modal route. The screen underneath keeps its component instance and input state.

## Android predictive Back

The workspace example includes these options for the next renderer release. Named stack cards use `defaultBackTransition` on Android 14 and later. Set `androidBackTransition` to `zoomBackTransition` for a wider reveal, or supply a synchronous function. The SDK calls it on the UI thread. Compute a frame from the input and keep state changes out of the callback.

```ts
import { AndroidBackSwipeEdge, type AndroidBackTransition } from '@getcortexlabs/nitroui-vue'

const slide: AndroidBackTransition = ({ progress, completion, width, swipeEdge }) => ({
  outgoing: {
    translateX: (swipeEdge === AndroidBackSwipeEdge.Left ? 1 : -1) * width * progress * 0.4,
    opacity: 1 - completion,
  },
  incoming: { opacity: 0.7 + 0.3 * progress },
})
// In your route tree: Note: { component: Note, androidBackTransition: slide }
```

`progress` tracks the swipe and returns toward zero on cancellation. `completion` advances as a confirmed gesture finishes. `width`, `height` and `touchOffsetY` are in dp. Either surface can return `scale`, `translateX`, `translateY`, `opacity` and `cornerRadius`. Omitted properties retain the original style.

Enable gesture navigation in Android system settings. The host Activity must opt in with `android:enableOnBackInvokedCallback="true"`, as the 0.3.0 starter does. On Android 14, also enable **Predictive back animations** in Developer options. Ordinary Back on earlier Android and three-button navigation still deliver the completed action.

| Focused screen | System Back behavior |
| --- | --- |
| A screen with `onAndroidBackPress`, including the root | Calls the handler on commit. The handler owns the action and may explicitly call `nav.back()`. |
| A card with a `sharedElementId` | Uses the shared-element path. A missing counterpart falls back to native navigation. |
| Another card above the root | Previews the configured transition. Cancel restores both surfaces and keeps the route. Commit removes one route, subject to its existing removal guards. |
| Root without a handler | Delegates Back to the enclosing host or system. |

Open **Photo transitions** in the example to compare Default, Zoom and Custom, toggle **Handle Back** and watch the route depth. [Shared elements](./shared-element.md) · [Upstream predictive Back](https://nitro-ui.com/docs/navigation/android-predictive-back)
