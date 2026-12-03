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

A defined `text` prop takes precedence over the default slot, including an empty string. Removing it restores the current slot content.

| Prop | Native behavior |
| --- | --- |
| `fontSize`, `lineHeight` | Positive logical sizes. Font size defaults to 17. Omitting line height uses the font’s metrics. |
| `color`, `fontWeight` | Named or hex color, or a packed RGBA number. Defaults to opaque black and regular. System weights include regular, medium, semibold and bold. Non-regular system weights require Android 9+. |
| `font` | Imported TTF/OTF asset. Its face determines the weight. Omit to restore the system font. |
| `textAlign` | Start, center, end or justify, written in lowercase. Omit for native alignment. |
| `numberOfLines`, `ellipsizeMode` | Zero allows unlimited lines. At the limit, use `tail` (default) or `clip`. |
| `layout`, `style` | Use a bounded width to wrap or truncate the label. |

```vue
<script setup lang="ts">
import { Text } from '@getcortexlabs/nitroui-vue'
import headline from './assets/Headline.ttf'
</script>

<template>
  <Text :font="headline" :fontSize="24" :lineHeight="30" :numberOfLines="2"
    textAlign="center" :layout="{ width: 200 }">Field notes from the coast</Text>
</template>
```

Import the asset as a module so NitroUI can register it in development and package it in a Release build. Font forwarding through the stable CLI’s intermediate compiler is available in the current checkout. Open **Typography and editing** in the example to compare the bundled face with system defaults.

## TextInput

| Prop or event | Native behavior |
| --- | --- |
| `modelValue`, `update:modelValue` | Bind the entire current string through `v-model`. Native edits can include provisional IME text. Programmatic writes bypass the edit callback and emit no native edit. |
| `defaultValue` | Initial text for an uncontrolled field. A defined model value takes priority. Later default changes apply to the next field that mounts. |
| `multiline` | Creates a native multiline editor. Changing the mode recreates the native field. A controlled model survives the change. Focus, selection and uncontrolled edits belong to the old field. A new Vue key also starts a fresh field. |
| `onBeforeTextChange` | Synchronous function from `TextInputEdit` to string. Return `edit.proposedText` to accept, `edit.text` to reject or a replacement to transform. The SDK evaluates IME composition when it commits. |
| `@textChanged`, `@selectionChanged` | Receive a `TextInputChange` snapshot with `text`, optional `selectedTextRange` and optional `markedTextRange`. Offsets use UTF-16, with an exclusive end. Equal endpoints represent a caret. |
| `placeholder`, `layout`, `style` | Set the empty-field hint, editing area and surface. Give a multiline field room for several lines. |

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { TextInput, type TextInputEdit } from '@getcortexlabs/nitroui-vue'

const code = ref('')
function acceptCode({ text, proposedText }: TextInputEdit) {
  return /^[0-9a-z]{0,6}$/i.test(proposedText) ? proposedText.toUpperCase() : text
}
</script>

<template>
  <TextInput v-model="code" :onBeforeTextChange="acceptCode" />
  <TextInput multiline defaultValue="Draft" :layout="{ height: 100 }" />
</template>
```

Pass the decision function as a prop so its return value reaches native code immediately. Read `text`, `selectedTextRange`, `markedTextRange` and `isFocused` through a [native template ref](#native-template-refs). The same handle supports `focus()` and `blur()`.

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
