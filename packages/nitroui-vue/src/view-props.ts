import type { View } from 'nitro-ui-renderer/hybrids'

/** Augment this interface to type a native prop on all Vue host components. */
export interface ViewPropsExtension {}

declare module '@vue/runtime-core' {
  interface ComponentCustomProps extends ViewPropsExtension {}
}

type PropSetter<T> = (view: View, value: T | undefined, previous: T | undefined) => void

/** Install setters during app initialization. Removing a bound prop passes undefined. */
export const viewPropsSetters: { [K in keyof ViewPropsExtension]?: PropSetter<ViewPropsExtension[K]> } = Object.create(null)

export function extendedSetter(key: string): PropSetter<unknown> | undefined {
  return (viewPropsSetters as Record<string, PropSetter<unknown> | undefined>)[key]
}
