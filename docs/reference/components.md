# Components

Import the three components from `@getcortexlabs/nitroui-vue`. In the example this name resolves to the package in the workspace.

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
