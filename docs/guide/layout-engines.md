# Choose a layout engine

The Vue renderer sends the same tree and layout props to NitroUI with either engine. The app links one native provider at build time. Starlight is the default in NitroUI 0.4.0.

## Switch an app to Yoga

Install the provider at the same version as the app's `nitro-ui-renderer` SDK dependency.

```sh
bun add --exact nitro-ui-layout-yoga@0.4.0
```

Set `"layoutEngine": "nitro-ui-layout-yoga"` in the existing `app.json`. From that directory, run `bunx nitro-ui prepare` and rebuild the iOS or Android binary. To restore Starlight, remove the `layoutEngine` field, prepare and rebuild. A custom provider implements the same native node, measurement and frame-application contract. [Upstream layout engine guide](https://nitro-ui.com/docs/layout-engine)

## Compare frames on a phone

The standalone fixture ran on an iPhone 17 Pro and a POCO M3 Pro 5G with both 0.3.0 providers. On each device, the Vue bytecode was identical between builds. These are native frames in logical units, rounded to two decimals, with the container set to 301 units wide.

| Measurement | iPhone · Starlight | iPhone · Yoga | POCO · Starlight | POCO · Yoga |
| --- | ---: | ---: | ---: | ---: |
| Small label origin (x, y), aligned to a 26-unit label's baseline | 32, 16 | 31, 15 | 31.27, 14.91 | 31.27, 14.91 |
| Flex widths, weights 1 and 2, gap 1 | 100 / 200 | 100 / 200 | 100 / 200 | 100 / 200 |
| Scroll viewport / content height | 64 / 230 | 64 / 230 | 64 / 229.82 | 64 / 229.82 |
| Absolute child's origin in its static parent's coordinates | 7, 4 | −13, −57 | 6.91, 4 | −13.09, −56 |

The absolute child requests `left: 7, top: 4`. Starlight 0.3.0 places it relative to the static parent. Yoga finds the positioned ancestor above it. The parent is already inset and below the text row, which explains the negative parent-local coordinates with Yoga. Set `position: 'relative'` on the intended containing view if your design depends on that origin.

Increasing the width to 307 through a Vue ref changed the flex widths to 102 and 204 on iOS, and 101.82 and 204 on Android, under both engines. The POCO's 2.75 pixels per logical unit account for the fractions in its native frames. The one-unit vertical difference between the two iOS label origins was already present before the width change. [Fixture and raw frames](https://github.com/getcortexlabs/nitroui-vue/tree/main/benchmarks/handsets)
