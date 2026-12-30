# Bottom tabs

Use `type: 'tabs'` with a [NavigationContainer](./navigation.md). Register one screen or nested navigator per tab. The native tab bar follows the order of `screens`, and `initialRoute` sets the first selection.

```ts
const unread = ref(2)
const navigation = createRouteNavigation<Routes>({
  type: 'tabs', initialRoute: 'Library',
  groups: { collections: { lazy: true } },
  screens: {
    Library: { group: 'collections', title: 'Library', navigator: libraryStack },
    Archive: { group: 'collections', title: 'Archive', navigator: archiveStack,
      tabBarImage: archiveImage, tabBarSFSymbol: 'archivebox',
      get tabBarBadge() { return unread.value || undefined } },
  },
})
```

| Option | Behavior |
| --- | --- |
| `title` | Native tab label, defaulting to the route name. |
| `tabBarIcon` | A bundled image, native image, loader, `{ sfSymbol }` on iOS or a literal `{ materialSymbol }` with the [symbols plugin](./image.md#symbols). |
| `tabBarImage` | A bundled image, native image or loader. |
| `tabBarSFSymbol` | iOS symbol name. Supply an image alongside the symbol for Android. |
| `tabBarBadge` | A string or number. Set it to `undefined` to remove the badge. A getter can read Vue reactive state. |
| `tabBarActiveTintColor` | Selected icon and label color. |
| `tabBarInactiveTintColor` | Unselected icon and label color. iOS 26 and later keep their own unselected icon color and may ignore the label color. |
| `tabBarBackgroundColor` | Bar background. iOS 26 and later keep the system glass. |
| `tabBarActiveIndicatorColor` | Indicator behind the selected item. Android only. |
| `lazy` | Defaults to `true`. Each tab has a native item immediately. Its content mounts on first selection and stays mounted until the tab or navigator is removed. Set `false` for eager content. |

Select a tab from Vue with `navigation.navigate('Archive')`. Native selection updates the same route state. Focus and blur events follow the selected branch. Calling `navigate` for the active tab leaves its history unchanged. When a user taps the selected tab again, UIKit can pop its nested stack to the root. That native pop updates Vue state. Android retains its current detail on reselection. Switching away ends editing in the outgoing tab so returning to it preserves the scroll position and draft. Back first pops the active nested stack. At its root, the Vue `back()` action bubbles to an enclosing stack or reports `unhandled`. Native system Back at the root belongs to the enclosing host or app.

The bar takes its colors from the focused route. Put shared colors in the tree's `defaults`. Removing a color restores the platform default.

`tabPress` runs when the user presses a tab in the native bar, including the tab that is already selected. The bar has already switched by then and the route state changes right after, so the press cannot be prevented. Selecting a tab with `navigate` does not call it. Declare it on a screen, in `listeners` or in `screenListeners`, or read it from `navigation.subscribe`.

```ts
screens: {
  Library: { navigator: libraryStack, tabPress: () => { if (atTop.value) refresh() } },
}
```

Open **Named routes** in the example. Edit a note, scroll down, open a record in Archive and return to Library. **Clear badge** and **Add badge** update the same native tab item.
