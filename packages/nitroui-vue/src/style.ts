/// <reference path="./normalize-colors.d.ts" />
import normalizeColor from '@react-native/normalize-colors'
import type { Application, View } from 'nitro-ui-renderer/hybrids'

type ViewRef = ReturnType<typeof Application.createView>
type NativeGradient = Parameters<ViewRef['setBackgroundGradient']>[0]
type NativeShadow = Parameters<ViewRef['setBoxShadows']>[0][number]
type Color = string | number
type Gradient = Omit<NativeGradient, 'colors'> & { type: 'linear-gradient'; colors: Color[] }
type Shadow = Pick<NativeShadow, 'offsetX' | 'offsetY'> & Partial<Omit<NativeShadow, 'color'>> & { color: Color }

export interface SharedStyle {
  background?: Color
  borderColor?: Color
  opacity?: number
  cornerRadius?: number
  cornerCurve?: View['cornerCurve']
  maskedCorners?: View['maskedCorners']
  translateX?: number
  translateY?: number
  translateZ?: number
  scale?: number
  scaleX?: number
  scaleY?: number
  scaleZ?: number
  rotate?: number
}

export interface Style extends Omit<SharedStyle, 'background'> {
  background?: Color | Gradient
  boxShadow?: readonly Shadow[]
  androidBoxShadowRenderer?: 'renderEffect'
}

export function color(value?: number | string) {
  if (value === undefined) return undefined
  return processColor(value)
}

export function processColor(value: number | string): number {
  const rgba = normalizeColor(value)
  if (rgba == null) throw new TypeError('Invalid native color ' + value)
  return rgba
}

// Vue can mutate nested arrays and stops in place. Read them during render and retain
// a plain previous value so deletion and in-place edits reach the native setter.
export function snapshotStyle(style?: Style): Style | undefined {
  if (!style) return
  const copy = { ...style }
  const fill = style.background
  if (typeof fill === 'object') {
    copy.background = { ...fill, colors: [...fill.colors], locations: fill.locations?.slice(),
      start: fill.start && { ...fill.start }, end: fill.end && { ...fill.end } }
  }
  if (style.boxShadow) copy.boxShadow = style.boxShadow.map(shadow => ({ ...shadow }))
  if (style.maskedCorners) copy.maskedCorners = [...style.maskedCorners]
  return copy
}

export function samePaint(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const left = a as Record<string, unknown>, right = b as Record<string, unknown>
  const keys = Object.keys(left)
  return keys.length === Object.keys(right).length && keys.every(key => Object.hasOwn(right, key) && samePaint(left[key], right[key]))
}

export function updateStyle(view: View, next: Style = {}, prev: Style = {}, container?: ViewRef, supportsShadows = false) {
  if (samePaint(next, prev)) return false
  if (!samePaint(next.background, prev.background)) {
    const fill = next.background
    if (typeof fill === 'object') {
      if (!container) throw new TypeError('Gradient backgrounds require a View or Pressable.')
      container.setBackgroundGradient({ colors: fill.colors.map(c => color(c)!), locations: fill.locations, start: fill.start, end: fill.end })
    } else view.setBackgroundColor(color(fill))
  }
  if (next.borderColor !== prev.borderColor) view.setBorderColor(color(next.borderColor))
  if (next.opacity !== prev.opacity) view.opacity = next.opacity ?? 1
  if (next.cornerRadius !== prev.cornerRadius) view.cornerRadius = next.cornerRadius ?? 0
  if (next.cornerCurve !== prev.cornerCurve) view.cornerCurve = next.cornerCurve ?? 'circular'
  if (!samePaint(next.maskedCorners, prev.maskedCorners)) view.maskedCorners = next.maskedCorners ?? ['topLeft', 'topRight', 'bottomLeft', 'bottomRight']
  if (next.rotate !== prev.rotate) view.setRotation(next.rotate ?? 0)
  if (next.translateX !== prev.translateX || next.translateY !== prev.translateY || next.translateZ !== prev.translateZ) {
    view.setTranslation(next.translateX ?? 0, next.translateY ?? 0, next.translateZ ?? 0)
  }
  if (next.scale !== prev.scale || next.scaleX !== prev.scaleX || next.scaleY !== prev.scaleY || next.scaleZ !== prev.scaleZ) {
    view.setScale(next.scaleX ?? next.scale ?? 1, next.scaleY ?? next.scale ?? 1, next.scaleZ ?? next.scale ?? 1)
  }
  if (!samePaint(next.boxShadow, prev.boxShadow) || (next.androidBoxShadowRenderer !== prev.androidBoxShadowRenderer && !!(next.boxShadow || prev.boxShadow))) {
    if (!container) throw new TypeError('Box shadows require a View or Pressable.')
    if (supportsShadows) container.setBoxShadows((next.boxShadow ?? []).map(shadow => ({
      offsetX: shadow.offsetX, offsetY: shadow.offsetY, color: color(shadow.color)!,
      blurRadius: shadow.blurRadius ?? 0, spreadDistance: shadow.spreadDistance ?? 0, inset: shadow.inset ?? false,
    })), next.androidBoxShadowRenderer === 'renderEffect')
  }
  return true
}
