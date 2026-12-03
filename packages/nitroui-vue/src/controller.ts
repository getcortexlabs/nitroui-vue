import { inject, onScopeDispose, provide, shallowReadonly, shallowRef, type ComputedRef, type InjectionKey } from '@vue/runtime-core'
import type { ViewController } from 'nitro-ui-renderer/hybrids'

export const tabFocusKey: InjectionKey<ComputedRef<boolean>> = Symbol('enclosing tab focus')
export const controllerKey: InjectionKey<ViewController> = Symbol('NitroUI view controller')

export function provideViewController(controller: ViewController) {
  provide(controllerKey, controller)
}

export function useViewController(): ViewController {
  const controller = inject(controllerKey)
  if (!controller) throw new Error('This component requires a NitroUI view controller.')
  return controller
}

/** Subscribe in setup so native changes between render and mount are visible. */
export function observeNative<T>(read: () => T, subscribe: (update: (value: T) => void) => { remove(): void }) {
  const value = shallowRef<T>(read())
  let active = true
  const subscription = subscribe(next => { if (active) value.value = next })
  onScopeDispose(() => {
    active = false
    subscription.remove()
  })
  return shallowReadonly(value)
}

export function useViewControllerSize(controller = useViewController()) {
  return observeNative(() => {
    const { width, height } = controller.view.getFrame()
    return { width, height }
  }, listener => controller.addOnSizeChangedListener(listener))
}

export function useSafeAreaInsets() {
  const controller = useViewController()
  return observeNative(() => controller.view.safeAreaInsets, listener => controller.addOnSafeAreaInsetsChangedListener(listener))
}

export function useKeyboardInset() {
  const controller = useViewController()
  return observeNative(() => controller.keyboardInset, listener => controller.addOnKeyboardInsetChangedListener(listener))
}
