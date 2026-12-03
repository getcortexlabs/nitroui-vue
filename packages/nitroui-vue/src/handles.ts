import { shallowRef, type SetupContext } from '@vue/runtime-core'
import type { Application, Label, ScrollView, ScrollViewContent, TextInput, View } from 'nitro-ui-renderer/hybrids'

/** The template ref and its native target are valid while the control is mounted. */
export interface NativeHandle<T extends View = View> {
  readonly native: T | null
}
export type ViewHandle = NativeHandle<ReturnType<typeof Application.createView>>
export type PressableHandle = ViewHandle
export type TextHandle = NativeHandle<Label>
export type TextInputHandle = NativeHandle<TextInput>
export interface ScrollViewHandle extends NativeHandle<ScrollView> {
  readonly content: ScrollViewContent | null
}
export type ListViewHandle = NativeHandle
export type NavigationStackHandle = NativeHandle

// Vue calls a host ref with our renderer element on mount and null on removal.
// Keep the Nitro object shallow. Vue proxies change its native method receiver.
export function nativeTarget<T extends View>() {
  const target = shallowRef<T | null>(null)
  function bind(element: unknown) { target.value = (element as { native: T } | null)?.native ?? null }
  return { target, bind }
}

export function exposeNative<T extends View>(expose: SetupContext['expose']) {
  const { target, bind } = nativeTarget<T>()
  expose({ native: target })
  return bind
}
