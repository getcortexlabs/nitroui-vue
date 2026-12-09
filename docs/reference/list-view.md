# ListView

Use a `ListView` when the native cell pool should follow the viewport. Supply an array, an `itemKey` function returning a unique string, and a default slot receiving `item` and `index`. An optional `itemHeight` gives each row a fixed height in logical units. Keep persistent editing state in the data, since a cell can later display another item.

```vue
<ListView :items="contacts" :itemKey="contact => contact.id" :itemHeight="48">
  <template #default="{ item }">
    <Text :layout="{ height: 48 }">{{ item.name }}</Text>
  </template>
</ListView>
```

The adapter uses the NitroUI 0.4.0 registered hybrid class `renderer.ListView` through the public `NitroModules.getHybridClass` API. A snapshot updates keyed data; each native cell requests the Vue subtree it needs. Rebinding the same native cell updates the row component in place. Removing its root releases its listeners.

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
- Sources created from an array use object identity for content comparison by default. Pass a second argument to `createListDataSource` to compare immutable payloads by value. Changing identity or height always updates the row. The new snapshot keeps unaffected content versions. Moved rows receive the correct index.
- Read `itemCount` and `getItem(index)` on the source. Multiple lists may borrow it. Swapping the source resets the native viewport and its cell state. Unmounting a list stops its observation and leaves the source available to other owners.
- During an animated update, the list retains the newest pending snapshot. When a native cell is reused for another row, Vue updates the existing row component’s props. Local component state therefore follows the cell. Store per-item edits under the item key in the data source. Bind an explicit Vue key to the row component, such as `<Editor :key="item.key" :item="item" />`, when it needs a fresh instance for each item. The original `items` and `itemKey` mode also accepts an `animated` prop.

### Share a source outside a component

Use a map of payload types to work with NitroUI's `{ type, key, data }` format. A configured comparator skips content updates for its own row type when the dimensions also match. Types without a comparator update on replacement.

```ts
type Feed = { message: { body: string }; day: string }
const feed = createListDataSource<Feed>({
  isContentEqualByType: { message: (a, b) => a.data.body === b.data.body },
})
const stop = feed.subscribe(snapshot => console.log(snapshot.entries.length))
feed.replaceData([{ type: 'message', key: '1', data: { body: 'Hello' } }])
stop()
feed.release()
```

`release()` empties attached lists and sends observers one final empty snapshot. It is safe to call repeatedly. Subsequent edits and new subscriptions throw. A source shared by several screens should be released by its owner.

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

### Original data sources and scroll events

A `ListDataSource` created by the original `nitro-ui-renderer` works directly as `:dataSource`. Each mounted list subscribes independently and detaches when replaced or unmounted. With a content comparator, an update that keeps every ID, version and dimension in the same order skips the native snapshot. A future cell binding still receives the most recent immutable payload. Include every visible field in your comparator.

Use `@scroll="onScroll"` to observe the native offset on either axis. The callback receives the same `ScrollEvent` as [ScrollView](./scroll-view.md).

In development, the list reports the first cell binding of each row type that exceeds one 120 Hz frame (8.3 ms). The diagnostic includes the row index. Measure the same screen in Release to assess user-visible performance.
