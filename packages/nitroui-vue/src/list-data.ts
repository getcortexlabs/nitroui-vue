import { markRaw, shallowRef, type VNodeChild } from '@vue/runtime-core'

export interface ListItem {
  readonly key: string
  readonly type: string
  readonly width?: number
  readonly height?: number
}
export type ListRenderers<T extends ListItem> = {
  [K in T['type']]: (row: { item: Extract<T, { type: K }>; index: number }) => VNodeChild
}
interface SourceEntry<T> { readonly id: string; readonly item: T; readonly version: number }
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
export class ListDataSource<T extends ListItem> {
  /** @internal Replacing the source creates a new viewport and cell pool. */
  readonly identity = Symbol('ListDataSource')
  private readonly state = shallowRef<{ entries: readonly SourceEntry<T>[]; animated: boolean }>({ entries: [], animated: false })
  private version = 0
  constructor(items: readonly T[] = [], private readonly isContentEqual: (old: T, next: T) => boolean = Object.is) {
    markRaw(this)
    this.replaceData(items)
  }
  get itemCount() { return this.state.value.entries.length }
  /** @internal Read and track the current immutable snapshot. */
  getSnapshot() { return this.state.value }
  getItem(index: number) {
    this.checkIndex(index)
    return this.state.value.entries[index].item
  }
  private checkIndex(index: number, forInsert = false) {
    if (!Number.isInteger(index) || index < 0 || index >= this.itemCount + Number(forInsert)) {
      throw new RangeError('List item index is out of bounds: ' + index)
    }
  }
  private entry(id: string, item: T, old?: SourceEntry<T>): SourceEntry<T> {
    const equal = old && old.id === id && old.item.width === item.width && old.item.height === item.height && this.isContentEqual(old.item, item)
    return { id, item, version: equal ? old.version : ++this.version }
  }
  replaceData(items: readonly T[], animated = false) {
    const previous = new Map(this.state.value.entries.map(entry => [entry.id, entry]))
    const seen = new Set<string>()
    const entries = items.map(item => {
      const id = identity(item)
      if (seen.has(id)) throw new Error('Duplicate list identity: ' + id)
      seen.add(id)
      return this.entry(id, item, previous.get(id))
    })
    this.state.value = { entries, animated }
  }
  private writeItem(index: number, item: T, insert: boolean, animated: boolean) {
    this.checkIndex(index, insert)
    const id = identity(item)
    const entries = this.state.value.entries.slice()
    if (entries.some((entry, i) => entry.id === id && (insert || i !== index))) throw new Error('Duplicate list identity: ' + id)
    entries.splice(index, insert ? 0 : 1, this.entry(id, item, insert ? undefined : entries[index]))
    this.state.value = { entries, animated }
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
    this.state.value = { entries, animated }
  }
  removeItem(index: number, animated = true) {
    this.checkIndex(index)
    const entries = this.state.value.entries.slice()
    entries.splice(index, 1)
    this.state.value = { entries, animated }
  }
}

export function createListDataSource<T extends ListItem>(items: readonly T[] = [], isContentEqual?: (old: T, next: T) => boolean) {
  return new ListDataSource(items, isContentEqual)
}
