import { defineComponent, h, inject, watch, type PropType } from '@vue/runtime-core'
import type { Label, ScrollView as NativeScrollView, ScrollViewContent, TextInput as NativeInput } from 'nitro-ui-renderer/hybrids'
import { tabFocusKey } from './controller'
import { interaction, interactionProps } from './gestures'
import type { Layout } from './layout'
import { snapshotStyle, type Style, type SharedStyle } from './style'
import { exposeNative, nativeTarget } from './handles'

export type TextInputChange = Parameters<Parameters<NativeInput['addOnTextChangedListener']>[0]>[0]
export type BeforeTextChange = NonNullable<Parameters<NativeInput['setOnBeforeTextChange']>[0]>
export type TextInputEdit = Parameters<BeforeTextChange>[0]

const layoutProp = Object as PropType<Layout>
const sharedStyleProp = Object as PropType<SharedStyle>

function hostProps(props: { layout?: Layout; style?: Style } & Parameters<typeof interaction>[0]) {
  return { ...props, ...interaction(props), layout: props.layout && { ...props.layout }, style: snapshotStyle(props.style) }
}

export const View = defineComponent({
  name: 'View', inheritAttrs: false,
  props: { ...interactionProps, layout: layoutProp, style: Object as PropType<Style> },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative(expose)
    return () => h('nitro-view', { ...hostProps(props), ref: hostRef }, slots.default?.())
  },
})

export const Text = defineComponent({
  name: 'Text', inheritAttrs: false,
  props: {
    ...interactionProps, layout: layoutProp, style: sharedStyleProp, text: String, color: [String, Number], fontSize: Number,
    fontWeight: String as PropType<Label['fontWeight']>, font: String, lineHeight: Number,
    textAlign: String as PropType<Label['textAlign']>, numberOfLines: Number,
    ellipsizeMode: String as PropType<Label['ellipsizeMode']>,
  },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative<Label>(expose)
    return () => h('nitro-text', { ...hostProps(props), ref: hostRef }, props.text ?? slots.default?.())
  },
})

export const ScrollView = defineComponent({
  name: 'ScrollView', inheritAttrs: false,
  props: {
    ...interactionProps, layout: layoutProp, style: sharedStyleProp, contentLayout: layoutProp, contentStyle: sharedStyleProp,
    showsVerticalScrollIndicator: { type: Boolean, default: true },
    showsHorizontalScrollIndicator: { type: Boolean, default: true },
    contentInsetAdjustmentBehavior: { type: String as PropType<NativeScrollView['contentInsetAdjustmentBehavior']>, default: 'automatic' },
    isNestedScrollingEnabled: Boolean,
  },
  setup(props, { slots, expose }) {
    const viewport = nativeTarget<NativeScrollView>(), content = nativeTarget<ScrollViewContent>()
    expose({ native: viewport.target, content: content.target })
    return () => h('nitro-scroll', {
      ref: viewport.bind, ...interaction(props), style: snapshotStyle(props.style), layout: { flexGrow: 1, overflow: 'scroll', ...props.layout },
      showsVerticalScrollIndicator: props.showsVerticalScrollIndicator,
      showsHorizontalScrollIndicator: props.showsHorizontalScrollIndicator,
      contentInsetAdjustmentBehavior: props.contentInsetAdjustmentBehavior,
      isNestedScrollingEnabled: props.isNestedScrollingEnabled,
    }, [h('nitro-scroll-content', {
      ref: content.bind, layout: props.contentLayout && { ...props.contentLayout }, style: snapshotStyle(props.contentStyle),
    }, slots.default?.())])
  },
})

export const TextInput = defineComponent({
  name: 'TextInput',
  props: {
    ...interactionProps, style: sharedStyleProp, layout: layoutProp, modelValue: String, defaultValue: String,
    placeholder: String, multiline: Boolean,
    onBeforeTextChange: Function as PropType<BeforeTextChange>,
    onSelectionChanged: Function as PropType<(change: TextInputChange) => void>,
  },
  emits: {
    'update:modelValue': (_text: string) => true,
    textChanged: (_change: TextInputChange) => true,
  },
  setup(props, { emit, expose }) {
    const input = nativeTarget<NativeInput>()
    expose({ native: input.target })
    const tabFocus = inject(tabFocusKey, null)
    // UIKit otherwise scrolls a returning tab back to its former first responder.
    if (tabFocus) watch(tabFocus, focused => {
      if (!focused && input.target.value?.isFocused) input.target.value.blur()
    }, { flush: 'sync' })
    function onEdit(change: TextInputChange) {
      emit('update:modelValue', change.text)
      emit('textChanged', change)
    }
    return () => h('nitro-input', { ...hostProps(props), key: Number(props.multiline), ref: input.bind, onEdit })
  },
})
