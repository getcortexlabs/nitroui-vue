import { registerApp } from '@getcortexlabs/nitroui-vue'
import { defineComponent, h, shallowRef } from '@vue/runtime-core'
import type {} from 'nitro-ui-bundler/client'
import App from './App.vue'

if (__DEV__ && import.meta.hot) {
  const screen = shallowRef(App)
  registerApp(defineComponent(() => () => h(screen.value)))
  import.meta.hot.accept('./App.vue', (next) => { screen.value = next.default as typeof App })
} else {
  registerApp(App)
}
