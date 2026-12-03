# MaskedView

Put the shape in the named `mask` slot and the artwork in the default slot. Opaque pixels reveal the artwork, transparent pixels hide it and partial alpha lets the background show through. Text uses its glyphs as the shape.

```vue
<MaskedView :layout="{ width: 230, height: 96 }">
  <template #mask>
    <Text :fontSize="54" fontWeight="bold">FIELD</Text>
  </template>
  <View :layout="{ flex: 1 }" :style="{ background: '#fb8f4c' }" />
</MaskedView>
```

You can name the artwork slot explicitly with `<template #content>`. When supplied, it takes the place of the default slot.

The mask fills the host bounds when its size changes. Replace the slot reactively or leave it empty to hide the content. The mask wrapper ignores touches. Place a `Pressable` in the default slot for interactive content.

Use `NativeMaskedView` when constructing children yourself. The first native child supplies the mask, and every remaining child supplies content. Keep that first child mounted if the content must stay hidden when the mask is empty. Both components expose `MaskedViewHandle` through a Vue template ref.

Try **Alpha mask** in the [browser playground](/#playground), or open **Masks and buttons** in the native example.

In a render function you can also pass a Vue VNode as the `maskElement` prop. An explicit `#mask` slot takes precedence.
