import { NitroModules, type HybridObject } from 'nitro-core'
import { observeNative } from './controller'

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

export function useColorScheme() {
  const service = getAppearance()
  return observeNative(() => service.getColorScheme(), listener => service.addOnColorSchemeChangedListener(listener))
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
