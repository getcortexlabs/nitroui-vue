<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef } from '@vue/runtime-core'
import { Text, type NativeHandle, type TextHandle } from '@getcortexlabs/nitroui-vue'
import { LiquidGlassView, LiquidGlassContainerView, type LiquidGlassNativeView, type LiquidGlassNativeContainer } from '@getcortexlabs/nitroui-vue/glass'

defineProps<{ caption: string; tinted?: boolean; spacing?: number }>()
const emit = defineEmits<{
  ready: [glass: NativeHandle<LiquidGlassNativeView>, group: NativeHandle<LiquidGlassNativeContainer>, label: TextHandle]
  disposed: []
}>()
const glass = useTemplateRef<NativeHandle<LiquidGlassNativeView>>('glass')
const group = useTemplateRef<NativeHandle<LiquidGlassNativeContainer>>('group')
const label = useTemplateRef<TextHandle>('label')
onMounted(() => emit('ready', glass.value!, group.value!, label.value!))
onUnmounted(() => emit('disposed'))
</script>

<template>
  <LiquidGlassContainerView ref="group" :spacing="spacing" :layout="{ flex: 1 }">
    <LiquidGlassView ref="glass" :layout="{ width: 144, height: 64 }"
      :effect="tinted ? 'clear' : undefined" :tintColor="tinted ? '#aa6633' : undefined"
      :colorScheme="tinted ? 'dark' : undefined" :interactive="tinted" :animated="!tinted"
      :animationDuration="tinted ? 250 : undefined">
      <Text ref="label">{{ caption }}</Text>
    </LiquidGlassView>
  </LiquidGlassContainerView>
</template>
