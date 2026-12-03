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

// Downstream apps can use upstream payload maps without importing JSX types.
import { createListDataSource, type ListItem, viewPropsSetters } from '@getcortexlabs/nitroui-vue'
declare module '@getcortexlabs/nitroui-vue' {
  interface ViewPropsExtension { dimmed?: boolean }
}
function checkSourceTypes() {
  type Feed = { note: { body: string }; section: string }
  const source = createListDataSource<Feed>({ isContentEqualByType: {
    note: (a, b) => a.data.body === b.data.body,
    section: (a, b) => a.data === b.data,
  } })
  const note: ListItem<Feed, 'note'> = { type: 'note', key: 'a', data: { body: 'First' } }
  source.insertItem(0, note)
  // @ts-expect-error A section has a string payload.
  source.updateItem(0, { type: 'section', key: 'a', data: { body: 'First' } })
  viewPropsSetters.dimmed = (view, value) => { view.opacity = value ? 0.5 : 1 }
}

import { asReactScreen } from '@getcortexlabs/nitroui-vue/react'
import { createElement } from 'react'
function checkReactScreenProps() {
  const Direct = asReactScreen(Caption)
  createElement(Direct, { title: 'Inbox' })
  // @ts-expect-error The Vue screen requires a string title.
  createElement(Direct, { title: 3 })
  const Mapped = asReactScreen(Caption, ({ route }: { route: { name: string } }) => ({ title: route.name }))
  createElement(Mapped, { route: { name: 'Inbox' } })
}
