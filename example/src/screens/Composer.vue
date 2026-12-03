<script setup lang="ts">
import { ref, useTemplateRef } from '@vue/runtime-core'
import { Platform } from 'nitro-ui-core'
import {
  dismissKeyboard, Pressable, ScrollView, setColorScheme, Text, TextInput, useColorScheme,
  useKeyboardInset, useNavigation, useSafeAreaInsets, useViewControllerSize, View,
  type TextHandle, type TextInputHandle,
} from '@getcortexlabs/nitroui-vue'

const props = defineProps<{ sheet?: boolean }>()
const emit = defineEmits<{ close: []; openSheet: [] }>()
const navigation = useNavigation()
const size = useViewControllerSize()
const safe = useSafeAreaInsets()
const keyboard = useKeyboardInset()
const scheme = useColorScheme()
const field = useTemplateRef<TextInputHandle>('field')
const anchor = useTemplateRef<TextHandle>('anchor')
const draft = ref('')
const measurement = ref('Measure the anchor before and after scrolling.')
const dismissal = ref('')
const androidSheet = props.sheet && Platform.OS === 'android'

function measure() {
  const view = anchor.value?.native
  if (!view) return
  const local = view.getFrame(), window = view.getFrameInWindow()
  measurement.value = `Local ${Math.round(local.x)},${Math.round(local.y)} · Window ${Math.round(window.x)},${Math.round(window.y)}`
}
async function hide(keepFocus: boolean) {
  if (androidSheet) field.value?.native?.blur()
  else await dismissKeyboard({ keepFocus, animated: !keepFocus })
  dismissal.value = field.value?.native?.isFocused ? 'Focus kept' : 'Focus released'
}
function close() {
  if (props.sheet) navigation.dismiss()
  else emit('close')
}
</script>

<template>
  <View :layout="{ flex: 1, paddingHorizontal: 16, paddingTop: safe.top + 8, paddingBottom: safe.bottom + keyboard + 8, gap: 6 }"
    :style="{ background: scheme === 'dark' ? '#e0dfeb' : '#fcf5e9' }">
    <View :layout="{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }">
      <Text :fontSize="21">{{ sheet ? 'Sheet composer' : 'Root composer' }}</Text>
      <Pressable @press="close"><Text>Close composer</Text></Pressable>
    </View>
    <Text :fontSize="14">Screen {{ Math.round(size.width) }} × {{ Math.round(size.height) }} · {{ scheme }}</Text>
    <Text :fontSize="14">Safe {{ Math.round(safe.top) }}/{{ Math.round(safe.bottom) }} · Keyboard {{ Math.round(keyboard) }}</Text>
    <View :layout="{ flexDirection: 'row', columnGap: 12, flexWrap: 'wrap' }">
      <Pressable @press="setColorScheme('light')"><Text>Light</Text></Pressable>
      <Pressable @press="setColorScheme('dark')"><Text>Dark</Text></Pressable>
      <Pressable @press="setColorScheme('auto')"><Text>System</Text></Pressable>
      <Pressable v-if="!sheet" @press="emit('openSheet')"><Text>Open sheet</Text></Pressable>
    </View>
    <ScrollView :layout="{ flex: 1, minHeight: 0 }">
      <View :layout="{ paddingTop: 12, paddingLeft: 4, gap: 12 }" :style="{ translateX: 8 }">
        <Text ref="anchor">Message anchor</Text>
        <Text v-for="n in 18" :key="n">Message {{ n }}</Text>
      </View>
    </ScrollView>
    <Pressable @press="measure"><Text>Measure anchor</Text></Pressable>
    <Text :fontSize="13">{{ measurement }}</Text>
    <TextInput ref="field" v-model="draft" placeholder="Write a message" :layout="{ height: 42, borderWidth: 1 }"
      :style="{ background: '#ffffff', cornerRadius: 6, borderColor: '#99775a' }" />
    <View :layout="{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }">
      <Pressable @press="field?.native?.focus()"><Text>Focus</Text></Pressable>
      <Pressable v-if="!androidSheet" @press="hide(true)"><Text>Keep focus</Text></Pressable>
      <Pressable @press="hide(false)"><Text>Hide keyboard</Text></Pressable>
    </View>
    <Text v-if="androidSheet" :fontSize="13">Use system Back to hide the keyboard and keep editing.</Text>
    <Text :layout="{ minHeight: 18 }" :fontSize="13">{{ dismissal }}</Text>
  </View>
</template>
