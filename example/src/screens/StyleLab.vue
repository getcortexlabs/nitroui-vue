<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Pressable, Text, View, useNavigation } from '@getcortexlabs/nitroui-vue'
import { cardLayout, cardStyle, finishes, type Finish } from './cardDesign'

const finish = ref<Finish>('Gradient')
const compact = ref(false)
const navigation = useNavigation()
</script>

<template>
  <View :layout="{ flex: 1, padding: 20, gap: 16 }" :style="{ background: '#faf6ee' }">
    <Text :fontSize="24">Layout and paint</Text>
    <View :layout="cardLayout(compact)" :style="cardStyle(finish)">
      <View :layout="{ position: 'absolute', right: 12, top: 12, width: 10, height: 10 }" :style="{ background: '#783918', cornerRadius: 5 }" />
      <Text :layout="{ width: 110 }">Vue component</Text>
      <Text :layout="{ width: 100 }">Native view</Text>
      <Text :layout="{ width: 82 }">Layout node</Text>
    </View>
    <View :layout="{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }">
      <Pressable v-for="value in finishes" :key="value" @press="finish = value"
        :layout="{ padding: 8 }" :style="{ background: value === finish ? '#ffc36b' : '#eee3d5', cornerRadius: 8 }">
        <Text>{{ value }}</Text>
      </Pressable>
    </View>
    <Pressable @press="compact = !compact"><Text>{{ compact ? 'Use full width' : 'Use compact width' }}</Text></Pressable>
    <Pressable @press="navigation.dismiss()"><Text>Close</Text></Pressable>
  </View>
</template>
