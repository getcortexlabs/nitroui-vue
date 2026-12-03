import { defineComponent, h, onUnmounted, watchEffect, type PropType } from '@vue/runtime-core'
import { Application } from 'nitro-ui-renderer/hybrids'
import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { createGesture, interaction, interactionProps } from './gestures'
import { snapshotStyle, type Style } from './style'
import { exposeNative } from './handles'
import type { Layout } from './layout'

interface ButtonAccessibility {
  attach(view: View, label: string, enabled: boolean, activate: () => void): void
  clear(): void
}

export const Pressable = defineComponent({
  name: 'Pressable',
  props: { ...interactionProps, disabled: Boolean, accessibilityLabel: String, style: Object as PropType<Style>, layout: Object as PropType<Layout> },
  emits: { press: () => true },
  setup(props, { slots, emit, expose }) {
    const hostRef = exposeNative(expose)
    const view = Application.createView()
    const tap = createGesture('tap')
    const activate = () => { if (!props.disabled && props.isUserInteractionEnabled !== false) emit('press') }
    tap.onTap = activate
    let accessibility: ButtonAccessibility | undefined
    watchEffect(() => {
      if (props.accessibilityLabel === undefined) { accessibility?.clear(); return }
      if (!accessibility) {
        const Binding = NitroModules.getHybridClass<new () => ButtonAccessibility>('vue.ButtonAccessibility')
        accessibility = new Binding()
      }
      accessibility.attach(view, props.accessibilityLabel, !props.disabled && props.isUserInteractionEnabled !== false, activate)
    })
    watchEffect(() => { tap.isEnabled = !props.disabled })
    onUnmounted(() => {
      accessibility?.clear()
      tap.onTap = undefined
      tap.dispose()
    })
    return () => {
      const input = interaction(props)
      return h('nitro-native', { view, ref: hostRef, container: true, ...input,
        isUserInteractionEnabled: props.disabled && props.accessibilityLabel !== undefined ? false : input.isUserInteractionEnabled,
        gestureRecognizers: [tap, ...(input.gestureRecognizers ?? [])],
        style: snapshotStyle(props.style), layout: { ...props.layout } }, slots.default?.())
    }
  },
})
