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
| `androidEnableHardwareBitmap` | Opts into graphics memory for eligible view-sized loader decodes on Android 10+. The minimum decoded area is 16,384 pixels. Original-size and centered images keep their normal allocation. Views using hardware bitmaps require a hardware canvas. |
| `style.tintColor` | Recolors visible pixels while preserving their alpha. Removing it restores the original colors. |
| `style.filter` | An ordered array such as `[{ dropShadow: { offsetX: 2, offsetY: 3, standardDeviation: 2, color: '#563b31' } }]`. Each shadow acts on the previous result. Available on iOS and Android API 31+. Removing the filter clears the chain. |

Import the base PNG or JPEG and place matching `@2x` and `@3x` files beside it. NitroUI selects the density at runtime. Local WebP and the SVG subset supported by the native asset compiler also use this path. Give the view explicit layout dimensions. Set `image` to `undefined` to clear it. See **Images and scroll** in the example or **Image fit** in the [playground](/#playground). The example photograph is from the Apollo 8 mission. [NASA image record](https://images.nasa.gov/details/as08-14-2383)

## Symbols

Pass a system symbol in place of an asset. Two literals with the same name and options share one native image, so a Vue update with an inline object keeps the current pixels. `tintColor` recolors the symbol.

```vue
<Image :image="{ sfSymbol: 'star.fill', weight: 'semibold' }" :style="{ tintColor: '#995024' }"
  :layout="{ width: 24, height: 24 }" />
```

| Source | Options |
| --- | --- |
| `{ sfSymbol }` | iOS only. `weight` runs from `ultraLight` to `black`. `scale` is `small`, `medium` or `large`, visible with `resizeMode="center"`. Android throws. |
| `{ materialSymbol }` | Both platforms. `fill`, `weight` from 100 to 700 and `style` as `outlined`, `rounded` or `sharp`. |

Material Symbols are packaged as SVGs at build time. Install the plugin and list it after the Vue plugin in `app.json`:

```sh
bun add -d --exact nitro-ui-material-symbols@0.8.0
```

```json
{
  "bundler": {
    "plugins": ["@getcortexlabs/nitroui-vue/bundler", "nitro-ui-material-symbols/bundler"]
  }
}
```

Add `nitro-ui-material-symbols` to `compilerOptions.types` in `tsconfig.json` to check the names. Write the name and options as literals in the template or script. A name in a variable, a misspelled name or a missing weight package fails the build. Weights other than 400 need the matching `@material-symbols/svg-<weight>` package. Rebuild the native app after adding a symbol. Use `Platform.select` from `nitro-ui-core` to pick an SF Symbol on iOS and a Material Symbol on Android. [Upstream image guide](https://nitro-ui.com/docs/components/image)

For custom native components, `ImageView` is the original SDK hybrid constructor exported by the Vue entry. A template ref on `Image` exposes the same native type.
