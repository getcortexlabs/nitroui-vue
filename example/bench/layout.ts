import { defineComponent, h, nextTick, ref } from '@vue/runtime-core'
import type { ViewController } from 'nitro-ui-renderer/hybrids'
import { mount, Text, TextInput, View } from '@getcortexlabs/nitroui-vue'
import { mount as oldMount } from '../.nitro/perf-baseline/packages/nitroui-vue/src/renderer'
import * as old from '../.nitro/perf-baseline/packages/nitroui-vue/src/components'

export async function layoutTrials(controller: ViewController) {
  for (let trial = 0; trial < 5; trial++) {
    for (const version of trial % 2 ? ['current', 'v0.1.0'] : ['v0.1.0', 'current']) {
      const baseline = version === 'v0.1.0'
      const hosts = baseline ? old : { View, Text, TextInput }
      const layout = ref({ width: 150 })
      const name = ref('')
      const app = (baseline ? oldMount : mount)(defineComponent(() => () => h(hosts.View, { layout: layout.value }, () => [
        h(hosts.Text, null, () => name.value), h(hosts.TextInput, { modelValue: name.value }),
      ])), controller)
      await nextTick()
      // Count calls at the real layout boundary while forwarding to the native engine.
      const solve = nitroLayout.NLSolve
      const apply = nitroLayout.NLApplyLayout
      let solves = 0, applies = 0
      nitroLayout.NLSolve = (...args) => { solves++; return solve(...args) }
      nitroLayout.NLApplyLayout = (...args) => { applies++; return apply(...args) }
      try {
        const operations = {
          equal: () => { layout.value = { ...layout.value } },
          text: () => { name.value += 'x' },
          burst: () => { for (let i = 0; i < 10; i++) layout.value.width++ },
        }
        for (const [name, change] of Object.entries(operations)) {
          solves = applies = 0
          const start = performance.now()
          for (let i = 0; i < 30; i++) { change(); await nextTick(); await Promise.resolve() }
          console.log('NITRO_LAYOUT ' + JSON.stringify({ version, trial, name, updates: 30, ms: performance.now()-start, solves, applies }))
        }
      } finally {
        nitroLayout.NLSolve = solve
        nitroLayout.NLApplyLayout = apply
        app.unmount()
      }
      await new Promise<void>(done => requestAnimationFrame(() => done()))
    }
  }
}
