# Native template refs

A component ref exposes its native NitroUI instance through `handle.native`. Use Vue’s `useTemplateRef` in an SFC and pass the matching handle type. After the component mounts, its target supports the operations of the underlying control.

| Component | Handle type | Native target |
| --- | --- | --- |
| `View`, `Pressable` | `ViewHandle`, `PressableHandle` | Container view, including frame measurement and native animation |
| `Text` | `TextHandle` | Label |
| `TextInput` | `TextInputHandle` | Text input, including focus, blur and selection |
| `ScrollView` | `ScrollViewHandle` | Native scroll viewport and content |
| `Image` | `ImageHandle` | Native image view |
| `ListView`, `NavigationStack` | `ListViewHandle`, `NavigationStackHandle` | Native view operations on the list or stack |

```vue
<script setup lang="ts">
import { useTemplateRef } from '@vue/runtime-core'
import { Pressable, Text, TextInput, type TextInputHandle } from '@getcortexlabs/nitroui-vue'

const draft = useTemplateRef<TextInputHandle>('draft')
</script>

<template>
  <TextInput ref="draft" placeholder="Write a message" />
  <Pressable @press="draft?.native?.focus()"><Text>Start writing</Text></Pressable>
</template>
```

From script, read `draft.value?.native`. The template ref is null before mount and after a conditional removal. A keyed move keeps the same native object. Replacing the key creates a new instance. A saved **handle** clears its `native` property when removed. Read it at the time of use instead of caching a raw native object.

For an anchor, `getFrame()` reports coordinates within its native parent. `getFrameInWindow()` includes ancestor transforms and scrolling. Measure after layout, for example in a press handler. The **Screen and keyboard** demo lets you measure the same label before and after scrolling.
