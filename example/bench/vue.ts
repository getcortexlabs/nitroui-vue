import { defineComponent, h, ref, watch } from '@vue/runtime-core'
import { Text, TextInput, View, registerApp } from '@getcortexlabs/nitroui-vue'
import { burst, input, labels, page, startEdit, labelCommitted } from './probe'
Object.assign(globalThis, { __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false })
registerApp(defineComponent(() => {
  const name = ref('')
  const tick = ref(0)
  watch(name, labelCommitted, { flush: 'post' })
  let started = false
  function edit(value: string) {
    startEdit()
    name.value = value
    if (!started) { started = true; burst(value => { tick.value = value }) }
  }
  return () => h(View, { layout: page }, () => [
    h(Text, { fontSize: 28 }, () => 'Renderer ' + (name.value || 'ready')),
    h(TextInput, { placeholder: 'Type here', layout: input, modelValue: name.value, 'onUpdate:modelValue': edit }),
    ...labels.map(i => h(Text, { key: i }, () => i + ' · ' + tick.value)),
  ])
}))
