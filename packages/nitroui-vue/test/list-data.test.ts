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
