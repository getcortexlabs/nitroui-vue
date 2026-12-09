import { cloneVNode, Comment, defineComponent, Fragment, h, inject, watch, type PropType, type VNode } from '@vue/runtime-core'
import type { Label, ScrollView as NativeScrollView, ScrollViewContent as NativeContent, TextInput as NativeInput } from 'nitro-ui-renderer/hybrids'
import { tabFocusKey } from './controller'
import { interaction, interactionProps } from './gestures'
import type { Layout } from './layout'
import { snapshotStyle, type Style, type SharedStyle } from './style'
import { exposeNative, nativeTarget } from './handles'
import { useScrollListener, type ScrollHandler } from './scroll'

export type IOSTextRenderer = Label['iosRenderer']

export type TextInputChange = Parameters<Parameters<NativeInput['addOnTextChangedListener']>[0]>[0]
export type BeforeTextChange = NonNullable<Parameters<NativeInput['setOnBeforeTextChange']>[0]>
export type TextInputEdit = Parameters<BeforeTextChange>[0]

const layoutProp = Object as PropType<Layout>
const sharedStyleProp = Object as PropType<SharedStyle>

function hostProps(props: { layout?: Layout; style?: Style } & Parameters<typeof interaction>[0]) {
  return { ...interaction(props), layout: props.layout && { ...props.layout }, style: snapshotStyle(props.style) }
}

export const View = defineComponent({
  name: 'View',
  props: { ...interactionProps, layout: layoutProp, style: Object as PropType<Style> },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative(expose)
    return () => h('nitro-view', { ...hostProps(props), ref: hostRef }, slots.default?.())
  },
})

const NativeText = defineComponent({
  name: 'Text',
  props: {
    ...interactionProps, layout: layoutProp, style: sharedStyleProp, text: String, color: [String, Number], fontSize: Number,
    fontWeight: String as PropType<Label['fontWeight']>, font: String, lineHeight: Number,
    textAlign: String as PropType<Label['textAlign']>, numberOfLines: Number, iosRenderer: String as PropType<IOSTextRenderer>,
    ellipsizeMode: String as PropType<Label['ellipsizeMode']>,
  },
  setup(props, { slots, expose }) {
    const hostRef = exposeNative<Label>(expose)
    return () => {
      if (props.iosRenderer === 'core-text' && props.numberOfLines !== 1) throw new RangeError('Core Text requires numberOfLines=1.')
      return h('nitro-text', { ...hostProps(props), ref: hostRef, iosRenderer: props.iosRenderer,
        color: props.color, fontSize: props.fontSize, fontWeight: props.fontWeight, font: props.font, lineHeight: props.lineHeight,
        textAlign: props.textAlign, numberOfLines: props.numberOfLines, ellipsizeMode: props.ellipsizeMode,
      }, props.text ?? slots.default?.())
    }
  },
})

type TextInstance = InstanceType<typeof NativeText>
type TextProps = Omit<TextInstance['$props'], 'iosRenderer' | 'numberOfLines'> & (
  { iosRenderer?: 'label'; numberOfLines?: number } | { iosRenderer: 'core-text'; numberOfLines: 1 }
)
export const Text = NativeText as { [K in keyof typeof NativeText]: typeof NativeText[K] } &
  (new () => Omit<TextInstance, '$props'> & { $props: TextProps })

export const ScrollViewContent = defineComponent({
  name: 'ScrollViewContent',
  props: { ...interactionProps, layout: layoutProp, style: sharedStyleProp,
    bindContent: Function as PropType<(element: unknown) => void> },
  setup(props, { slots, expose }) {
    const bind = exposeNative<NativeContent>(expose)
    const bindBoth = (element: unknown) => { bind(element); props.bindContent?.(element) }
    return () => h('nitro-scroll-content', { ...hostProps(props), ref: bindBoth }, slots.default?.())
  },
})

function explicitContent(nodes: VNode[]): VNode | undefined {
  const children = nodes.filter(node => node.type !== Comment)
  if (children.length !== 1) return
  const child = children[0]
  if (child.type === Fragment && Array.isArray(child.children)) return explicitContent(child.children as VNode[])
  return child.type === ScrollViewContent ? child : undefined
}

export const ScrollView = defineComponent({
  name: 'ScrollView',
  props: {
    ...interactionProps, layout: layoutProp, style: sharedStyleProp, contentLayout: layoutProp, contentStyle: sharedStyleProp,
    showsVerticalScrollIndicator: { type: Boolean, default: true },
    showsHorizontalScrollIndicator: { type: Boolean, default: true },
    contentInsetAdjustmentBehavior: { type: String as PropType<NativeScrollView['contentInsetAdjustmentBehavior']>, default: 'automatic' },
    isNestedScrollingEnabled: Boolean, onScroll: Function as PropType<ScrollHandler>,
  },
  setup(props, { slots, expose }) {
    const viewport = nativeTarget<NativeScrollView>(), content = nativeTarget<NativeContent>()
    useScrollListener(() => viewport.target.value, () => props.onScroll)
    expose({ native: viewport.target, content: content.target })
    return () => {
      const children = slots.default?.() ?? []
      const explicit = explicitContent(children)
      const contentNode = explicit
        ? cloneVNode(explicit, { bindContent: content.bind, layout: { ...props.contentLayout, ...explicit.props?.layout },
          style: { ...props.contentStyle, ...explicit.props?.style } })
        : h('nitro-scroll-content', { ref: content.bind, layout: props.contentLayout && { ...props.contentLayout },
          style: snapshotStyle(props.contentStyle) }, children)
      return h('nitro-scroll', {
        ref: viewport.bind, ...interaction(props), style: snapshotStyle(props.style), layout: { flexGrow: 1, overflow: 'scroll', ...props.layout },
        showsVerticalScrollIndicator: props.showsVerticalScrollIndicator,
        showsHorizontalScrollIndicator: props.showsHorizontalScrollIndicator,
        contentInsetAdjustmentBehavior: props.contentInsetAdjustmentBehavior,
        isNestedScrollingEnabled: props.isNestedScrollingEnabled,
      }, [contentNode])
    }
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
    return () => h('nitro-input', { ...hostProps(props), key: Number(props.multiline), ref: input.bind, onEdit,
      multiline: props.multiline, modelValue: props.modelValue, defaultValue: props.defaultValue,
      placeholder: props.placeholder, onBeforeTextChange: props.onBeforeTextChange, onSelectionChanged: props.onSelectionChanged })
  },
})
