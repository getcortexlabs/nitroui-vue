import { registerApp } from '@getcortexlabs/nitroui-vue'
import App from './App.generated'

// NitroUI's bundler doesn't expose custom defines. Select Vue's runtime defaults for this app.
Object.assign(globalThis, {
  __VUE_OPTIONS_API__: true,
  __VUE_PROD_DEVTOOLS__: false,
  __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
})

registerApp(App)
