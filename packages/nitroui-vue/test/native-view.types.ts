import { Label } from 'nitro-ui-renderer/hybrids'
import { defineNativeView } from '@getcortexlabs/nitroui-vue'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'

const Caption = defineNativeView({
  name: 'Caption',
  create: () => new Label(),
  props: { title: { type: String, required: true }, size: { type: Number, default: 16 } },
  setters: {
    title: (view, value) => { view.text = value },
    size: (view, value) => { view.fontSize = value },
  },
})

async function checkRenderProps() {
  const screen = await renderVue(Caption, { title: 'Inbox' })
  await screen.rerender({ title: 'Archive', size: 18 })
  // @ts-expect-error The required title is missing.
  await renderVue(Caption)
  // @ts-expect-error A size must be numeric.
  await screen.rerender({ title: 'Inbox', size: '18' })
}
