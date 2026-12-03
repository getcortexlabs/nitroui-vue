import { registerApp } from '@getcortexlabs/nitroui-vue'
import { defineComponent, h, shallowRef } from '@vue/runtime-core'
import type {} from 'nitro-ui-bundler/client'
import App from './App.generated'

// NitroUI's bundler doesn't expose custom defines. Select Vue's runtime defaults for this app.
Object.assign(globalThis, {
  __VUE_OPTIONS_API__: true,
  __VUE_PROD_DEVTOOLS__: false,
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
})

if (__DEV__ && import.meta.hot) {
  const screen = shallowRef(App)
  registerApp(defineComponent(() => () => h(screen.value)))
  import.meta.hot.accept('./App.generated', (next) => { screen.value = next.default as typeof App })
} else {
  registerApp(App)
}
