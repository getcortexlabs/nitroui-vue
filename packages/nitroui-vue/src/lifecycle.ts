import { inject, onScopeDispose, shallowReadonly, shallowRef, toValue, watch, type InjectionKey, type MaybeRefOrGetter } from '@vue/runtime-core'
import { NitroModules, type HybridObject } from 'nitro-core'
import { Application, type View, type WindowScene } from 'nitro-ui-renderer/hybrids'
import { observeNative } from './controller'
import type { NativeHandle } from './handles'

export type ApplicationState = typeof Application.state
export type SceneActivationState = WindowScene['activationState']
export interface Size { width: number; height: number }

export const sceneKey: InjectionKey<WindowScene> = Symbol('NitroUI window scene')

/** The scene passed to this root by registerApp or mount. */
export function useWindowScene(): WindowScene {
  const scene = inject(sceneKey, undefined)
  if (!scene) throw new Error('useWindowScene requires registerApp or a scene passed to mount.')
  return scene
}

/** The process lifecycle, shared by every window. */
export function useApplicationState() {
  return observeNative<ApplicationState>(() => Application.state, listener => Application.addOnStateChangedListener(listener))
}

/** The lifecycle of the window that hosts this component. */
export function useSceneActivationState(scene = useWindowScene()) {
  return observeNative<SceneActivationState>(() => scene.activationState, listener => scene.addOnActivationStateChangedListener(listener))
}

/** Receive links opened while the scene is running. Launch links are in useWindowScene().initialURLs. */
export function useOpenURL(listener: (url: string) => void, scene = useWindowScene()) {
  let active = true
  const subscription = scene.addOnOpenURLListener(url => { if (active) listener(url) })
  onScopeDispose(() => {
    active = false
    subscription.remove()
  })
}

interface SizeObserver {
  readonly prototype: HybridObject
  subscribe(view: View, listener: (size: Size) => void): { remove(): void }
}

/** Observe the layout size behind a template ref. Undefined until the first layout, then kept while detached. */
export function useViewSize(target: MaybeRefOrGetter<NativeHandle | null | undefined>) {
  const size = shallowRef<Size>()
  watch(() => toValue(target)?.native, (view, _, onCleanup) => {
    if (!view) return
    let active = true
    function update({ width, height }: Size) {
      if (!active || (size.value?.width === width && size.value.height === height)) return
      size.value = { width, height }
    }
    const observer = NitroModules.getHybridClass<SizeObserver>('renderer.ViewSizeObserver')
    const subscription = observer.subscribe(view, update)
    // The host lays a new view out in a microtask queued before this one. A view whose
    // first frame matches its initial frame never notifies the observer.
    queueMicrotask(() => { if (active) update(view.getFrame()) })
    onCleanup(() => {
      active = false
      subscription.remove()
    })
  }, { immediate: true, flush: 'post' })
  return shallowReadonly(size)
}
