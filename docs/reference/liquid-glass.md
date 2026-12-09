# Liquid Glass

Import `LiquidGlassView`, `LiquidGlassContainerView` and `isLiquidGlassSupported` from `@getcortexlabs/nitroui-vue/glass`. They use the optional native NitroUI Glass module. Install it as a direct app dependency, prepare the app, then rebuild the iOS or Android host.

```sh
bun add nitro-ui-glass@0.4.0
bun run setup
```

<img src="./liquid-glass-example.webp" width="310" alt="Two clear glass controls over a mountain illustration on the iOS 26 example screen.">

The material renders on iOS 26 and later when the app uses the new design. On older iOS and Android, both views render their children in ordinary native views. Give the fallback a background that keeps the text legible.

```vue
<script setup lang="ts">
import { Text } from '@getcortexlabs/nitroui-vue'
import { LiquidGlassContainerView, LiquidGlassView, isLiquidGlassSupported } from '@getcortexlabs/nitroui-vue/glass'
</script>

<template>
  <LiquidGlassContainerView :spacing="32" :layout="{ flexDirection: 'row', gap: 8 }">
    <LiquidGlassView v-for="title in ['North', 'South']" :key="title"
      interactive :layout="{ padding: 16 }"
      :style="{ cornerRadius: 24, background: isLiquidGlassSupported ? undefined : '#fff4e0' }">
      <Text>{{ title }}</Text>
    </LiquidGlassView>
  </LiquidGlassContainerView>
</template>
```

| Prop | Behavior |
| --- | --- |
| `effect` | `regular` (default), `clear`, or `none`. |
| `interactive` | Enables the native material's touch response. Defaults to false. |
| `tintColor` | Accepts a color string or RGBA number. Omit to clear the tint. |
| `colorScheme` | `system` (default), `light`, or `dark`. |
| `animated` | Animates material changes. Defaults to true. |
| `animationDuration` | Duration in milliseconds. Omit for UIKit's duration. |
| `spacing` (container) | Distance at which adjacent materials merge. Defaults to zero. Use layout `gap` to position the children. |

Open **Liquid Glass** in the example app to switch the effect and container spacing. [Official Glass module](https://github.com/margelo/nitro-ui/tree/v0.4.0/packages/nitro-ui-glass)
