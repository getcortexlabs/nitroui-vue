import { defineComponent, h, onUnmounted, watchEffect, type PropType } from '@vue/runtime-core'
import { Application } from 'nitro-ui-renderer/hybrids'
import { createGesture, interaction, interactionProps } from './gestures'
import { snapshotStyle, type Style } from './style'
import { exposeNative } from './handles'
import type { Layout } from './layout'

export const Pressable = defineComponent({
  name: 'Pressable',
  props: { ...interactionProps, disabled: Boolean, style: Object as PropType<Style>, layout: Object as PropType<Layout> },
  emits: { press: () => true },
  setup(props, { slots, emit, expose }) {
    const hostRef = exposeNative(expose)
    const view = Application.createView()
    const tap = createGesture('tap')
    tap.onTap = () => { if (!props.disabled) emit('press') }
    watchEffect(() => { tap.isEnabled = !props.disabled })
    onUnmounted(() => {
      tap.onTap = undefined
      tap.dispose()
    })
    return () => {
      const input = interaction(props)
      return h('nitro-native', { view, ref: hostRef, container: true, ...input, gestureRecognizers: [tap, ...(input.gestureRecognizers ?? [])],
        style: snapshotStyle(props.style), layout: { ...props.layout } }, slots.default?.())
    }
  },
})
