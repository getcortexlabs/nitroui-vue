# Adaptive split

A split navigator keeps its first route as the sidebar. On a compact screen, opening a detail pushes it onto a single stack. A wide window can show the sidebar, detail and an inspector together. The native layout can change while a detail is open.

```ts
const nav = createRouteNavigation<Routes>({
  type: 'split', initialRoute: 'Folders',
  split: { placeholder: ChooseEntry, sidebarWidth: 250, minimumDetailWidth: 300 },
  screens: {
    Folders: { component: Folders },
    Entry: { component: Entry, inspector: EntryInfo, inspectorTitle: 'Entry info' },
  },
})
nav.showDetail('Entry', { title: 'Harbor' })
```

`showDetail` replaces the detail history with a new route while retaining the sidebar. Use `push` to drill into a detail and `back()` to retrace those steps. A `beforeRemove` guard on any discarded detail can veto the entire replacement. On a veto, the focused route, history and inspector stay in place.

## Observe and control the layout

In a sidebar, detail, placeholder or inspector, call `useSplitView()` during setup. Read its properties in a template, a computed value or a watcher to follow native changes.

| Member | Behavior |
| --- | --- |
| `isCollapsed`, `displayMode` | Current single-stack state and the last native column arrangement. |
| `showSidebar()`, `hideSidebar()` | Change sidebar visibility when columns fit. |
| `isInspectorVisible`, `showInspector()`, `hideInspector()` | Request the focused route's inspector or close it. Native dismissal updates Vue. |

The inspector receives the focused route's parameters and `useCurrentRoute()` context. Its content gets a new instance when the focused route changes. An open inspector follows the next route with an inspector. The placeholder uses the sidebar's context.

## Split options

| Option | Behavior |
| --- | --- |
| `collapsed` | Force a single stack. Leave false to follow window size. |
| `displayMode` | Prefer `automatic`, `detailOnly`, `sidebarBesideDetail` or `sidebarOverDetail`. Android shows the sidebar beside the detail when space permits. |
| `splitBehavior`, `showsSidebarToggle` | UIKit supports `automatic`, `tile`, `overlay` and `displace`, plus the system sidebar toggle. Provide a button using the sidebar actions for Android. |
| `sidebarWidth`, `minimumSidebarWidth`, `maximumSidebarWidth` | Set preferred and limiting sidebar widths in logical units. |
| `inspectorWidth`, `minimumDetailWidth` | Size the trailing inspector and reserve room for detail. Inspector columns require iOS 26 or a sufficiently wide Android window. Compact layouts show the inspector as a sheet. |
| `placeholder` | Vue component shown in the empty detail column. |

On iPad, UIKit can extend the detail's root view beneath the floating sidebar and inspector. The example sets `contentInsetAdjustmentBehavior="never"` and adds the controller's `useSafeAreaInsets()` to all four content paddings. This keeps the detail's text between the columns after rotation.

Try the [adaptive navigation playground](/#playground) to see how `showDetail`, `push` and `back` change route history. In the native example, open **Named routes**, select Workspace, open an entry and choose **Inspect entry**. Rotate the device or resize the window with the inspector open.

In a named split navigator the first declared screen is the sidebar. Starting on a detail keeps the sidebar underneath it. Showing an open detail with the same `getId` preserves its key and nested navigation state while closing the other details. Restoring an older detail-only snapshot inserts the missing sidebar.
