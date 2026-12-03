# Test a Vue component in the native harness

`renderVue` mounts a Vue component in the window owned by the official NitroUI test runner. Use it in a `*.harness.ts` file. Tests execute inside the app's Hermes runtime, with access to native template refs and modules. The testing entry point is separate from the production renderer.

Install the harness as a development dependency in your app.

```sh
bun add -d nitro-ui-harness@0.3.0
```

On SDK 0.3.0, compile the SFC before starting the runner. For example, from a script next to `Greeting.vue`:

```ts
import { join } from 'node:path'
import { compileVue } from '@getcortexlabs/nitroui-vue/compiler'

await compileVue(join(import.meta.dir, 'Greeting.vue'), join(import.meta.dir, 'Greeting.generated.ts'))
```

A greeting can emit `mounted` from `onMounted` and `disposed` from `onUnmounted`. This test checks that a prop update preserves that instance.

```ts
import { expect, it } from 'nitro-ui-harness'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'
import Greeting from './Greeting.generated'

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

The repository example includes a glass SFC and checks its native label, parent, measured width, material props, and cleanup. From `example/`, run:

```sh
bun run setup
bun run test:native --platform ios --device <simulator-udid>
bun run test:native --platform android --device <adb-serial>
```

[Official runner and CLI options](https://github.com/margelo/nitro-ui/tree/v0.3.0/packages/nitro-ui-harness)
