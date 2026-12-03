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
| `setParams(name, values, routeKey?)` | Merge values into the active named route or a specific route instance. |
| `back(navigatorKey?, count?)` | Remove screens from the selected stack or split view. |
| `getState()` / `restore(state)` | Copy or restore the tree, including nested stacks, tab selection, route keys and parameters. |

Read the live tree through the immutable `nav.state`. Use `getState()` for an independent, editable snapshot. Keep parameters JSON-serializable. Pass a saved snapshot as `{ initialState }` to restore before mounting. Restoring checks route structure, keys and tab order against the current configuration. Update or discard persisted snapshots when renaming screens.

The [stack](./navigation-stack.md), [bottom tabs](./bottom-tabs.md) and [adaptive split](./adaptive-split.md) references cover their presentation options. Use `push(name, params?, navigatorKey?)` to create a new stack or split entry and `showDetail(name, params?, navigatorKey?)` to replace a split's detail history.

## Options and events

Each navigator has `defaults`. Screens can select a named `group` from `groups` and override `title`, `headerShown` or `presentation` (`card` or `modal`). Focus and blur listeners run in default, group and screen order. Return `false` from `beforeRemove` to keep a route, for example while editing unsaved text.

`nav.subscribe(listener)` returns an unsubscribe function. Events are `ready`, `state`, `focus`, `blur` and `unhandled`. Read `isReady` on the root handle and call `isFocused(routeKey)` to check whether a route is on the focused branch. Supply `{ theme: { background, text, primary } }` or call `setTheme()` to expose reactive colors to screens. A container template ref also exposes its `navigation` handle.

For a detail-on-demand layout, set the navigator type to `split` and supply its initial screen and detail screens. **Named routes** in the example combines tabs, a stack and a split view with a removal guard and saved state. Existing apps can continue using [NavigationStack and useNavigation](/reference/navigation-stack).

The container implements this Vue route schema directly on NitroUI navigation hosts. React Navigation descriptors, React hooks, linking configuration and experimental navigator options belong to the upstream React integration. Use the options listed above when defining a Vue tree.
