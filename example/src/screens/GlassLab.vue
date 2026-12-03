<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Image, Pressable, Text, View, useSafeAreaInsets } from '@getcortexlabs/nitroui-vue'
import { isLiquidGlassSupported, LiquidGlassContainerView, LiquidGlassView } from '@getcortexlabs/nitroui-vue/glass'

import ridge from '../assets/gallery/ridge.png'

defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const clear = ref(false)
const grouped = ref(true)
</script>

<template>
  <View :layout="{ flex: 1, padding: 24, paddingTop: safe.top + 24, gap: 18 }"
    :style="{ background: { type: 'linear-gradient', colors: ['#f8cc95', '#acceda'], start: { x: 0, y: 0 }, end: { x: 1, y: 1 } } }">
    <Pressable accessibilityLabel="Close glass" @press="$emit('close')"><Text>Close glass</Text></Pressable>
    <Text :fontSize="28">Liquid Glass</Text>
    <Text>{{ isLiquidGlassSupported ? 'Native glass material' : 'Plain view fallback' }}</Text>
    <View :layout="{ height: 200, overflow: 'hidden', justifyContent: 'flex-end', padding: 14 }" :style="{ cornerRadius: 24 }">
      <Image :image="ridge" resizeMode="cover" :layout="{ position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' }" />
      <LiquidGlassContainerView :spacing="grouped ? 32 : 0" :layout="{ flexDirection: 'row', gap: 8 }">
        <LiquidGlassView v-for="label in ['Regular', 'Clear']" :key="label" interactive
          :colorScheme="isLiquidGlassSupported ? 'dark' : 'system'" :effect="clear ? 'clear' : 'regular'" :layout="{ paddingHorizontal: 18, paddingVertical: 12 }"
          :style="{ cornerRadius: 24, background: isLiquidGlassSupported ? undefined : '#fff4e0' }">
          <Pressable @press="clear = label === 'Clear'"><Text :color="isLiquidGlassSupported ? '#ffffff' : '#201912'">{{ label }}</Text></Pressable>
        </LiquidGlassView>
      </LiquidGlassContainerView>
    </View>
    <Text>Effect · {{ clear ? 'clear' : 'regular' }}</Text>
    <Pressable @press="grouped = !grouped"><Text>Container spacing · {{ grouped ? 32 : 0 }}</Text></Pressable>
  </View>
</template>
