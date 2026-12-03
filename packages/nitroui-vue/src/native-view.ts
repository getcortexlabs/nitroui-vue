import { defineComponent, h, type ComponentObjectPropsOptions, type ExtractPropTypes, type ExtractPublicPropTypes, type PropType } from '@vue/runtime-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { interaction, interactionProps } from './gestures'
import { exposeNative } from './handles'
import type { Layout } from './layout'
import { snapshotStyle, type SharedStyle } from './style'

const sharedProps = {
  ...interactionProps,
  layout: Object as PropType<Layout>,
  style: Object as PropType<SharedStyle>,
}

type NativeSetters<V, Values> = { [K in keyof Values]-?: (view: V, value: Values[K]) => void }

function applyNativeProps<V, Values>(view: V, setters: NativeSetters<V, Values>, keys: readonly (keyof Values)[], next: Values, previous?: Values) {
  let changed = false
  for (const key of keys) {
    if (previous && Object.is(next[key], previous[key])) continue
    setters[key](view, next[key])
    changed = true
  }
  return changed
}

/** Define an importable Vue component backed by one native view per mounted instance. */
export function defineNativeView<V extends View, const P extends ComponentObjectPropsOptions>(options: {
  name: string
  create: () => V
  props: P
  setters: NativeSetters<V, ExtractPropTypes<P>>
}) {
  type Values = ExtractPropTypes<P>
  type PublicProps = ExtractPublicPropTypes<typeof sharedProps> & ExtractPublicPropTypes<P>
  const keys = Object.keys(options.props) as (keyof Values & string)[]
  for (const key of keys) {
    if (Object.hasOwn(sharedProps, key)) throw new Error(`Native view prop "${key}" is already provided by the renderer.`)
  }
  const declarations = { ...sharedProps, ...options.props }
  return defineComponent<PublicProps>((props, { slots, expose }) => {
    const view = options.create()
    const bind = exposeNative<V>(expose)
    // Vue has applied defaults and Boolean casting before setup.
    const resolved = props as PublicProps & Values
    let previous: Values | undefined
    return () => {
      const values: Values = { ...resolved }
      function commitNativeProps() {
        const changed = applyNativeProps(view, options.setters, keys, values, previous)
        previous = values
        return changed
      }
      return h('nitro-native', {
        view, ref: bind, commitNativeProps, ...interaction(props),
        layout: { ...props.layout }, style: snapshotStyle(props.style),
      }, slots.default?.())
    }
  }, { name: options.name, inheritAttrs: false, props: declarations as ComponentObjectPropsOptions<PublicProps> })
}
