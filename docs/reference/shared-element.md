# SharedElement

The workspace example includes this API for the next renderer release.

Wrap one native child on each screen in a `SharedElement`. Give both markers the same ID, unique within each screen. On the destination card, select the ID from its route parameters. The native navigator finds the matching views when it needs them, including on the way back.

```ts
type Photos = { Gallery: undefined; Photo: { id: number } }
const nav = createRouteNavigation<Photos>({
  type: 'stack', initialRoute: 'Gallery',
  screens: {
    Gallery: { component: Gallery },
    Photo: { component: Detail, sharedElementId: params => 'photo-' + params.id },
  },
})
```

In a list row, keep the ID tied to the item key as the cell is reused:

```vue
<Pressable @press="nav.push('Photo', { id: item.id })">
  <SharedElement :id="'photo-' + item.id" :layout="{ width: 88, height: 64 }">
    <Image :image="item.image" :recyclingKey="item.key" :layout="{ width: 88, height: 64 }" />
  </SharedElement>
</Pressable>
```

The destination uses the same ID around its larger image. Size the marker and its child. A literal string also works for a fixed pair. A resolver may return `undefined` for a route without a pair.

iOS 18 and later use the UIKit zoom transition. NitroUI guards that API by OS version, leaving the normal stack transition on earlier iOS. Android matches bounds and transforms and also animates the image transform when both children are image views. A missing or recycled source cannot match another item's ID. On Android the SDK skips the shared transition if either endpoint is missing. On iOS, UIKit resolves the source and alignment rect through optional view lookups. Navigation can still finish.

Open **Photo transitions** in the workspace example. Tap a photograph in **Shared** mode, then return. **Remove thumbnail** removes the source row while its detail is visible so you can try returning without a match. **Move gallery to last photo** scrolls the original row out of the retained list before Back. [Gallery SFC](https://github.com/getcortexlabs/nitroui-vue/blob/main/example/src/screens/PhotoGallery.vue) · [Native transition behavior](https://nitro-ui.com/docs/navigation/shared-element-transitions)
