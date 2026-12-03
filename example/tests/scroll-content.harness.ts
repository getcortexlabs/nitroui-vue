import { expect, it } from 'nitro-ui-harness'
import { defineComponent, h, shallowRef } from '@vue/runtime-core'
import { ScrollView, ScrollViewContent, Text, type NativeHandle, type ScrollViewHandle, type TextHandle } from '@getcortexlabs/nitroui-vue'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'

it('updates a label inside the same explicit native scroll content and releases both handles', async () => {
  const viewport = shallowRef<ScrollViewHandle | null>(null)
  const content = shallowRef<NativeHandle | null>(null)
  const label = shallowRef<TextHandle | null>(null)
  const Probe = defineComponent({
    props: { caption: { type: String, required: true } },
    setup: props => () => h(ScrollView, { ref: viewport }, () =>
      h(ScrollViewContent, { ref: content, layout: { padding: 8 } }, () => h(Text, { ref: label, text: props.caption }))),
  })
  const screen = await renderVue(Probe, { caption: 'Inbox' })
  const native = content.value!.native!
  expect(viewport.value!.content!.equals(native)).toBe(true)
  expect(label.value!.native!.parent!.equals(native)).toBe(true)
  await screen.rerender({ caption: 'Read' })
  expect(content.value!.native!.equals(native)).toBe(true)
  expect(label.value!.native!.text).toBe('Read')
  const saved = viewport.value!
  await screen.unmount()
  expect(saved.content).toBe(null)
  expect(content.value).toBe(null)
})
