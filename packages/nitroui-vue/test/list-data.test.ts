import { expect, test } from 'bun:test'
import { createListDataSource, type ListItem } from '../src/list-data'

interface Row extends ListItem { title: string }
const header: Row = { type: 'header', key: 'a', title: 'Today' }
const note: Row = { type: 'note', key: 'a', title: 'First' }

test('mixed rows retain versions across moves and equal replacements, including overlapping keys', () => {
  const source = createListDataSource([header, note], (a, b) => a.title === b.title)
  const versions = () => source.getSnapshot().entries.map(e => e.version)
  const [h, n] = versions()
  expect(source.getSnapshot().animated).toBe(false)
  expect(source.getSnapshot().entries[0].id).not.toBe(source.getSnapshot().entries[1].id)
  source.moveItem(1, 0)
  expect(versions()).toEqual([n, h])
  expect(source.getSnapshot().animated).toBe(true)
  source.replaceData([{ ...note }, { ...header }], true)
  expect(versions()).toEqual([n, h])
  source.updateItem(0, { ...note, title: 'Changed' }, false)
  expect(versions()[0]).toBeGreaterThan(n)
  expect(source.getSnapshot().animated).toBe(false)
  const changed = versions()[0]
  source.updateItem(0, { ...source.getItem(0), height: 60 })
  expect(versions()[0]).toBeGreaterThan(changed)
  const resized = versions()[0]
  source.updateItem(0, { ...source.getItem(0), width: 110 })
  expect(versions()[0]).toBeGreaterThan(resized)
  expect(versions()[1]).toBe(h)
  source.insertItem(2, { ...note, key: 'another' })
  expect(source.itemCount).toBe(3)
  source.removeItem(1)
  expect(source.getItem(1).key).toBe('another')
})

test('invalid edits leave the last published list and its identities intact', () => {
  const source = createListDataSource([header, note])
  const original = source.getSnapshot()
  const invalid = [
    () => source.insertItem(1, note),
    () => source.updateItem(0, note),
    () => source.replaceData([header, header]),
    () => source.updateItem(0, { ...header, height: NaN }),
    () => source.updateItem(0, { ...header, width: -1 }),
    () => source.removeItem(-1),
    () => source.moveItem(0, 2),
    () => source.insertItem(0.5, note),
  ]
  for (const write of invalid) {
    expect(write).toThrow()
    expect(source.getSnapshot()).toBe(original)
  }
})

test('payload maps compare by type and dimensions, and notify subscribers of the newest committed state', () => {
  const source = createListDataSource<{ note: string; header: number }>({
    isContentEqualByType: { note: (a, b) => a.data === b.data },
  })
  const rows = [{ type: 'note', key: 'a', data: 'First' }, { type: 'header', key: 'a', data: 1 }] as const
  source.replaceData(rows)
  const [first, second] = source.getSnapshot().entries
  source.replaceData([...rows])
  expect(source.getSnapshot().entries[0].version).toBe(first.version)
  expect(source.getSnapshot().entries[1].version).toBeGreaterThan(second.version)
  const seen: number[] = []
  source.subscribe(snapshot => { if (snapshot.entries.length === 1) source.release() })
  const off = source.subscribe(snapshot => seen.push(snapshot.entries.length))
  source.removeItem(1)
  expect(seen).toEqual([0])
  source.release()
  off()
  expect(source.itemCount).toBe(0)
  expect(() => source.getItem(0)).toThrow('released')
  expect(() => source.replaceData(rows)).toThrow('released')
  expect(() => source.subscribe(() => {})).toThrow('released')
})

test('the default SDK configuration refreshes rows while the array overload retains identical objects', () => {
  const row = { type: 'note', key: 'one', data: 'First' } as const
  const configured = createListDataSource<{ note: string }>()
  const array = createListDataSource([row])
  configured.replaceData([row])
  for (const [source, retains] of [[configured, false], [array, true]] as const) {
    const previous = source.getSnapshot().entries[0].version
    source.replaceData([row])
    expect(source.getSnapshot().entries[0].version === previous).toBe(retains)
  }
})
