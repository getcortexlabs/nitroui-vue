import { defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, watch, watchEffect, type AppContext, type PropType, type VNodeChild } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { snapshotStyle, type SharedStyle } from './style'
import { configureViewport, viewportProps, type ListViewport } from './list-viewport'
import { interaction, interactionProps } from './gestures'
import type { ListItem, ReadableListSource, SourceEntry } from './list-data'
import { exposeNative } from './handles'
import type { Layout } from './layout'
import { createHost } from './renderer'

interface Descriptor { id: string; type: string; version: number; width?: number; height?: number }
interface NativeList extends View, ListViewport {
  applySnapshot(items: Descriptor[], animated: boolean, bind: (cell: number, view: View, id: string, index: number) => void, done: () => void): void
  clearDataSource(): void
}
type Snapshot = {
  rows: readonly SourceEntry<any>[]
  typed: boolean
  animated: boolean
  width?: number
  height?: number
  indices?: Map<string, number>
  descriptors?: Descriptor[]
}

function indexOf(snapshot: Snapshot | undefined, id: string, index: number) {
  if (!snapshot) return -1
  if (snapshot.rows[index]?.id === id) return index
  if (!snapshot.indices) {
    snapshot.indices = new Map()
    for (let i = 0; i < snapshot.rows.length; i++) snapshot.indices.set(snapshot.rows[i].id, i)
  }
  return snapshot.indices.get(id) ?? -1
}

function equivalent(previous: Snapshot, next: Snapshot) {
  if (previous.width !== next.width || previous.height !== next.height || previous.rows.length !== next.rows.length) return false
  if (previous.rows === next.rows) return true
  for (let i = 0; i < next.rows.length; i++) {
    const row = next.rows[i], old = previous.rows[i]
    if (row.id !== old.id || row.version !== old.version) return false
  }
  return true
}
const Cell = defineComponent({
  props: { content: { type: Function as PropType<() => VNodeChild>, required: true } },
  setup: props => () => props.content(),
})

const listProps = {
  ...interactionProps, ...viewportProps,
  items: Array as PropType<readonly any[]>,
  itemKey: Function as PropType<(item: any) => string>,
  dataSource: Object as PropType<ReadableListSource<ListItem>>,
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
    const cells = new Map<number, { host: ReturnType<typeof createHost>; id: string; index: number }>()
    const slowTypes = typeof __DEV__ !== 'undefined' && __DEV__ ? new Set<string>() : undefined
    let pending: Snapshot | undefined
    let current: Snapshot | undefined
    let unsubscribe: (() => void) | undefined
    let generation = 0
    let version = 0
    let nativeVersion = 0
    let applying = false
    let active = true
    function release(cell: { host: ReturnType<typeof createHost> }) {
      cell.host.stop()
      cell.host.renderer.render(null, cell.host.root)
    }
    function apply(update: Snapshot) {
      if (current && equivalent(current, update)) {
        // Future binds must see the latest payload even when native has the same versions.
        update.descriptors = current.descriptors
        current = update
        pending = undefined
        return
      }
      if (applying) { pending = update; return }
      let outgoing = current
      current = update
      const revision = ++generation
      applying = true
      const descriptors = update.rows.map(({ id, version, item }, index) => {
        const type = update.typed ? item.type : 'row'
        const width = (update.typed ? item.width : undefined) ?? update.width
        const height = (update.typed ? item.height : undefined) ?? update.height
        const oldIndex = indexOf(outgoing, id, index)
        const old = outgoing?.descriptors?.[oldIndex]
        if (old && outgoing!.rows[oldIndex].version === version && old.width === width && old.height === height && old.type === type) return old
        // Native diffs use this version to decide whether to remeasure a cell.
        return { id, type, width, height, version: ++nativeVersion }
      })
      update.descriptors = descriptors
      view.applySnapshot(descriptors, update.animated, (cellId, container, id, index) => {
        if (!active || generation !== revision) return
        const entry = current!.rows[indexOf(current, id, index)] ?? outgoing?.rows[indexOf(outgoing, id, index)]
        if (!entry) return
        const kind = update.typed ? entry.item.type : 'row'
        const start = slowTypes && !slowTypes.has(kind) ? performance.now() : undefined
        let cell = cells.get(cellId)
        if (!cell || !cell.host.root.native.equals(container)) {
          if (cell) release(cell)
          cell = { host: createHost(container, true), id, index }
          cells.set(cellId, cell)
        }
        cell.id = id
        cell.index = index
        const node = h(Cell, { content: () => {
          let render = slots.default
          if (props.dataSource) {
            const kind = entry.item.type
            const byKind = props.renderers
            if (byKind && Object.hasOwn(byKind, kind)) return byKind[kind]({ item: entry.item, index })
            if (Object.hasOwn(slots, kind) && typeof slots[kind] === 'function') render = slots[kind]
          }
          return render?.({ item: entry.item, index })
        } })
        node.appContext = context
        cell.host.renderer.render(node, cell.host.root)
        cell.host.flushLayout()
        if (start !== undefined && slowTypes) {
          const elapsed = performance.now() - start
          if (elapsed > 1000 / 120) {
            slowTypes.add(kind)
            console.warn(`[ListView] Binding row type "${kind}" at index ${index} took ${elapsed.toFixed(1)} ms. A 120 Hz frame lasts 8.3 ms. Profile this row in Release.`)
          }
        }
      }, () => {
        if (!active || generation !== revision) return
        outgoing = undefined
        for (const [key, cell] of cells) {
          if (indexOf(current, cell.id, cell.index) < 0) { release(cell); cells.delete(key) }
        }
        applying = false
        const next = pending
        pending = undefined
        if (next) apply(next)
      })
    }
    onMounted(() => {
      const source = toRaw(props.dataSource)
      if (source) {
        const snapshot = shallowRef(source.getSnapshot())
        unsubscribe = source.subscribe(next => { snapshot.value = next })
        watchEffect(() => {
          if (props.items || props.itemKey) throw new Error('ListView accepts either dataSource or items and itemKey.')
          const { entries, animated } = snapshot.value
          apply({ rows: entries, animated, typed: true, width: props.itemWidth, height: props.itemHeight })
        }, { flush: 'post' })
        return
      }
      let previous: readonly SourceEntry<any>[] = []
      watchEffect(() => {
        const { items, itemKey } = props
        if (!items || !itemKey) throw new Error('ListView requires items and itemKey or a dataSource.')
        const seen = new Set<string>()
        const rows = items.map((item, index) => {
          const id = itemKey(item)
          if (typeof id !== 'string' || seen.has(id)) throw new Error('ListView itemKey must return a unique string for each row.')
          seen.add(id)
          const old = previous[index]
          return old && old.id === id && old.item === item ? old : { id, item, version: ++version }
        })
        previous = rows
        apply({ rows, animated: props.animated, typed: false, width: props.itemWidth, height: props.itemHeight })
      }, { flush: 'post' })
    })
    onBeforeUnmount(() => {
      active = false
      unsubscribe?.()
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
