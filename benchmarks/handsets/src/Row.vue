<script setup lang="ts">
import { onMounted, onBeforeUnmount } from '@vue/runtime-core'
import { Image, Text, View } from '@getcortexlabs/nitroui-vue'
import ridge from './ridge.png'
import earth from './earthrise.jpg'
const props = defineProps<{ title: string; index: number; images: boolean; count: (change: number) => void }>()
onMounted(() => props.count(1))
onBeforeUnmount(() => props.count(-1))
</script>
<template>
  <View :layout="{ height: 48, flexDirection: 'row', alignItems: 'center', gap: 8 }">
    <Image v-if="images" :image="index % 2 ? ridge : earth" :recyclingKey="String(index)" resizeMode="cover" :layout="{ width: 44, height: 44 }" />
    <Text>{{ title }}</Text>
  </View>
</template>
