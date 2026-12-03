# Components

Import these components from `@getcortexlabs/nitroui-vue`. In the example this name resolves to the package in the workspace.

## View

`View` creates a native container. Its default slot accepts child components. Use a [layout object](/reference/layout) to set spacing and dimensions.

```vue
<View :layout="{ padding: 20, gap: 8 }">
  <Text>Account</Text>
  <TextInput v-model="name" placeholder="Your name" />
</View>
```

## Text

`Text` creates a native label. Its default slot accepts strings and interpolations. Place text inside this component and keep nested native views inside a `View`.

| Prop | Type | Behavior |
| --- | --- | --- |
| `fontSize` | `number` | Positive font size. Defaults to 17. |
| `layout` | `Layout` | Sets the label's layout. |

```vue
<Text :fontSize="24">Hello, {{ name }}!</Text>
```

## TextInput

`TextInput` creates a single-line editable field. Programmatic updates call the native setter. Native edits emit the full current string.

| Prop or event | Type | Behavior |
| --- | --- | --- |
| `modelValue` | `string` | Current text. Removing the value clears the field. |
| `update:modelValue` | `(value: string) => void` | Emitted on native edits. Use with `v-model`. |
| `placeholder` | `string` | Hint shown while the field is empty. |
| `layout` | `Layout` | Sets the input's dimensions and spacing. |

These two forms bind the same field:

```vue
<TextInput v-model="name" />
<TextInput :modelValue="name" @update:modelValue="name = $event" />
```

## Pressable

Wrap content in a `Pressable` and listen for `press`. A native tap recognizer emits once when the gesture completes. Dragging to scroll cancels the tap. Set `disabled` to turn off recognition. The current native binding provides touch interaction. It has no button role, keyboard activation or screen reader activation action.

```vue
<Pressable :disabled="saving" @press="save"><Text>Save</Text></Pressable>
```

## ScrollView

A `ScrollView` owns a native scroll view and its content container. Give it available space in a parent with a bounded height, or set an explicit height. Add Vue children directly to its default slot.

```vue
<ScrollView :layout="{ height: 320 }">
  <Text v-for="name in names" :key="name">{{ name }}</Text>
</ScrollView>
```

## ListView

Use a `ListView` when the native cell pool should follow the viewport. Supply an array, an `itemKey` function returning a unique string, and a default slot receiving `item` and `index`. An optional `itemHeight` gives each row a fixed height in logical units. Keep persistent editing state in the data, since a cell can later display another item.

```vue
<ListView :items="contacts" :itemKey="contact => contact.id" :itemHeight="48">
  <template #default="{ item }">
    <Text :layout="{ height: 48 }">{{ item.name }}</Text>
  </template>
</ListView>
```

The adapter uses the NitroUI 0.3.0 registered hybrid class `renderer.ListView` through the public `NitroModules.getHybridClass` API. A snapshot updates keyed data; each native cell requests the Vue subtree it needs. A different key unmounts the previous row and releases its listeners.

## Native template refs

A component ref exposes its native NitroUI instance through `handle.native`. Use Vue’s `useTemplateRef` in an SFC and pass the matching handle type. After the component mounts, its target supports the operations of the underlying control.

| Component | Handle type | Native target |
| --- | --- | --- |
| `View`, `Pressable` | `ViewHandle`, `PressableHandle` | Container view, including frame measurement and native animation |
| `Text` | `TextHandle` | Label |
| `TextInput` | `TextInputHandle` | Text input, including focus, blur and selection |
| `ScrollView` | `ScrollViewHandle` | Native scroll viewport |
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
