<script setup lang="ts">
import { onMounted, ref } from '@vue/runtime-core'
import { ScrollView, Text, View, type ScrollViewHandle, type NativeHandle } from '@getcortexlabs/nitroui-vue'
import { settle } from './frames'

const emit = defineEmits<{ measured: [unknown] }>()
const width = ref(301)
const large = ref<NativeHandle>(), small = ref<NativeHandle>()
const first = ref<NativeHandle>(), second = ref<NativeHandle>()
const ancestor = ref<NativeHandle>(), pin = ref<NativeHandle>()
const scroll = ref<ScrollViewHandle>()
function rect(view: NativeHandle['native'] | undefined) {
  if (!view) throw new Error('Missing layout target')
  const { x, y, width, height } = view.getFrame()
  return { x, y, width, height }
}
function measure() {
  return { width: width.value, large: rect(large.value?.native), small: rect(small.value?.native),
    first: rect(first.value?.native), second: rect(second.value?.native),
    ancestor: rect(ancestor.value?.native), pin: rect(pin.value?.native),
    viewport: rect(scroll.value?.native), content: rect(scroll.value?.content) }
}
onMounted(async () => {
  await settle()
  const before = measure()
  width.value = 307
  await settle()
  emit('measured', [before, measure()])
})
</script>
<template>
  <View :layout="{ width, height: 300, position: 'relative' }">
    <View :layout="{ flexDirection: 'row', alignItems: 'baseline' }">
      <Text ref="large" :fontSize="26">Ag</Text>
      <Text ref="small" :fontSize="13">Ag</Text>
    </View>
    <View :layout="{ flexDirection: 'row', gap: 1, height: 30 }">
      <View ref="first" :layout="{ flex: 1 }" /><View ref="second" :layout="{ flex: 2 }" />
    </View>
    <View ref="ancestor" :layout="{ position: 'static', marginLeft: 20, height: 40 }">
      <View ref="pin" :layout="{ position: 'absolute', top: 4, left: 7, width: 10, height: 10 }" />
    </View>
    <ScrollView ref="scroll" contentInsetAdjustmentBehavior="never" :layout="{ width: 180, height: 64, flexGrow: 0 }">
      <View :layout="{ height: 230, width: 80 }" />
    </ScrollView>
  </View>
</template>
