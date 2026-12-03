import 'nitro-ui-runtime'
import { layoutTrials } from './layout'
import { defineComponent, Fragment, h, nextTick, ref } from '@vue/runtime-core'
import { Application, ViewController, Window } from 'nitro-ui-renderer/hybrids'
import { mount as originalMount } from '../.nitro/perf-baseline/packages/nitroui-vue/src/renderer'
import { Text as OriginalText } from '../.nitro/perf-baseline/packages/nitroui-vue/src/components'
import { mount, Text } from '@getcortexlabs/nitroui-vue'
Object.assign(globalThis, { __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false })
const frame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

async function run(controller: ViewController) {
  for (const size of [50, 250, 1000]) {
    for (let trial = 0; trial < 5; trial++) {
      const versions = trial % 2 ? ['current', 'v0.1.0'] : ['v0.1.0', 'current']
      for (const version of versions) {
        const original = version === 'v0.1.0'
        const keys = ref(Array.from({ length: size }, (_, i) => i))
        const row = original ? OriginalText : Text
        const app = (original ? originalMount : mount)(defineComponent(() => () =>
          h(Fragment, null, keys.value.map(key => h(Fragment, { key }, [h(row, null, () => String(key))])))), controller)
        await frame()
        const operations = {
          prepend: () => keys.value.unshift(-1),
          reverse: () => keys.value.reverse(),
          remove: () => keys.value.splice(Math.floor(size / 2), 1),
          reinsert: () => keys.value.splice(Math.floor(size / 2), 0, size + 1),
        }
        const ms: Record<string, number> = {}
        for (const [name, update] of Object.entries(operations)) {
          const start = performance.now()
          update()
          await nextTick()
          await Promise.resolve()
          ms[name] = performance.now() - start
          await frame()
        }
        console.log('NITRO_KEYED ' + JSON.stringify({ version, size, trial, ms }))
        app.unmount()
        await frame()
      }
    }
  }
  await layoutTrials(controller)
  console.log('NITRO_KEYED_DONE')
}
Application.registerRoot(scene => {
  const controller = new ViewController()
  controller.view.setBackgroundColor(0xffffffff)
  setTimeout(() => { run(controller).catch(error => console.error(String(error))) }, 700)
  return new Window(scene, controller)
})
