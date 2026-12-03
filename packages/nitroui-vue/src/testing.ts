// The upstream test runner owns the window and its React tree. Only this test
// entry point depends on that tree; the child container belongs entirely to Vue.
import { createElement, useLayoutEffect, useRef, useState } from 'react'
import { defineComponent, h, nextTick, shallowRef, type Component } from '@vue/runtime-core'
import { render } from 'nitro-ui-harness'
import { View, useRootContext, type ViewRef } from 'nitro-ui-renderer'
import { mountInView } from './renderer'

type TestProps = object

function VueTestHost({ component, props }: { component: Component; props: TestProps }) {
  const controller = useRootContext()
  const container = useRef<ViewRef>(null)
  const [values] = useState(() => shallowRef(props))
  useLayoutEffect(() => {
    const app = mountInView(defineComponent(() => () => h(component, values.value)), controller, container.current!)
    return () => app.unmount()
  }, [component, controller, values])
  useLayoutEffect(() => { values.value = props }, [props, values])
  return createElement(View, { ref: container, layout: { flex: 1 } })
}

/** Render in the official harness window. Each rerender replaces the root props. */
export async function renderVue<C extends Component>(
  component: C,
  ...args: {} extends ComponentProps<NoInfer<C>> ? [props?: ComponentProps<NoInfer<C>>] : [props: ComponentProps<NoInfer<C>>]
) {
  const element = (values?: ComponentProps<C>) => createElement(VueTestHost, { component, props: { ...values } })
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

type ComponentProps<C> = C extends abstract new (...args: never[]) => { $props: infer P extends object } ? P
  : C extends (props: infer P extends object, ...args: never[]) => unknown ? P : Record<string, unknown>
