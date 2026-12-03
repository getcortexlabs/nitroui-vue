import { createElement } from 'react'
import { nextTick, type Component } from '@vue/runtime-core'
import { render } from 'nitro-ui-harness'
import { VueHost, type ComponentProps } from './react'

/** Render in the official harness window. Each rerender replaces the root props. */
export async function renderVue<C extends Component>(
  component: C,
  ...args: {} extends ComponentProps<NoInfer<C>> ? [props?: ComponentProps<NoInfer<C>>] : [props: ComponentProps<NoInfer<C>>]
) {
  const element = (values?: ComponentProps<C>) => createElement(VueHost, { component, props: { ...values } })
  const handle = await render(element(args[0]))
  await nextTick()
  return {
    async rerender(values: ComponentProps<C>) {
      await handle.rerender(element(values))
      await nextTick()
    },
    async unmount() {
      await handle.unmount()
      await nextTick()
    },
  }
}
