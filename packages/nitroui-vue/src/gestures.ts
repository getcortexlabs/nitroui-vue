import { getCurrentScope, onScopeDispose, toRaw, type PropType } from '@vue/runtime-core'
import { NitroModules } from 'nitro-core'
import type { View } from 'nitro-ui-renderer/hybrids'

export type GestureRecognizer = NonNullable<Parameters<View['setGestureRecognizers']>[0]>[number]
export type GestureRecognizerState = GestureRecognizer['state']
export const GestureRecognizerState = { Possible: 0, Began: 1, Changed: 2, Ended: 3, Cancelled: 4, Failed: 5 } as const satisfies Record<string, GestureRecognizerState>
type Callback<G> = (gesture: G, view: View) => void
type Decision<G> = (gesture: G, view: View) => boolean
/** Called synchronously with another gesture in the same view hierarchy. Compare `other` with `===`. */
export type GestureRelation<G extends GestureRecognizer> = (gesture: G, other: GestureRecognizer) => boolean
interface Relations<G extends GestureRecognizer> {
  shouldRecognizeSimultaneouslyWith?: GestureRelation<G>
  shouldRequireFailureOf?: GestureRelation<G>
  shouldBeRequiredToFailBy?: GestureRelation<G>
}
export interface TapGesture extends GestureRecognizer, Relations<TapGesture> {
  numberOfTapsRequired: number
  numberOfTouchesRequired: number
  onTap?: Callback<TapGesture>
  gestureRecognizerShouldBegin?: Decision<TapGesture>
}
export interface PanGesture extends GestureRecognizer, Relations<PanGesture> {
  minimumNumberOfTouches: number
  maximumNumberOfTouches: number
  translation(view: View): { x: number; y: number }
  velocity(view: View): { x: number; y: number }
  onPan?: Callback<PanGesture>
  gestureRecognizerShouldBegin?: Decision<PanGesture>
}
export interface LongPressGesture extends GestureRecognizer, Relations<LongPressGesture> {
  minimumPressDuration: number
  allowableMovement: number
  numberOfTapsRequired: number
  numberOfTouchesRequired: number
  onLongPress?: Callback<LongPressGesture>
  gestureRecognizerShouldBegin?: Decision<LongPressGesture>
}
interface Gestures { tap: TapGesture; pan: PanGesture; longPress: LongPressGesture }
type Options<K extends keyof Gestures> = Partial<Omit<Gestures[K], keyof GestureRecognizer | 'translation' | 'velocity'>> & { isEnabled?: boolean }
const nativeNames = { tap: 'renderer.TapGestureRecognizer', pan: 'renderer.PanGestureRecognizer', longPress: 'renderer.LongPressGestureRecognizer' }

/** Caller-owned. Detaching keeps callbacks available for reattachment. */
export function createGesture<K extends keyof Gestures>(kind: K, options?: Options<K>): Gestures[K] {
  const Native = NitroModules.getHybridClass<new () => Gestures[K]>(nativeNames[kind])
  return Object.assign(new Native(), options)
}

/** Owned by the current Vue effect scope. */
export function useGesture<K extends keyof Gestures>(kind: K, options?: Options<K>): Gestures[K] {
  if (!getCurrentScope()) throw new Error('useGesture requires an active Vue scope.')
  const gesture = createGesture(kind, options)
  onScopeDispose(() => gesture.dispose())
  return gesture
}

interface Interaction {
  gestureRecognizers?: readonly GestureRecognizer[]
  isUserInteractionEnabled?: boolean
}
export const interactionProps = {
  gestureRecognizers: Array as PropType<readonly GestureRecognizer[]>,
  isUserInteractionEnabled: { type: Boolean, default: undefined },
}
export function interaction(props: Interaction) {
  return { gestureRecognizers: props.gestureRecognizers?.map(g => toRaw(g)), isUserInteractionEnabled: props.isUserInteractionEnabled }
}
