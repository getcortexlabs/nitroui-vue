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

## Image

Pass a bundled asset, native `Image` or `ImageLoader` through the `image` prop. The loader requests pixels when the view becomes visible and drops the request when it disappears. Pass a stable `recyclingKey` identifying the content in a recycled cell. When the key changes the native view clears the previous pixels before displaying the next result.

```vue
<script setup lang="ts">
import { Image } from '@getcortexlabs/nitroui-vue'
import earth from './assets/earthrise.jpg'
</script>

<template>
  <Image :image="earth" recyclingKey="earthrise" resizeMode="contain"
    decodeSize="view" :layout="{ width: 240, height: 120 }" />
</template>
```

| Option | Behavior |
| --- | --- |
| `resizeMode` | `cover` fills and crops (default), `contain` fits the whole image, `center` displays its original size, `stretch` fills both axes. |
| `decodeSize` | `view` targets the measured view size. `original` requests full resolution. Center mode uses original resolution. |
| `style.tintColor` | Recolors visible pixels while preserving their alpha. Removing it restores the original colors. |
| `style.filter` | An ordered array such as `[{ dropShadow: { offsetX: 2, offsetY: 3, standardDeviation: 2, color: '#563b31' } }]`. Each shadow acts on the previous result. Available on iOS and Android API 31+. Removing the filter clears the chain. |

Import the base PNG or JPEG and place matching `@2x` and `@3x` files beside it. NitroUI selects the density at runtime. Local WebP and the SVG subset supported by the native asset compiler also use this path. Give the view explicit layout dimensions. Set `image` to `undefined` to clear it. See **Images and scroll** in the example or **Image fit** in the [playground](/#playground). The example photograph is from the Apollo 8 mission. [NASA image record](https://images.nasa.gov/details/as08-14-2383)

## ScrollView

Direct children occupy a single native scrolling content view. Apply `layout` and `style` to the viewport and `contentLayout` and `contentStyle` to that inner view. A `ScrollViewHandle` exposes the viewport as `native` and its inner view as `content`. Both clear on unmount.

```vue
<ScrollView :layout="{ flex: 1 }"
  :contentLayout="{ paddingHorizontal: 16, paddingBottom: safe.bottom + 16, gap: 12 }"
  contentInsetAdjustmentBehavior="never" isNestedScrollingEnabled>
  <TextInput placeholder="First field" />
  <TextInput placeholder="Last field" />
</ScrollView>
```

Keep fixed headers outside the viewport. Both `showsVerticalScrollIndicator` and `showsHorizontalScrollIndicator` default to true. On iOS, `contentInsetAdjustmentBehavior` accepts `automatic` (default), `scrollableAxes`, `always` and `never`. Use `never` when your content already includes safe-area padding. On Android, enable `isNestedScrollingEnabled` when a parent sheet also scrolls. Its default is false. Removing a prop restores the native default.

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

### Typed data and targeted updates

Use `dataSource` in place of `items` and `itemKey` to share immutable typed rows. A pair of `type` and `key` identifies a row. The type selects its native reuse pool and the matching renderer or named slot. A row can provide its own `height`.

```ts
import { h } from '@vue/runtime-core'
import { Text, createListDataSource, type ListRenderers } from '@getcortexlabs/nitroui-vue'

type Row =
  | { type: 'header'; key: string; title: string }
  | { type: 'note'; key: string; body: string }

const source = createListDataSource<Row>([
  { type: 'header', key: 'today', title: 'Today' },
  { type: 'note', key: 'a', body: 'First observation' },
])
const renderers: ListRenderers<Row> = {
  header: ({ item }) => h(Text, { text: item.title, fontWeight: 'bold' }),
  note: ({ item }) => h(Text, { text: item.body }),
}
source.updateItem(1, { type: 'note', key: 'a', body: 'Revised observation' })
```

Bind these with `<ListView :dataSource="source" :renderers="renderers" />`. In a template, `#header="{ item, index }"` and `#note="{ item, index }"` are alternatives to renderer functions. The default slot is the fallback.

- `insertItem(index, item)`, `updateItem(index, item)`, `moveItem(from, to)` and `removeItem(index)` animate by default. Pass a final `false` for an immediate update. `replaceData(rows, animated = false)` commits a whole snapshot.
- Rows use object identity for content comparison by default. Pass a second argument to `createListDataSource` to compare immutable payloads by value. Changing identity or height always updates the row. The new snapshot keeps unaffected content versions. Moved rows receive the correct index.
- Read `itemCount` and `getItem(index)` on the source. Multiple lists may borrow it. Swapping the source resets the native viewport and its cell state. Unmounting a list stops its observation and leaves the source available to other owners.
- During an animated update, the list retains the newest pending snapshot. A reassigned cell keeps its native container and remounts the Vue subtree when the row identity changes. Keep persistent edits in the data source. The original `items` and `itemKey` mode also accepts an `animated` prop.

### Axis, size and padding

Set `horizontal` for a film strip. Changing the axis or replacing `dataSource` creates a new viewport, resets scrolling and releases the previous cell roots. The source retains its rows. Each row can supply a `width` and a `height`. List-wide `itemWidth` and `itemHeight` provide fixed defaults. Leave the size along the scrolling axis unset for native measurement. The cross axis fills the available space unless a row specifies its own size.

`estimatedItemSize` is a positive hint in logical units for unmeasured items on iOS. `contentPadding` accepts `top`, `right`, `bottom` and `left` in logical units. Missing edges default to zero. Both scroll indicators default to visible and can be set independently.

```vue
<ListView :dataSource="photos" :renderers="cards" horizontal
  :layout="{ height: 140 }" :estimatedItemSize="120"
  :contentPadding="{ left: 16, right: 16 }" :showsHorizontalScrollIndicator="false"
  :anchorItem="{ type: 'photo', key: selectedId, alignment: 0.5 }" />
```

The anchor may refer to a row that arrives in a later snapshot. Alignment runs from 0 at the leading edge to 1 at the trailing edge of the padded viewport. The scroll range limits both endpoints. For an array with `itemKey`, supply just `key` and optional `alignment`. A user drag or removal of the prop releases the anchor. Change its key or alignment to request it again.

### Pull to refresh

Pass a `refreshControl` to a vertical list. Set `refreshing` when the native pull fires and clear it when your operation finishes. Removing the control detaches it. The native example **List viewport** lets you complete each refresh manually.

```vue
<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { ListView, Text } from '@getcortexlabs/nitroui-vue'

const props = defineProps<{ load: () => Promise<string[]> }>()
const rows = ref<string[]>([])
const refreshing = ref(false)
async function refresh() {
  refreshing.value = true
  try { rows.value = await props.load() }
  finally { refreshing.value = false }
}
</script>

<template>
  <ListView :items="rows" :itemKey="row => row"
    :refreshControl="{ onRefresh: refresh, refreshing, tintColor: '#a8491d', progressViewOffset: 12 }">
    <template #default="{ item }"><Text>{{ item }}</Text></template>
  </ListView>
</template>
```

## Gestures and native animations

Attach an array of recognizers with `gestureRecognizers` on `View`, `Text`, `TextInput`, `Image`, `ScrollView`, `ListView` or `Pressable`. Replacing the array detaches removed recognizers. A `Pressable` also keeps its own tap recognizer for `@press`. Set `isUserInteractionEnabled` on the view to control interaction, or set `gesture.isEnabled` on an individual recognizer.

`useGesture(kind, options)` creates a recognizer owned by the current Vue scope. It is disposed with that scope. `createGesture(kind, options)` gives the caller ownership. A view borrows it while mounted. Detach it before reattaching it to another view and call `dispose()` when finished. Keep recognizers created in setup in a plain variable or shallow ref. Callback arguments are the recognizer and its attached native view.

| Kind | Configuration and callback |
| --- | --- |
| `tap` | `numberOfTapsRequired`, `numberOfTouchesRequired`, `onTap` |
| `longPress` | `minimumPressDuration` in seconds, `allowableMovement`, touch and tap counts, `onLongPress` |
| `pan` | Minimum and maximum touch counts, `onPan`, `translation(view)`, `velocity(view)` |

All three accept a synchronous `gestureRecognizerShouldBegin(gesture, view)` predicate. For a draggable card inside a vertical scroll view, accept the pan when its initial horizontal translation exceeds its vertical translation. Use the same parent coordinate space throughout the drag.

```vue
<script setup lang="ts">
import { useTemplateRef } from '@vue/runtime-core'
import { View, Text, AnimationCurve, GestureRecognizerState as State,
  useGesture, useViewAnimation, type ViewHandle } from '@getcortexlabs/nitroui-vue'

const card = useTemplateRef<ViewHandle>('card')
const motion = useViewAnimation(card)
const hold = useGesture('longPress', {
  minimumPressDuration: 0.12,
  onLongPress({ state }) {
    if (state === State.Began) {
      motion.timing(0.14, AnimationCurve.EaseOut, view => view.setScale(0.88, 0.88, 1))
    } else if (state === State.Ended || state === State.Cancelled) {
      motion.spring(0.45, 0.76, view => view.setScale(1, 1, 1))
    }
  },
})
</script>

<template><View ref="card" :gestureRecognizers="[hold]"><Text>Hold to preview</Text></View></template>
```

`timing(duration, curve, changes, delay?)` and `spring(duration, dampingRatio, changes, delay?)` start a native animator. Times are in seconds. The timing curves are `Linear`, `EaseIn`, `EaseOut` and `EaseInOut`. The controller provides `pause()`, `resume()` and `stop()`. Starting another run cancels the previous one, including a pending delay. Clearing the template ref or disposing its Vue scope stops the animator.

An imperative transform changes the drawn view and leaves its layout space intact. Vue writes a style property when its bound value changes. An unrelated render with the same style leaves the transform alone. To hand control back to Vue, stop the animator and change the bound value. **Gestures and motion** demonstrates this with **Apply style**.

## Native template refs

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
