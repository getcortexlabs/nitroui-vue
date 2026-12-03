<script setup lang="ts">
import { Image, Pressable, SharedElement, Text, View, useSafeAreaInsets } from '@getcortexlabs/nitroui-vue'
import type { Image as NativeImage, ImageLoader } from 'nitro-ui-renderer/hybrids'
const safe = useSafeAreaInsets()
defineProps<{ id: number; image: NativeImage | ImageLoader }>()
const emit = defineEmits<{ back: []; remove: []; advance: [] }>()
</script>
<template>
  <View :layout="{ flex: 1, padding: 18, paddingTop: safe.top + 18, gap: 16 }" :style="{ background: '#fff8ec' }">
    <SharedElement :id="'photo-' + id" :layout="{ height: 240, width: '100%' }">
      <Image :image="image" resizeMode="contain" :layout="{ height: 240, width: '100%' }" />
    </SharedElement>
    <Text :fontSize="24">Plate {{ id }}</Text>
    <Pressable @press="emit('remove')"><Text>Remove thumbnail</Text></Pressable>
    <Pressable @press="emit('advance')"><Text>Move gallery to last photo</Text></Pressable>
    <Pressable @press="emit('back')"><Text>Back to photographs</Text></Pressable>
  </View>
</template>
