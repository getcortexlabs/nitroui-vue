<script setup lang="ts">
import { onMounted, onUpdated } from '@vue/runtime-core'
import { Image, Text, View } from '@getcortexlabs/nitroui-vue'
import { photos, type Note } from './mediaRows'
const props = defineProps<{ item: Note; serial: number; report: (key: string, serial: number) => void }>()
function report() { props.report(props.item.key, props.serial) }
onMounted(report)
onUpdated(report)
</script>
<template>
  <View :layout="{ height: 64, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }">
    <Image :image="photos[item.photo]" :recyclingKey="item.key + '/' + item.photo" resizeMode="cover"
      :layout="{ width: 52, height: 46 }" :style="{ background: '#edebea' }" />
    <Text>{{ item.title }} · {{ item.photo }}</Text>
  </View>
</template>
