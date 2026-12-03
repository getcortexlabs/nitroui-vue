# Define a native view

`defineNativeView` turns a Nitro view factory into an importable Vue component. Use it in a library when your Swift and Kotlin module already provides a view. Each mounted component owns one native instance. Two libraries can use the same display name and export independent components.

This example wraps the SDK's native label. It can go in a regular TypeScript module.

```ts
import { defineNativeView } from '@getcortexlabs/nitroui-vue'
import { Label } from 'nitro-ui-renderer/hybrids'

export const Caption = defineNativeView({
  name: 'Caption',
  create: () => new Label(),
  props: {
    title: { type: String, required: true },
    size: { type: Number, default: 16 },
  },
  setters: {
    title: (label, title) => { label.text = title },
    size: (label, size) => { label.fontSize = size },
  },
})
```

Import `Caption` in an SFC and use `<Caption title="Inbox" :size="20" />`. Changing the title updates the existing label. Removing `size` passes its declared default to the setter. Optional props without a default can become `undefined`. For object-valued custom props, supply a new object to trigger the setter.

The factory supplies layout, shared style, interaction and gesture props. Setters for changed custom props run together before the renderer commits the update. Native containers accept their children through the default slot. Use a leaf view such as a label without child elements.

A template ref exposes `native` while mounted. For the example above, use `useTemplateRef<NativeHandle<Label>>('caption')`. For your own module, the factory can construct its generated hybrid class instead. [Native template refs](./native-refs.md) · [Create a native module](../guide/native-modules.md)

## Extend a shared view prop

A native module can augment `ViewPropsExtension` and install a setter before mounting an app. The setter receives the native view, the new value and its previous value. Removing the prop passes `undefined`.

```ts
import { viewPropsSetters } from '@getcortexlabs/nitroui-vue'

declare module '@getcortexlabs/nitroui-vue' {
  interface ViewPropsExtension { dimmed?: boolean }
}
viewPropsSetters.dimmed = (view, dimmed) => { view.opacity = dimmed ? 0.5 : 1 }
```
