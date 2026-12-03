import { mock } from 'bun:test'
import { defineComponent, Fragment, h, nextTick, ref } from '@vue/runtime-core'
import { resolve } from 'node:path'

const target = resolve(process.env.RENDERER_SOURCE ?? 'packages/nitroui-vue/src')
const counts: Record<string, number> = {}
function count(key: string) { counts[key] = (counts[key] ?? 0) + 1 }
class Native {
  layoutNodePtr = {}
  getFrame() { return { width: 400, height: 800 } }
  afterUpdate() { count('afterUpdate') }
  appendChild() { count('append') }
  removeChild() { count('remove') }
  insertBefore() { count('insertBefore') }
  setText() { count('setText') }
  setOnBeforeTextChange() {}
  addOnTextChangedListener() { return { remove() {} } }
  addOnLayoutInvalidatedListener() { return { remove() {} } }
}
mock.module('nitro-ui-renderer/hybrids', () => ({ Application: { createView: () => new Native(), createTextInput: () => new Native() }, Label: Native, ScrollView: Native, ScrollViewContent: Native }))
Object.assign(globalThis, { nitroLayout: new Proxy({}, { get(_, key) {
  if (key === 'NLNodeFromHandle') return (node: unknown) => node
  return () => count(String(key))
} }) })
const { mount } = await import(target + '/renderer.ts')
const { View, Text, TextInput } = await import(target + '/components.ts')
const controller = { view: new Native(), addOnSizeChangedListener: () => ({ remove() {} }) }
const samples: object[] = []
async function sample(name: string, n: number, operation: () => void) {
  for (const k of Object.keys(counts)) delete counts[k]
  const start = performance.now()
  operation()
  await nextTick()
  await Promise.resolve()
  samples.push({ name, n, ms: performance.now() - start, ...counts })
}
async function run() {
  const width = ref(100), word = ref(''), revision = ref(0)
  const app = mount(defineComponent(() => () => h(View, { layout: { width: width.value + revision.value * 0 } }, () => [
    h(Text, null, () => word.value), h(TextInput, { modelValue: word.value }),
  ])), controller)
  await nextTick()
  await sample('equal layout', 1, () => { revision.value++ })
  await sample('typing', 1, () => { word.value = 'x' })
  await sample('width burst', 10, () => { for (let i = 0; i < 10; i++) width.value++ })
  app.unmount()
  for (const n of [50, 250, 1000]) {
    for (let repeat = 0; repeat < 5; repeat++) {
      const ids = ref(Array.from({ length: n }, (_, i) => i))
      const tree = mount(defineComponent(() => () => h(Fragment, null, ids.value.map(i =>
        h(Fragment, { key: i }, [h(Text, null, () => String(i))])))), controller)
      await nextTick()
      // Count explicit host-array slices and copied references independently of native move calls.
      const siblings = tree._container.children
      const slice = Array.prototype.slice
      Array.prototype.slice = function(start?: number, end?: number) {
        const result = slice.call(this, start, end)
        if (this === siblings) { count('siblingCopies'); counts.copiedEntries = (counts.copiedEntries ?? 0) + result.length }
        return result
      }
      try {
        await sample('prepend', n, () => { ids.value.unshift(-1) })
        await sample('reverse', n, () => { ids.value.reverse() })
        await sample('remove', n, () => { ids.value.splice(Math.floor(n / 2), 1) })
        await sample('reinsert', n, () => { ids.value.splice(Math.floor(n / 2), 0, n + 1) })
      } finally { Array.prototype.slice = slice; tree.unmount() }
    }
  }
  await Bun.write(process.env.RESULTS!, JSON.stringify(samples, null, 2) + '\n')
}

await run()
