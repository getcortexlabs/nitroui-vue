# Test a Vue component in the native harness

`renderVue` mounts a Vue component in the window owned by the official NitroUI test runner. Use it in a `*.harness.ts` file. Tests execute inside the app's Hermes runtime, with access to native template refs and modules. The testing entry point is separate from the production renderer.

Install the harness as a development dependency in your app.

```sh
bun add -d nitro-ui-harness@0.4.0
```

The starter registers the Vue plugin in `app.json`. The NitroUI 0.4.0 harness reads the same configuration as the dev server and release build. Import the authored component directly in the test. Apps using the unpatched CLI can keep their existing precompiled test entry until they migrate.

A greeting can emit `mounted` from `onMounted` and `disposed` from `onUnmounted`. This test checks that a prop update preserves that instance.

```ts
import { expect, it } from 'nitro-ui-harness'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'
import Greeting from './Greeting.vue'

it('keeps the greeting mounted while its name changes', async () => {
  let mounts = 0
  let disposals = 0
  const events = { onMounted: () => mounts++, onDisposed: () => disposals++ }
  const screen = await renderVue(Greeting, { name: 'Ada', ...events })
  await screen.rerender({ name: 'Rafael', ...events })
  expect(mounts).toBe(1)
  await screen.unmount()
  expect(disposals).toBe(1)
})
```

Each rerender supplies the complete next set of props. The runner cleans up after each test. Calling `renderVue` again replaces the previous tree. Its old handle can safely unmount and rejects subsequent rerenders. Use the harness's `waitFor` for native layout or callbacks that settle after Vue commits. For TypeScript projects checking the harness's TSX sources, enable `"jsx": "react-jsx"` in the test configuration.

The repository example includes native checks for MMKV, original data sources, text measurement, scrolling, image and shadow props, Liquid Glass, and a React Navigation router override. From `example/`, run:

```sh
bun run setup
bun run test:native --platform ios --device <simulator-udid>
bun run test:native --platform android --device <adb-serial>
```

[Official runner and CLI options](https://github.com/margelo/nitro-ui/tree/v0.4.0/packages/nitro-ui-harness)
