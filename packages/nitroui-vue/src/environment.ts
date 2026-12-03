import { NitroModules, type HybridObject } from 'nitro-core'
import { onScopeDispose, shallowReadonly, shallowRef, type ShallowRef } from '@vue/runtime-core'

export type ColorScheme = 'light' | 'dark'
export type ColorSchemeOverride = ColorScheme | 'auto'
export interface KeyboardDismissOptions {
  animated?: boolean
  keepFocus?: boolean
}

interface NativeAppearance extends HybridObject {
  getColorScheme(): ColorScheme
  setColorScheme(scheme: ColorSchemeOverride): void
  addOnColorSchemeChangedListener(listener: (scheme: ColorScheme) => void): { remove(): void }
}

let appearance: NativeAppearance | undefined
function getAppearance() {
  if (!appearance) {
    const Service = NitroModules.getHybridClass<new () => NativeAppearance>('renderer.Appearance')
    appearance = new Service()
  }
  return appearance
}

let observed: { scheme: ShallowRef<ColorScheme>; users: number; remove(): void } | undefined

export function useColorScheme() {
  if (!observed) {
    const service = getAppearance()
    const scheme = shallowRef(service.getColorScheme())
    const subscription = service.addOnColorSchemeChangedListener(next => {
      if (observed?.scheme === scheme) scheme.value = next
    })
    observed = { scheme, users: 0, remove: () => subscription.remove() }
  }
  const current = observed
  current.users++
  onScopeDispose(() => {
    if (--current.users === 0) { observed = undefined; current.remove() }
  })
  return shallowReadonly(current.scheme)
}

export function setColorScheme(scheme: ColorSchemeOverride) {
  getAppearance().setColorScheme(scheme)
}

export function dismissKeyboard(options?: KeyboardDismissOptions): Promise<void> {
  if (NitroModules.hasHybridClass('vue.DialogKeyboard')) {
    const dialog = NitroModules.getHybridClass<{
      readonly prototype: HybridObject
      dismiss(animated: boolean, keepFocus: boolean): Promise<void>
    }>('vue.DialogKeyboard')
    return dialog.dismiss(options?.animated ?? true, options?.keepFocus ?? false)
  }
  const keyboard = NitroModules.getHybridClass<{
    readonly prototype: HybridObject
    dismiss(options?: KeyboardDismissOptions): Promise<void>
  }>('renderer.Keyboard')
  return keyboard.dismiss(options)
}

/** Imperative access for code running outside a Vue component. */
export const Appearance = {
  getColorScheme: () => getAppearance().getColorScheme(),
  addOnColorSchemeChangedListener: (listener: (scheme: ColorScheme) => void) =>
    getAppearance().addOnColorSchemeChangedListener(listener),
  setColorScheme,
}
export const Keyboard = { dismiss: dismissKeyboard }
