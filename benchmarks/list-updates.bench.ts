// Run with Bun 1.4.5. The native boundary is counted in-process so timings cover JS only.
import { expect, mock, test } from 'bun:test'
import { defineComponent, h, nextTick, shallowRef } from '@vue/runtime-core'

class Host {
  layoutNodePtr = {}
  children: Host[] = []
  appendChild(child: Host) { this.children.push(child) }
  removeChild(child: Host) { this.children.splice(this.children.indexOf(child), 1) }
  getFrame() { return { width: 320, height: 640 } }
  afterUpdate() {}
}
class Label extends Host {
  iosRenderer = 'label'
  updates = 0
  afterUpdate() { this.updates++ }
}
class NativeList extends Host {
  snapshots = 0
  descriptors = 0
  setEstimatedItemSize() {}
  setHorizontal() {}
  clearDataSource() {}
  applySnapshot(rows: unknown[], _animated: boolean, _bind: unknown, done: () => void) {
    this.snapshots++
    this.descriptors += rows.length
    done()
  }
}
mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => NativeList } }))
mock.module('nitro-ui-renderer/hybrids', () => ({
  Application: { createView: () => new Host() }, Label, ScrollView: Host, ScrollViewContent: Host,
}))
Object.assign(globalThis, { nitroLayout: { NLNodeFromHandle: (node: object) => node,
  NLSetFlexGrow() {}, NLAppendChild() {}, NLRemoveChild() {}, NLSolve() {}, NLApplyLayout() {} } })
const { mount } = await import('../packages/nitroui-vue/src/renderer')
const { Text } = await import('../packages/nitroui-vue/src/components')
const { createListDataSource } = await import('../packages/nitroui-vue/src/list-data')
const { ListView } = await import('../packages/nitroui-vue/src/list')
const controller = () => ({ view: new Host(), addOnSizeChangedListener: () => ({ remove() {} }) })

test('count list snapshots and descriptors across equal revisions and one real edit', async () => {
  for (const size of [2_000, 10_000]) {
    const rows = Array.from({ length: size }, (_, i) => ({ type: 'note', key: String(i), data: i }))
    const samples: number[] = []
    let snapshots = 0, descriptors = 0
    for (let run = 0; run < 6; run++) {
      const source = createListDataSource(rows, (a, b) => a.data === b.data)
      const host = controller()
      const app = mount(defineComponent(() => () => h(ListView, { dataSource: source })), host as any)
      await nextTick()
      const list = host.view.children[0] as NativeList
      const start = performance.now()
      for (let i = 0; i < 20; i++) { source.replaceData(rows); await nextTick() }
      source.updateItem(0, { ...rows[0], data: -1 })
      await nextTick()
      if (run) samples.push(performance.now() - start)
      snapshots = list.snapshots
      descriptors = list.descriptors
      expect(snapshots).toBeGreaterThanOrEqual(2)
      app.unmount()
    }
    console.log(JSON.stringify({ size, replacements: 20, edits: 1, snapshots, descriptors,
      medianMs: Number(samples.sort((a, b) => a - b)[2].toFixed(2)) }))
  }
})

test('count native commits for a Vue update to text, size and color', async () => {
  const host = controller(), changed = shallowRef(false)
  const app = mount(defineComponent(() => () => h(Text, { text: changed.value ? 'New' : 'Old',
    fontSize: changed.value ? 18 : 16, color: changed.value ? 'blue' : 'red' })), host as any)
  const label = host.view.children[0] as Label
  const before = label.updates
  changed.value = true
  await nextTick()
  console.log(JSON.stringify({ labelUpdates: label.updates - before }))
  app.unmount()
})
