import { onMounted, onUnmounted } from 'vue'
import { createWebRuntime, type WebMotionScope, type WebRuntime } from '@rafaelaugusto/jolt/web'

export function useMotion(setup: (scope: WebMotionScope) => void) {
  let runtime: WebRuntime | undefined
  let scope: WebMotionScope | undefined
  onMounted(() => {
    runtime = createWebRuntime(document, { reducedMotion: 'user' })
    scope = runtime.scope()
    setup(scope)
  })
  onUnmounted(() => {
    scope?.dispose()
    runtime?.dispose()
  })
}
