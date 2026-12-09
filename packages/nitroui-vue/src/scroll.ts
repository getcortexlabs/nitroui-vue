import { watchEffect } from '@vue/runtime-core'
import type { ScrollView } from 'nitro-ui-renderer/hybrids'

export type ScrollHandler = NonNullable<Parameters<ScrollView['setOnScroll']>[0]>
export type ScrollEvent = Parameters<ScrollHandler>[0]

export function useScrollListener(target: () => Pick<ScrollView, 'setOnScroll'> | null, handler: () => ScrollHandler | undefined) {
  watchEffect(cleanup => {
    const view = target()
    const callback = handler()
    if (!view || !callback) return
    let active = true
    view.setOnScroll(event => { if (active) callback(event) })
    cleanup(() => {
      active = false
      view.setOnScroll(undefined)
    })
  }, { flush: 'sync' })
}
