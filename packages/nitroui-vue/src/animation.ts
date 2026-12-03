import { getCurrentScope, onScopeDispose, watch, type Ref } from '@vue/runtime-core'
import type { View } from 'nitro-ui-renderer/hybrids'
import type { NativeHandle } from './handles'

export type AnimationCurve = Parameters<View['animate']>[1]
export const AnimationCurve = { Linear: 0, EaseIn: 1, EaseOut: 2, EaseInOut: 3 } as const satisfies Record<string, AnimationCurve>
export type Animator = ReturnType<View['animate']>

/** Own one native animator for a mounted view. A new run cancels its predecessor. */
export function useViewAnimation<T extends View>(target: Readonly<Ref<NativeHandle<T> | null>>) {
  if (!getCurrentScope()) throw new Error('useViewAnimation requires an active Vue scope.')
  let current: Animator | undefined
  let active = true
  function stop() {
    current?.stopAnimation(true)
    current = undefined
  }
  watch(() => target.value?.native, stop, { flush: 'sync' })
  onScopeDispose(() => { active = false; stop() })
  function start(duration: number, make: (view: T) => Animator, delay?: number) {
    const view = target.value?.native
    if (!active || !view) return
    if (!Number.isFinite(duration) || duration < 0) throw new RangeError('Animation duration must be finite and non-negative.')
    if (delay !== undefined && (!Number.isFinite(delay) || delay < 0)) throw new RangeError('Animation delay must be finite and non-negative.')
    stop()
    current = make(view)
    current.startAnimation(delay)
  }
  return {
    timing(duration: number, curve: AnimationCurve, changes: (view: T) => void, delay?: number) {
      start(duration, view => view.animate(duration, curve, () => changes(view)), delay)
    },
    spring(duration: number, dampingRatio: number, changes: (view: T) => void, delay?: number) {
      if (!Number.isFinite(dampingRatio) || dampingRatio < 0) throw new RangeError('Spring damping must be finite and non-negative.')
      start(duration, view => view.animateSpring(duration, dampingRatio, () => changes(view)), delay)
    },
    pause() { current?.pauseAnimation() },
    resume() { current?.startAnimation() },
    stop,
  }
}
