import { createListDataSource } from 'nitro-ui-renderer'
import { expect, it, waitFor } from 'nitro-ui-harness'
import { defineComponent, h, shallowRef } from '@vue/runtime-core'
import { Image, ListView, Text, View, type ImageHandle, type TextHandle } from '@getcortexlabs/nitroui-vue'
import earth from '../src/assets/gallery/earthrise.jpg'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'

it('binds rows from the original SDK into single-line Vue labels and observes later edits', async () => {
  const source = createListDataSource<{ note: string }>({})
  const label = shallowRef<TextHandle | null>(null)
  const set = (text: string) => source.replaceData([{ type: 'note', key: 'first', data: text, height: 48 }])
  set('First')
  const screen = await renderVue(defineComponent(() => () => h(ListView, { dataSource: source, layout: { flex: 1 } }, {
    note: ({ item }: { item: { data: string } }) =>
      h(Text, { ref: label, iosRenderer: 'core-text', numberOfLines: 1, text: item.data }),
  })))
  try {
    await waitFor(() => expect(label.value?.native?.text).toBe('First'))
    expect(label.value!.native!.iosRenderer).toBe('core-text')
    await waitFor(() => expect(label.value?.native?.lineCount).toBe(1))
    set('Second')
    await waitFor(() => expect(label.value?.native?.text).toBe('Second'))
  } finally {
    await screen.unmount()
    source.release()
  }
})

it('updates Android image and shadow options on the retained native views', async () => {
  const image = shallowRef<ImageHandle | null>(null)
  const probe = defineComponent({
    props: { hardware: Boolean },
    setup: props => () => h(View, { layout: { flex: 1 }, style: {
      boxShadow: [{ offsetX: 1, offsetY: 2, blurRadius: 3, color: 'black' }],
      androidBoxShadowRenderer: props.hardware ? 'renderEffect' : undefined,
    } }, () => h(Image, { ref: image, image: earth, androidEnableHardwareBitmap: props.hardware, layout: { width: 160, height: 160 } })),
  })
  const screen = await renderVue(probe, { hardware: true })
  try {
    const view = image.value!.native!
    await waitFor(() => expect(view.getFrame().width).toBe(160))
    expect(view.androidEnableHardwareBitmap).toBe(true)
    await screen.rerender({ hardware: false })
    expect(image.value!.native!.equals(view)).toBe(true)
    expect(view.androidEnableHardwareBitmap).toBe(false)
  } finally { await screen.unmount() }
})

it('delivers the native list offset after scrolling to a new anchor', async () => {
  const items = Array.from({ length: 80 }, (_, index) => String(index))
  let offset = 0
  const anchor = shallowRef<string>()
  const screen = await renderVue(defineComponent(() => () => h(ListView, {
    items, itemKey: String, itemHeight: 72, layout: { flex: 1 },
    anchorItem: anchor.value ? { key: anchor.value } : undefined,
    onScroll: event => { offset = event.contentOffset.y },
  }, { default: ({ item }: { item: string }) => h(Text, { text: item }) })))
  try {
    anchor.value = '70'
    await waitFor(() => expect(offset > 0).toBe(true))
  } finally { await screen.unmount() }
})
