import { createElement, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { defineComponent, h, shallowRef, type Component } from '@vue/runtime-core'
import { View, useRootContext, type ViewRef } from 'nitro-ui-renderer'
import { mountInView } from './renderer'

export type ComponentProps<C> = C extends abstract new (...args: never[]) => { $props: infer P extends object } ? P
  : C extends (props: infer P extends object, ...args: never[]) => unknown ? P : Record<string, unknown>

export function VueHost({ component, props }: { component: Component; props: object }) {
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

/** Render a Vue screen under the original React renderer and navigation providers. */
export function asReactScreen<C extends Component>(component: C): ComponentType<ComponentProps<C>>
export function asReactScreen<C extends Component, P extends object>(component: C, mapProps: (props: P) => ComponentProps<C>): ComponentType<P>
export function asReactScreen<P extends object>(component: Component, mapProps?: (props: P) => object) {
  return function VueScreen(props: P) {
    return createElement(VueHost, { component, props: mapProps ? mapProps(props) : props })
  }
}
