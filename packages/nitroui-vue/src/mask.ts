import { defineComponent, h, type PropType, type VNodeChild } from '@vue/runtime-core'
import { MaskedView as MaskHost } from 'nitro-ui-renderer/hybrids'
import { exposeNative, type NativeHandle } from './handles'
import { interaction, interactionProps } from './gestures'
import type { Layout } from './layout'
import { snapshotStyle, type SharedStyle } from './style'
import { View } from './components'

export type MaskedViewHandle = NativeHandle<MaskHost>
const props = { ...interactionProps, layout: Object as PropType<Layout>, style: Object as PropType<SharedStyle> }
export const NativeMaskedView = defineComponent({
  name: 'NativeMaskedView', props,
  setup(props, { slots, expose }) {
    const view = new MaskHost()
    const ref = exposeNative<MaskHost>(expose)
    return () => h('nitro-native', { view, ref, ...interaction(props), layout: { ...props.layout }, style: snapshotStyle(props.style) }, slots.default?.())
  },
})
export const MaskedView = defineComponent({
  name: 'MaskedView', props: { ...props, maskElement: null as unknown as PropType<VNodeChild> },
  setup(props, { slots, expose }) {
    const view = new MaskHost()
    const ref = exposeNative<MaskHost>(expose)
    return () => h('nitro-native', { view, ref, ...interaction(props), layout: { ...props.layout }, style: snapshotStyle(props.style) }, [
      h(View, { key: 'mask', isUserInteractionEnabled: false, layout: { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } }, slots.mask ?? (() => props.maskElement)),
      ...((slots.content ?? slots.default)?.() ?? []),
    ])
  },
})
