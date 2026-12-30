import { createElement, useLayoutEffect, useRef, useState, type ComponentType } from 'react'
import { defineComponent, h, inject, provide, shallowRef, type Component, type InjectionKey, type ShallowRef } from '@vue/runtime-core'
import { View, useRootContext, useWindowScene, type ViewRef } from 'nitro-ui-renderer'
import type { WindowScene } from 'nitro-ui-renderer/hybrids'
import { mountInView } from './renderer'

export type ComponentProps<C> = C extends abstract new (...args: never[]) => { $props: infer P extends object } ? P
  : C extends (props: infer P extends object, ...args: never[]) => unknown ? P : Record<string, unknown>

const screenPropsKey: InjectionKey<Readonly<ShallowRef<object>>> = Symbol('original screen props')

/** Access the original navigator props from a Vue screen or any of its descendants. */
export function useReactScreenProps<P extends object>() {
  const props = inject(screenPropsKey)
  if (!props) throw new Error('useReactScreenProps requires a screen mounted with asReactScreen.')
  return props as Readonly<ShallowRef<P>>
}

// The original hook throws when the embedding root was created without a scene.
function useOptionalScene(): WindowScene | undefined {
  try { return useWindowScene() } catch { return undefined }
}

export function VueHost({ component, props, screenProps }: { component: Component; props: object; screenProps?: object }) {
  const controller = useRootContext()
  const scene = useOptionalScene()
  const container = useRef<ViewRef>(null)
  const [values] = useState(() => shallowRef(props))
  const [original] = useState(() => shallowRef(screenProps))
  useLayoutEffect(() => {
    const root = defineComponent(() => {
      if (original.value) provide(screenPropsKey, original as ShallowRef<object>)
      return () => h(component, values.value)
    })
    const app = mountInView(root, controller, container.current!, scene)
    return () => app.unmount()
  }, [component, controller, scene, values, original])
  useLayoutEffect(() => {
    original.value = screenProps
    values.value = props
  }, [props, screenProps, values, original])
  return createElement(View, { ref: container, layout: { flex: 1 } })
}

/** Render a Vue screen under the original React renderer and navigation providers. */
export function asReactScreen<C extends Component>(component: C): ComponentType<ComponentProps<C>>
export function asReactScreen<C extends Component, P extends object>(component: C, mapProps: (props: P) => ComponentProps<C>): ComponentType<P>
export function asReactScreen<P extends object>(component: Component, mapProps?: (props: P) => object) {
  return function VueScreen(props: P) {
    return createElement(VueHost, { component, props: mapProps ? mapProps(props) : props, screenProps: props })
  }
}
