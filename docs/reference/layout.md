# Layout and style

Use `layout` to size and arrange a native view. Use `style` to paint it. Both accept reactive objects. Changing a value patches the mounted view, and deleting it restores the applicable shorthand or native default.

## Layout

| Fields | Values |
| --- | --- |
| `width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight` | Logical units or a percentage such as `'68%'`. Omit an explicit size for intrinsic or flex sizing. |
| `aspectRatio` | Width divided by height when one dimension is automatic. |
| `position`, `top`, `right`, `bottom`, `left` | `relative` (default), `static` or `absolute`. Offsets accept points and percentages. Static positioning ignores offsets. |
| `flex`, `flexGrow`, `flexShrink` | Positive flex sets grow and a zero basis. Negative flex sets shrink. Explicit grow and shrink override the shorthand. |
| `flexDirection`, `flexWrap` | Column (default), row or their reverse forms. Wrap accepts `nowrap` (default), `wrap` and `wrap-reverse`. |
| `justifyContent` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly`. |
| `alignItems`, `alignSelf` | `flex-start`, `center`, `flex-end`, `stretch`, `baseline`. A child can use `alignSelf: 'auto'` to inherit. |
| `gap`, `rowGap`, `columnGap` | Points or percentages. An axis value overrides the common gap. |
| `padding`, `margin` | Points or percentages. Both accept Horizontal, Vertical, Top, Bottom, Left and Right suffixes. An edge overrides its axis, which overrides the common value. Margin also accepts `'auto'`. |
| `overflow`, `borderWidth` | Overflow accepts `visible`, `hidden` and `scroll`. Border width is in logical units. A scroll viewport defaults to scroll overflow. |

For example, deleting `paddingLeft` makes the left edge use `paddingHorizontal`, then `padding`, then zero. A new layout object with identical values skips native layout work.

For app-level provider selection and measured examples of baseline alignment, rounding and absolute positioning, see [Choose a layout engine](../guide/layout-engines.md).

## Paint

`View` and `Pressable` accept the exported `Style` type. `Text`, `TextInput`, `ScrollView` and `ListView` accept `SharedStyle`.

| Properties | What they draw |
| --- | --- |
| `background`, `borderColor`, `opacity` | Set a CSS color string or packed `0xRRGGBBAA` color. Set border width in layout. Opacity defaults to 1. |
| `cornerRadius`, `cornerCurve`, `maskedCorners` | Choose a radius, a circular or continuous curve, and any of `topLeft`, `topRight`, `bottomLeft`, `bottomRight`. |
| `translateX/Y/Z`, `scale`, `scaleX/Y/Z`, `rotate` | Translate in logical units, scale around the center, or rotate clockwise in degrees. The view keeps its layout frame. Axis scales override the uniform scale. |
| Gradient `background` | On containers, supply `type: 'linear-gradient'`, at least two colors, optional ordered locations from 0 to 1, and optional normalized start/end points. Change the value to a color or remove it to clear the gradient. |
| `boxShadow` | On containers, supply shadows ordered front to back. Each has `offsetX`, `offsetY`, `color` and optional `blurRadius`, `spreadDistance`, `inset`. Android draws shadows on API 31 and newer. |

```vue
<View
  :layout="{ width: '100%', maxWidth: 380, flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 16 }"
  :style="{ cornerRadius: 16, background: { type: 'linear-gradient', colors: ['#ffc36b', '#efae95'] } }"
>
  <Text>Vue component</Text>
  <Text>Native view</Text>
</View>
```

Try the [interactive card](/#playground), or open **Layout and paint** in the native example and switch between gradient, solid and clear.
