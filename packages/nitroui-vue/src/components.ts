import { defineComponent, h, type PropType } from '@vue/runtime-core'
import type { Label, ScrollView as NativeScrollView, TextInput as NativeInput } from 'nitro-ui-renderer/hybrids'
import type { Layout } from './layout'
import { snapshotStyle, type Style, type SharedStyle } from './style'
import { exposeNative } from './handles'

const layoutProp = Object as PropType<Layout>
const sharedStyleProp = Object as PropType<SharedStyle>

function hostProps(props: { layout?: Layout; style?: Style }) {
  return { ...props, layout: props.layout && { ...props.layout }, style: snapshotStyle(props.style) }
}

export const View = defineComponent({
  name: 'View', inheritAttrs: false,
  props: { layout: layoutProp, style: Object as PropType<Style> },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative(expose)
    return () => h('nitro-view', { ...hostProps(props), ref: hostRef }, slots.default?.())
  },
})

export const Text = defineComponent({
  name: 'Text', inheritAttrs: false,
  props: { layout: layoutProp, style: sharedStyleProp, fontSize: Number },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative<Label>(expose)
    return () => h('nitro-text', { ...hostProps(props), ref: hostRef }, slots.default?.())
  },
})

export const ScrollView = defineComponent({
  name: 'ScrollView', inheritAttrs: false,
  props: { layout: layoutProp, style: sharedStyleProp },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative<NativeScrollView>(expose)
    return () => h('nitro-scroll', { ref: hostRef, style: snapshotStyle(props.style), layout: { flexGrow: 1, overflow: 'scroll', ...props.layout } }, [
      h('nitro-scroll-content', null, slots.default?.()),
    ])
  },
})

export const TextInput = defineComponent({
  name: 'TextInput',
  props: { style: sharedStyleProp, modelValue: String, placeholder: String, layout: layoutProp },
  emits: ['update:modelValue'],
  setup(props, { emit, expose }) {
    const hostRef = exposeNative<NativeInput>(expose)
    const onEdit = (text: string) => emit('update:modelValue', text)
    return () => h('nitro-input', { ...hostProps(props), ref: hostRef, onEdit })
  },
})
