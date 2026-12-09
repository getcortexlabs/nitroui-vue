# NavigationContainer

Define screen names and parameter types once. Mount the returned navigation object with `<NavigationContainer :navigation="nav" />`. Create it in setup so each app instance owns its route state.

```ts
type Routes = {
  Library: undefined
  Settings: undefined
  Inbox: undefined
  Note: { title: string }
}

const nav = createRouteNavigation<Routes>({
  type: 'tabs', initialRoute: 'Library',
  screens: {
    Library: { navigator: {
      type: 'stack', initialRoute: 'Inbox',
      screens: { Inbox: { component: Inbox }, Note: { component: Note } },
    } },
    Settings: { component: Settings },
  },
})
nav.navigate('Note', { title: 'Coast walk' })
```

## Screen actions

A screen receives route parameters as Vue props. Inside a screen, `useRouteNavigation<Routes>()` returns the navigation handle, and `useCurrentRoute()` returns a reactive reference with the screen name, stable key and current parameters.

| Action | Behavior |
| --- | --- |
| `navigate(name, params?, navigatorKey?)` | Search the focused branch, starting at its deepest navigator. Supply a navigator key to target another branch. Tabs select an existing screen. Stacks and split views open a screen. |
| `replace(name, params?, navigatorKey?)` | Replace the top route of a stack, even its root. A split preserves its sidebar beneath a replacement detail. The replacement gets a new route key and its screen defaults plus the supplied parameters. |
| `popTo(name, params?, { merge?, target? }?)` | Return to the nearest matching route in the stack and keep its key. If the screen is configured but absent from history, replace the current route with it. |
| `popToTop(navigatorKey?)` | Remove every route above the first in the selected stack or split. |
| `setParams(name, values, routeKey?)` | Merge values into the active named route or a specific route instance. |
| `back(navigatorKey?, count?)` | Remove screens from a stack or split, or follow the focused tab navigator’s back behavior. |
| `getState()` / `restore(state)` | Copy or restore the tree, including nested stacks, tab selection, route keys and parameters. |

For `popTo`, supplied parameters replace the destination's existing parameters, with `initialParams` supplying defaults. Use `{ merge: true }` to keep existing fields and overwrite only the ones supplied. A navigator key targets a specific nested stack. An unknown screen or an inapplicable action returns `false` and emits `unhandled`. A removal guard can cancel the entire change before focus moves.

Read the live tree through the immutable `nav.state`. Use `getState()` for an independent, editable snapshot. Keep parameters JSON-serializable. Pass a saved snapshot as `{ initialState }` to restore before mounting. Restoring checks route structure, keys and tab order against the current configuration. Update or discard persisted snapshots when renaming screens.

The [stack](./navigation-stack.md), [bottom tabs](./bottom-tabs.md) and [adaptive split](./adaptive-split.md) references cover their presentation options. Use `push(name, params?, navigatorKey?)` to create a new stack or split entry and `showDetail(name, params?, navigatorKey?)` to replace a split's detail history.

## Options and events

Each navigator has `defaults`. Screens can select a named `group` from `groups` and override `title`, `headerShown` or `presentation` (`card` or `modal`). Focus and blur listeners run in default, group and screen order. Return `false` from `beforeRemove` to keep a route, for example while editing unsaved text.

`nav.subscribe(listener)` returns an unsubscribe function. Events are `ready`, `state`, `focus`, `blur` and `unhandled`. Read `isReady` on the root handle and call `isFocused(routeKey)` to check whether a route is on the focused branch. Supply `{ theme: { background, text, primary } }` or call `setTheme()` to expose reactive colors to screens. A container template ref also exposes its `navigation` handle.

For a detail-on-demand layout, set the navigator type to `split` and supply its initial screen and detail screens. **Named routes** in the example combines tabs, a stack and a split view with a removal guard and saved state. Existing apps can continue using [NavigationStack and useNavigation](/reference/navigation-stack).

### Route identity, loading and layout

Supply `getId: ({ params }) => params?.id` to identify a stack screen by its parameters. Pushing the same ID brings that route back to the top with its existing key. Tabs replace their route instance when its ID changes. A reactive `navigationKey` on a screen or group resets the affected entries when its value changes.

A screen may supply `getComponent: () => Detail` to resolve a Vue component on its first render or `render: ({ route }) => h(Detail, route.params)` to create its contents. Screen `options`, group options and navigator `defaults` accept callbacks with `route`, `theme` and `navigation`. Use a screen's `layout` or a group or navigator's `screenLayout` to wrap a screen. The most specific layout wins. A navigator's own `layout` wraps the native navigator.

A screen's `listeners` and its navigator's `screenListeners` accept `focus`, `blur`, `beforeRemove` and `state` callbacks. `navigationInChildEnabled` in the navigation constructor options enables a name lookup in background branches after the focused navigators have been searched.

### Tab Back history

| `backBehavior` | Destination |
| --- | --- |
| `firstRoute` (default) | First declared tab. |
| `initialRoute` | Configured initial tab. |
| `order` | Previous tab in declaration order. |
| `history` | Previously visited tab, with one entry per tab. |
| `fullHistory` | Previous visit, including its route parameters and repeated visits. |
| `none` | Delegate Back to the enclosing navigator. |

Tab visits are included in saved state. Snapshots created before tab history was added remain valid. A native tab icon accepts a NitroUI image or `{ sfSymbol: 'folder' }` through `tabBarIcon`. In a split, `split.onDisplayModeChange(mode)` observes changes to the actual arrangement.

A Vue navigator’s `layout` receives `state`, `navigation`, `children` and `descriptors`. Look up `descriptors[state.routes[state.index].key]` to read the focused route and its merged options. Each descriptor also exposes `navigation` and `render()` for a custom layout. Return `children` to retain the native navigator.

## Use a Vue screen with the original React navigator

For an app that needs a React Navigation plugin, import `asReactScreen` from the optional React entry. Register the returned component on the original NitroUI navigator. Its router owns actions, conditional screens, descriptors and experimental overrides. Vue renders the screen's native children. The adapter forwards new props and unmounts the Vue tree when the React screen leaves.

```tsx
import { registerApp } from 'nitro-ui-renderer'
import { NavigationContainer, createStackNavigator } from 'nitro-ui-navigation'
import { asReactScreen } from '@getcortexlabs/nitroui-vue/react'
import Inbox from './Inbox.vue'

type Routes = { Inbox: { account: string } }
const Stack = createStackNavigator<Routes>()
const InboxScreen = asReactScreen(Inbox,
  ({ route }: { route: { params: Routes['Inbox'] } }) => ({ account: route.params.account }))

function App() {
  return <NavigationContainer><Stack.Navigator>
    <Stack.Screen name="Inbox" initialParams={{ account: 'personal' }} component={InboxScreen} />
  </Stack.Navigator></NavigationContainer>
}
registerApp(App)
```

Define the adapter once outside render. Omit the mapper to forward the original screen props directly. This entry requires the SDK's matching React version. The Vue-only application entry and Relay benchmark use the Vue navigator.

Inside a wrapped Vue component, `useReactScreenProps<P>()` from the optional React entry returns a shallow readonly ref to the original screen props. For example, `useReactScreenProps<{ navigation: { goBack(): void } }>().value.navigation.goBack()` dispatches through the original navigator, including its plugins and `UNSTABLE_router`. It works from nested Vue components and also when the wrapper maps incoming props.
