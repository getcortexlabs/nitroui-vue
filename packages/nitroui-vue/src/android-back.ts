// NitroUI 0.3.0 passes edge ordinals and distances in dp to its synchronous UI callback.
export enum AndroidBackSwipeEdge { Left, Right }
export interface AndroidBackTransitionInput {
  progress: number
  completion: number
  swipeEdge: AndroidBackSwipeEdge
  touchOffsetY: number
  width: number
  height: number
}
export interface AndroidBackTransitionStyle {
  scale?: number
  translateX?: number
  translateY?: number
  opacity?: number
  cornerRadius?: number
}
export interface AndroidBackTransitionFrame {
  outgoing?: AndroidBackTransitionStyle
  incoming?: AndroidBackTransitionStyle
}
export type AndroidBackTransition = (input: AndroidBackTransitionInput) => AndroidBackTransitionFrame

// The SDK exposes its presets through the React navigator. Keep the same geometry
// on the Vue host without loading that navigator into a native bundle.
function preset(input: AndroidBackTransitionInput, zoom: boolean): AndroidBackTransitionFrame {
  const { progress, completion, swipeEdge, width, height, touchOffsetY } = input
  const eased = progress * (2 - progress)
  const direction = swipeEdge === AndroidBackSwipeEdge.Left ? 1 : -1
  const limitY = height * (zoom ? 0.07 : 0.08) * eased
  const travelX = zoom ? width * (0.28 * eased + 0.1 * completion) : Math.max(0, width * 0.08 - 8) * eased
  const outgoing = {
    scale: 1 - (zoom ? 0.14 : 0.16) * eased,
    translateX: direction * travelX,
    translateY: Math.max(-limitY, Math.min(limitY, touchOffsetY * (zoom ? 0.32 : 0.28))),
    opacity: 1 - completion,
    cornerRadius: 24 * eased,
  }
  return zoom ? { outgoing } : { outgoing, incoming: { opacity: 1 - 0.7 * eased * (1 - completion) } }
}
export const defaultBackTransition: AndroidBackTransition = input => preset(input, false)
export const zoomBackTransition: AndroidBackTransition = input => preset(input, true)
