import type { PropType } from '@vue/runtime-core'
import { NitroModules, type HybridObject } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import { defineNativeView } from './native-view'
import { color } from './style'

type Effect = 'regular' | 'clear' | 'none'
type Scheme = 'system' | 'light' | 'dark'
export interface LiquidGlassNativeView extends View {
  effect: Effect
  interactive: boolean
  tintColor: number | undefined
  colorScheme: Scheme
  animated: boolean
  animationDuration: number | undefined
}
export interface LiquidGlassNativeContainer extends View { spacing: number }

const Glass = NitroModules.getHybridClass<{ readonly prototype: HybridObject; readonly isSupported: boolean }>('glass.LiquidGlass')
export const isLiquidGlassSupported = Glass.isSupported

export const LiquidGlassView = defineNativeView({
  name: 'LiquidGlassView',
  create() {
    const Host = NitroModules.getHybridClass<new () => LiquidGlassNativeView>('glass.NativeLiquidGlassView')
    return new Host()
  },
  props: {
    // UIKit applies each effect change immediately using the current animation settings.
    animated: { type: Boolean, default: true },
    animationDuration: Number,
    effect: { type: String as PropType<Effect>, default: 'regular' },
    interactive: Boolean,
    tintColor: [String, Number] as PropType<string | number>,
    colorScheme: { type: String as PropType<Scheme>, default: 'system' },
  },
  setters: {
    effect: (view, value) => { view.effect = value },
    interactive: (view, value) => { view.interactive = value },
    tintColor: (view, value) => { view.tintColor = color(value) },
    colorScheme: (view, value) => { view.colorScheme = value },
    animated: (view, value) => { view.animated = value },
    animationDuration: (view, ms) => { view.animationDuration = ms === undefined ? undefined : ms / 1000 },
  },
})

export const LiquidGlassContainerView = defineNativeView({
  name: 'LiquidGlassContainerView',
  create() {
    const Host = NitroModules.getHybridClass<new () => LiquidGlassNativeContainer>('glass.NativeLiquidGlassContainerView')
    return new Host()
  },
  props: { spacing: { type: Number, default: 0 } },
  setters: { spacing: (view, value) => { view.spacing = value } },
})
