<script setup lang="ts">
import { onMounted, onUnmounted } from '@vue/runtime-core'
import { Image, Text, View } from '@getcortexlabs/nitroui-vue'
import Icon from './Icon.vue'
import { photos } from './photos'
import type { Message } from './data'
const props = defineProps<{ message: Message; group: boolean; track: (index: number, delta: number) => void }>()
const index = props.message.index
onMounted(() => props.track(index, 1))
onUnmounted(() => props.track(index, -1))
</script>
<template>
  <View :layout="{ paddingHorizontal: 13, paddingVertical: 3, alignItems: message.mine ? 'flex-end' : 'flex-start' }">
    <View :layout="{ maxWidth: '83%', paddingHorizontal: 11, paddingVertical: 7, gap: 3 }" :style="{ background: message.mine ? '#124c3a' : '#242a27', cornerRadius: 13 }">
      <Text v-if="group && !message.mine" :fontSize="12" fontWeight="bold" :color="message.author === 'Bea' ? '#efa65f' : '#79d6bc'">{{ message.author }}</Text>
      <Image androidEnableHardwareBitmap v-if="message.photo" :image="photos[0]" :recyclingKey="message.key" :layout="{ width: 205, height: 103, overflow: 'hidden' }" :style="{ cornerRadius: 8 }" />
      <Text :fontSize="16" color="#f3f5f3">{{ message.body }}</Text>
      <View :layout="{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }">
        <Text iosRenderer="core-text" :numberOfLines="1" :fontSize="10" color="#acbdb3">{{ message.time }}</Text>
        <Icon v-if="message.mine" name="checks" :size="14" color="#7dcced" />
      </View>
    </View>
  </View>
</template>
