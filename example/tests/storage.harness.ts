import { expect, it } from 'nitro-ui-harness'
import { MMKV } from '@getcortexlabs/nitroui-vue/storage'

it('reopens the same MMKV namespace and round-trips native values', () => {
  const store = new MMKV({ id: 'nitroui-vue.harness.storage' })
  store.clearAll()
  try {
    store.set('text', 'Maré 🌊')
    store.set('count', 42.5)
    store.set('enabled', false)
    store.set('bytes', new Uint8Array([0, 127, 255]).buffer)
    const reopened = new MMKV({ id: store.id })
    expect(reopened.length).toBe(4)
    expect(reopened.byteSize > 0).toBe(true)
    expect(reopened.getString('text')).toBe('Maré 🌊')
    expect(reopened.getNumber('count')).toBe(42.5)
    expect(reopened.getBoolean('enabled')).toBe(false)
    expect(Array.from(new Uint8Array(reopened.getBuffer('bytes')!)).join(',')).toBe('0,127,255')
    expect(reopened.getAllKeys().sort().join(',')).toBe('bytes,count,enabled,text')
    expect(reopened.remove('text')).toBe(true)
    expect(store.contains('text')).toBe(false)
    expect(store.getString('text')).toBe(undefined)
  } finally {
    store.clearAll()
    store.trim()
  }
})
