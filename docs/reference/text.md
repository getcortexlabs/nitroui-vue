# Text

`Text` creates a native label. Its default slot accepts strings and interpolations. Place text inside this component and keep nested native views inside a `View`.

A defined `text` prop takes precedence over the default slot, including an empty string. Removing it restores the current slot content.

| Prop | Native behavior |
| --- | --- |
| `fontSize`, `lineHeight` | Positive logical sizes. Font size defaults to 17. Omitting line height uses the font’s metrics. |
| `color`, `fontWeight` | Named or hex color, or a packed RGBA number. Defaults to opaque black and regular. System weights include regular, medium, semibold and bold. Non-regular system weights require Android 9+. |
| `font` | Imported TTF/OTF asset. Its face determines the weight. Omit to restore the system font. |
| `textAlign` | Start, center, end or justify, written in lowercase. Omit for native alignment. |
| `numberOfLines`, `ellipsizeMode` | Zero allows unlimited lines. At the limit, use `tail` (default) or `clip`. |
| `iosRenderer` | Defaults to `label`. Use `iosRenderer="core-text" :numberOfLines="1"` for single-line iOS labels such as list titles. Give the component a new key to switch renderers. Android uses its native text implementation. |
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

Import the asset as a module so NitroUI can register it in development and package it in a Release build. The starter resolves relative font imports from the authored SFC. Open **Typography and editing** in the example to compare the bundled face with system defaults.

After layout, `textHandle.native.lineCount` reports the measured lines up to the limit. On iOS it is available in Debug and returns zero in Release. Core Text works for a single line.
