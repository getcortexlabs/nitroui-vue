# ScrollView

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

For a separate content ref or a gesture recognizer on the scrollable content, use a single explicit `ScrollViewContent` child. Its native view is also available through the enclosing scroll handle’s `content` property.

```vue
<ScrollView>
  <ScrollViewContent ref="content" :layout="{ padding: 16 }" :gestureRecognizers="[pan]">
    <Text>Drag this content</Text>
  </ScrollViewContent>
</ScrollView>
```
