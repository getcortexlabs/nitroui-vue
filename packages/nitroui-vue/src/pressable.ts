import { defineComponent, h, onBeforeUnmount, watchEffect, type PropType } from '@vue/runtime-core'
import { Application, type View } from 'nitro-ui-renderer/hybrids'
import { NitroModules } from 'nitro-core'
import { snapshotStyle, type Style } from './style'
import { exposeNative } from './handles'
import type { Layout } from './layout'

type TapGesture = NonNullable<Parameters<View['setGestureRecognizers']>[0]>[number] & { onTap?: () => void }

export const Pressable = defineComponent({
  name: 'Pressable',
  props: { disabled: Boolean, style: Object as PropType<Style>, layout: Object as PropType<Layout> },
  emits: { press: () => true },
  setup(props, { slots, emit, expose }) {
    const hostRef = exposeNative(expose)
    const view = Application.createView()
    const Tap = NitroModules.getHybridClass<new () => TapGesture>('renderer.TapGestureRecognizer')
    const tap = new Tap()
    tap.onTap = () => { if (!props.disabled) emit('press') }
    watchEffect(() => { tap.isEnabled = !props.disabled })
    view.setGestureRecognizers([tap])
    onBeforeUnmount(() => {
      view.setGestureRecognizers([])
      tap.onTap = undefined
      tap.dispose()
    })
    return () => h('nitro-native', { view, ref: hostRef, container: true, style: snapshotStyle(props.style), layout: { ...props.layout } }, slots.default?.())
  },
})
