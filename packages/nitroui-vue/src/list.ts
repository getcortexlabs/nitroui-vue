import { defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, ref, watch, watchEffect, type AppContext, type PropType, type VNodeChild } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { snapshotStyle, type SharedStyle } from './style'
import { configureViewport, viewportProps, type ListViewport } from './list-viewport'
import { interaction, interactionProps } from './gestures'
import type { ListDataSource } from './list-data'
import { exposeNative } from './handles'
import type { Layout } from './layout'
import { createHost } from './renderer'

interface Descriptor { id: string; type: string; version: number; width?: number; height?: number }
interface NativeList extends View, ListViewport {
  applySnapshot(items: Descriptor[], animated: boolean, bind: (cell: number, view: View, id: string, index: number) => void, done: () => void): void
  clearDataSource(): void
}
type Entry = { item: unknown; index: number; descriptor: Descriptor }
type Snapshot = Map<string, Entry>
type Update = { entries: Snapshot; descriptors: Descriptor[]; animated: boolean }
const Cell = defineComponent({
  props: { content: { type: Function as PropType<() => VNodeChild>, required: true } },
  setup: props => () => props.content(),
})

const listProps = {
  ...interactionProps, ...viewportProps,
  items: Array as PropType<readonly any[]>,
  itemKey: Function as PropType<(item: any) => string>,
  dataSource: Object as PropType<ListDataSource<any>>,
  renderers: Object as PropType<Record<string, (row: { item: any; index: number }) => VNodeChild>>,
  itemWidth: Number, itemHeight: Number, animated: Boolean,
  style: Object as PropType<SharedStyle>,
  layout: Object as PropType<Layout>,
}
const ListHost = defineComponent({
  props: { ...listProps, hostRef: { type: Function as PropType<(el: unknown) => void>, required: true } },
  setup(props, { slots }) {
    const Native = NitroModules.getHybridClass<new (queue: typeof queueMicrotask) => NativeList>('renderer.ListView')
    const view = new Native(queueMicrotask)
    configureViewport(view, props)
    // A cell is a separate render root. Inherit the list's ancestor providers as well as app plugins.
    const instance = getCurrentInstance()! as NonNullable<ReturnType<typeof getCurrentInstance>> & Pick<AppContext, 'provides'>
    const context: AppContext = { ...instance.appContext, provides: instance.provides }
    const cells = new Map<number, { host: ReturnType<typeof createHost>; id: string }>()
    let previous: Snapshot = new Map()
    let pending: Update | undefined
    let displayed: Snapshot = new Map()
    let current: Snapshot | undefined
    let version = 0
    let applying = false
    let active = true
    function release(cell: { host: ReturnType<typeof createHost> }) {
      cell.host.stop()
      cell.host.renderer.render(null, cell.host.root)
    }
    function apply(update: Update) {
      if (applying) { pending = update; return }
      const { entries, descriptors, animated } = update
      current = entries
      applying = true
      view.applySnapshot(descriptors, animated, (cellId, container, id, index) => {
        if (!active || current !== entries) return
        // UIKit may still request a departing item while animating the next snapshot.
        const entry = entries.get(id) ?? displayed.get(id)
        if (!entry) return
        let cell = cells.get(cellId)
        if (!cell || !cell.host.root.native.equals(container)) {
          if (cell) release(cell)
          cell = { host: createHost(container, true), id }
          cells.set(cellId, cell)
        }
        cell.id = id
        const node = h(Cell, { content: () => {
          const kind = entry.descriptor.type
          let render = slots.default
          if (props.dataSource) {
            const byKind = props.renderers
            if (byKind && Object.hasOwn(byKind, kind)) return byKind[kind]({ item: entry.item, index })
            if (Object.hasOwn(slots, kind) && typeof slots[kind] === 'function') render = slots[kind]
          }
          return render?.({ item: entry.item, index })
        } })
        node.appContext = context
        cell.host.renderer.render(node, cell.host.root)
        cell.host.flushLayout()
      }, () => {
        if (!active || current !== entries) return
        displayed = entries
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
      const descriptors: Descriptor[] = []
      const height = props.itemHeight
      const width = props.itemWidth
      if (props.dataSource) {
        if (props.items || props.itemKey) throw new Error('ListView accepts either dataSource or items and itemKey.')
        const snapshot = props.dataSource.getSnapshot()
        for (const { id, item, version } of snapshot.entries) {
          const descriptor = { id, type: item.type, width: item.width ?? width, height: item.height ?? height, version }
          entries.set(id, { item, index: entries.size, descriptor })
          descriptors.push(descriptor)
        }
        apply({ entries, descriptors, animated: snapshot.animated })
        return
      }
      const { items, itemKey } = props
      if (!items || !itemKey) throw new Error('ListView requires items and itemKey or a dataSource.')
      for (const item of items) {
        const index = entries.size
        const id = itemKey(item)
        if (typeof id !== 'string' || entries.has(id)) throw new Error('ListView itemKey must return a unique string for each row.')
        const old = previous.get(id)
        const unchanged = old && old.item === item && old.index === index && old.descriptor.height === height && old.descriptor.width === width
        const entry = unchanged ? old : { item, index, descriptor: { id, type: 'row', version: ++version, width, height } }
        entries.set(id, entry)
        descriptors.push(entry.descriptor)
      }
      previous = entries
      apply({ entries, descriptors, animated: props.animated })
    }, { flush: 'post' }))
    onBeforeUnmount(() => {
      active = false
      pending = undefined
      view.clearDataSource()
      for (const cell of cells.values()) release(cell)
      cells.clear()
    })
    return () => h('nitro-native', { view, ref: props.hostRef, ...interaction(props), style: snapshotStyle(props.style), layout: { flexGrow: 1, ...props.layout } })
  },
})

export const ListView = defineComponent({
  name: 'ListView',
  props: listProps,
  setup(props, { expose, slots }) {
    const hostRef = exposeNative(expose)
    const generation = ref(0)
    watch([() => props.dataSource, () => props.horizontal], () => { generation.value++ })
    return () => h(ListHost, { ...props, hostRef, key: generation.value }, slots)
  },
})
