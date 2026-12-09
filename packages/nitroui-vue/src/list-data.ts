import { markRaw, shallowRef, type VNodeChild } from '@vue/runtime-core'

interface RowIdentity {
  readonly key: string
  readonly type: string
  readonly width?: number
  readonly height?: number
}
/** Use a payload map for typed data, or supply a flat discriminated row to a source directly. */
export type ListItem<Types = never, K extends keyof Types & string = keyof Types & string> =
  [Types] extends [never] ? RowIdentity : {
    [Kind in K]: RowIdentity & { readonly type: Kind; readonly data: Types[Kind] }
  }[K]
type SourceRow<T> = [T] extends [RowIdentity] ? T : ListItem<T>
type ByKind<T, K> = T extends { type: infer Kind } ? K extends Kind ? T : never : never
type RenderersFor<T extends RowIdentity> = {
  [K in T['type']]: (row: { item: ByKind<T, K>; index: number }) => VNodeChild
}
export type ListRenderers<T> = RenderersFor<SourceRow<T>>
export interface SourceEntry<T> { readonly id: string; readonly item: T; readonly version: number }
export interface ListSnapshot<T> { readonly entries: readonly SourceEntry<T>[]; readonly animated: boolean }
export interface ReadableListSource<T> {
  getSnapshot(): ListSnapshot<T>
  subscribe(listener: (snapshot: ListSnapshot<T>) => void): () => void
}
type Compare<T> = (old: T, next: T) => boolean
type ConfigFor<T extends RowIdentity> = {
  isContentEqualByType?: { [K in T['type']]?: Compare<ByKind<T, K>> }
}
export type ListDataSourceConfig<T> = ConfigFor<SourceRow<T>>
export function listItemId(type: string, key: string) { return JSON.stringify([type, key]) }
function identity(item: ListItem) {
  if (typeof item.key !== 'string' || typeof item.type !== 'string' || !item.type) {
    throw new TypeError('List items require a string key and a non-empty type.')
  }
  for (const size of [item.width, item.height]) {
    if (size !== undefined && (!Number.isFinite(size) || size < 0)) throw new RangeError('List item dimensions must be finite and non-negative.')
  }
  return listItemId(item.type, item.key)
}

/** A caller-owned sequence of immutable rows. Each attached Vue list observes the same commits. */
class RowSource<T extends RowIdentity> {
  /** @internal Replacing the source creates a new viewport and cell pool. */
  readonly identity = Symbol('ListDataSource')
  private readonly state = shallowRef<ListSnapshot<T>>({ entries: [], animated: false })
  private version = 0
  private released = false
  private readonly listeners = new Set<(snapshot: ListSnapshot<T>) => void>()
  private compare?: Compare<T>
  constructor(itemsOrConfig: readonly T[] | ConfigFor<T> = {}, compare: Compare<T> = Object.is) {
    markRaw(this)
    if (Array.isArray(itemsOrConfig)) {
      this.compare = compare
      if (itemsOrConfig.length) this.replaceData(itemsOrConfig)
    } else if ((itemsOrConfig as ConfigFor<T>).isContentEqualByType) {
      const config = itemsOrConfig as ConfigFor<T>
      this.compare = (old, next) => {
        const predicates = config.isContentEqualByType
        if (!predicates || !Object.hasOwn(predicates, next.type)) return false
        const predicate = predicates[next.type as T['type']] as Compare<T> | undefined
        return predicate?.(old, next) ?? false
      }
    }
  }
  private ensureActive() {
    if (this.released) throw new Error('ListDataSource has been released.')
  }
  subscribe(listener: (snapshot: ListSnapshot<T>) => void) {
    this.ensureActive()
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  private publish(entries: readonly SourceEntry<T>[], animated: boolean) {
    const snapshot = { entries, animated }
    const listeners = [...this.listeners]
    if (this.released) this.listeners.clear()
    this.state.value = snapshot
    for (const listener of listeners) {
      if (this.state.value !== snapshot) break
      if (this.released || this.listeners.has(listener)) listener(snapshot)
    }
  }
  release() {
    if (this.released) return
    this.released = true
    this.compare = undefined
    this.publish([], false)
  }
  get itemCount() { return this.state.value.entries.length }
  /** @internal Read and track the current immutable snapshot. */
  getSnapshot() { return this.state.value }
  getItem(index: number) {
    this.checkIndex(index)
    return this.state.value.entries[index].item
  }
  private checkIndex(index: number, forInsert = false) {
    this.ensureActive()
    if (!Number.isInteger(index) || index < 0 || index >= this.itemCount + Number(forInsert)) {
      throw new RangeError('List item index is out of bounds: ' + index)
    }
  }
  private entry(id: string, item: T, old?: SourceEntry<T>): SourceEntry<T> {
    const equal = old && old.id === id && old.item.width === item.width && old.item.height === item.height && this.compare?.(old.item, item)
    return { id, item, version: equal ? old.version : ++this.version }
  }
  replaceData(items: readonly T[], animated = false) {
    this.ensureActive()
    const previous = this.compare && this.state.value.entries
    let byId: Map<string, SourceEntry<T>> | undefined
    const seen = new Set<string>()
    const entries = items.map((item, index) => {
      const id = identity(item)
      if (seen.has(id)) throw new Error('Duplicate list identity: ' + id)
      seen.add(id)
      let old = previous?.[index]
      if (old?.id !== id && previous?.length) {
        if (!byId) {
          byId = new Map()
          for (const row of previous) byId.set(row.id, row)
        }
        old = byId.get(id)
      }
      return this.entry(id, item, old)
    })
    this.publish(entries, animated)
  }
  private writeItem(index: number, item: T, insert: boolean, animated: boolean) {
    this.checkIndex(index, insert)
    const id = identity(item)
    const entries = this.state.value.entries.slice()
    if (entries.some((entry, i) => entry.id === id && (insert || i !== index))) throw new Error('Duplicate list identity: ' + id)
    entries.splice(index, insert ? 0 : 1, this.entry(id, item, insert ? undefined : entries[index]))
    this.publish(entries, animated)
  }
  insertItem(index: number, item: T, animated = true) { this.writeItem(index, item, true, animated) }
  updateItem(index: number, item: T, animated = true) { this.writeItem(index, item, false, animated) }
  moveItem(from: number, to: number, animated = true) {
    this.checkIndex(from)
    this.checkIndex(to)
    if (from === to) return
    const entries = this.state.value.entries.slice()
    const [row] = entries.splice(from, 1)
    entries.splice(to, 0, row)
    this.publish(entries, animated)
  }
  removeItem(index: number, animated = true) {
    this.checkIndex(index)
    const entries = this.state.value.entries.slice()
    entries.splice(index, 1)
    this.publish(entries, animated)
  }
}

export type ListDataSource<T = ListItem> = RowSource<SourceRow<T>>
export const ListDataSource: {
  new<T extends ListItem>(items: readonly T[], compare?: Compare<T>): RowSource<T>
  new<T = ListItem>(config?: ListDataSourceConfig<T>): ListDataSource<T>
} = RowSource

export function createListDataSource<T extends ListItem>(items: readonly T[], compare?: Compare<T>): RowSource<T>
export function createListDataSource<T = ListItem>(config?: ListDataSourceConfig<T>): ListDataSource<T>
export function createListDataSource<T extends ListItem>(itemsOrConfig: readonly T[] | ConfigFor<T> = {}, compare?: Compare<T>) {
  return new RowSource(itemsOrConfig, compare)
}
