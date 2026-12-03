import { defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, watchEffect, type AppContext, type PropType, type VNodeChild } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { snapshotStyle, type SharedStyle } from './style'
import { exposeNative } from './handles'
import type { Layout } from './layout'
import { createHost } from './renderer'

interface Descriptor { id: string; type: string; version: number; height?: number }
interface NativeList extends View {
  setHorizontal(horizontal: boolean): void
  setEstimatedItemSize(height?: number): void
  applySnapshot(items: Descriptor[], animated: boolean, bind: (cell: number, view: View, id: string, index: number) => void, done: () => void): void
  clearDataSource(): void
}
type Entry = { item: unknown; index: number; descriptor: Descriptor }
type Snapshot = Map<string, Entry>
const Cell = defineComponent({
  props: { content: { type: Function as PropType<() => VNodeChild>, required: true } },
  setup: props => () => props.content(),
})

export const ListView = defineComponent({
  name: 'ListView',
  props: {
    items: { type: Array as PropType<readonly any[]>, required: true },
    itemKey: { type: Function as PropType<(item: any) => string>, required: true },
    itemHeight: Number,
    style: Object as PropType<SharedStyle>,
    layout: Object as PropType<Layout>,
  },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative(expose)
    const Native = NitroModules.getHybridClass<new (queue: typeof queueMicrotask) => NativeList>('renderer.ListView')
    const view = new Native(queueMicrotask)
    view.setHorizontal(false)
    // A cell is a separate render root. Inherit the list's ancestor providers as well as app plugins.
    const instance = getCurrentInstance()! as NonNullable<ReturnType<typeof getCurrentInstance>> & Pick<AppContext, 'provides'>
    const context: AppContext = { ...instance.appContext, provides: instance.provides }
    const cells = new Map<number, { host: ReturnType<typeof createHost>; id: string }>()
    let previous: Snapshot = new Map()
    let pending: Snapshot | undefined
    let applying = false
    let active = true
    function release(cell: { host: ReturnType<typeof createHost> }) {
      cell.host.stop()
      cell.host.renderer.render(null, cell.host.root)
    }
    function apply(entries: Snapshot) {
      if (applying) { pending = entries; return }
      applying = true
      view.applySnapshot(Array.from(entries.values(), entry => entry.descriptor), false, (cellId, container, id, index) => {
        const entry = entries.get(id)
        if (!active || !entry) return
        let cell = cells.get(cellId)
        if (!cell || !cell.host.root.native.equals(container)) {
          if (cell) release(cell)
          cell = { host: createHost(container, true), id }
          cells.set(cellId, cell)
        }
        cell.id = id
        const node = h(Cell, { key: id, content: () => slots.default?.({ item: entry.item, index }) })
        node.appContext = context
        cell.host.renderer.render(node, cell.host.root)
        cell.host.flushLayout()
      }, () => {
        if (!active) return
        for (const [key, cell] of cells) {
          if (!entries.has(cell.id)) { release(cell); cells.delete(key) }
        }
        applying = false
        const next = pending
        pending = undefined
        if (next) apply(next)
      })
    }
    onMounted(() => watchEffect(() => {
      const entries: Snapshot = new Map()
      const height = props.itemHeight
      for (const [index, item] of props.items.entries()) {
        const id = props.itemKey(item)
        if (typeof id !== 'string' || entries.has(id)) throw new Error('ListView itemKey must return a unique string for each row.')
        const old = previous.get(id)
        const unchanged = old && old.item === item && old.index === index && old.descriptor.height === height
        const version = unchanged ? old.descriptor.version : (old?.descriptor.version ?? 0) + 1
        entries.set(id, { item, index, descriptor: { id, type: 'row', version, height } })
      }
      previous = entries
      view.setEstimatedItemSize(height)
      apply(entries)
    }, { flush: 'post' }))
    onBeforeUnmount(() => {
      active = false
      pending = undefined
      view.clearDataSource()
      for (const cell of cells.values()) release(cell)
      cells.clear()
    })
    return () => h('nitro-native', { view, ref: hostRef, style: snapshotStyle(props.style), layout: { flexGrow: 1, ...props.layout } })
  },
})
