import { defineComponent, h, type FunctionalComponent, type PropType } from '@vue/runtime-core'
import type { Layout } from './layout'

interface ViewProps {
  layout?: Layout
}

interface TextProps extends ViewProps {
  fontSize?: number
}

function hostProps(props: ViewProps) {
  // Read reactive layout fields during render and retain their previous values for patching.
  return props.layout ? { ...props, layout: { ...props.layout } } : props
}

export const View: FunctionalComponent<ViewProps> = (props, { slots }) =>
  h('nitro-view', hostProps(props), slots.default?.())

export const Text: FunctionalComponent<TextProps> = (props, { slots }) =>
  h('nitro-text', hostProps(props), slots.default?.())

View.inheritAttrs = false
Text.inheritAttrs = false

export const ScrollView: FunctionalComponent<ViewProps> = (props, { slots }) =>
  h('nitro-scroll', { layout: { flexGrow: 1, ...props.layout } }, [
    h('nitro-scroll-content', null, slots.default?.()),
  ])
ScrollView.inheritAttrs = false

export const TextInput = defineComponent({
  name: 'TextInput',
  props: {
    modelValue: String,
    placeholder: String,
    layout: Object as PropType<Layout>,
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const onEdit = (text: string) => emit('update:modelValue', text)
    return () => h('nitro-input', { ...hostProps(props), onEdit })
  },
})
