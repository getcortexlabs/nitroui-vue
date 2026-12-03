# Image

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
