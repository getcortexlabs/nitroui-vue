<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { MaskedView, Pressable, Text, View, useSafeAreaInsets } from '@getcortexlabs/nitroui-vue'
const emit = defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const mode = ref<'text' | 'half' | 'clear' | 'empty'>('text')
const wide = ref(false), count = ref(0)
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 12, paddingHorizontal: 18, gap: 12 }" :style="{ background: '#faf1e1' }">
    <Text :fontSize="24">Masks and buttons</Text>
    <Pressable accessibilityLabel="Add observation" @press="count++"><Text>Add observation</Text></Pressable>
    <Pressable accessibilityLabel="Archived observation" disabled @press="count++"><Text>Archived observation</Text></Pressable>
    <Text>Observations {{ count }}</Text>
    <View :layout="{ width: wide ? 320 : 230, height: 96 }" :style="{ background: '#34251e' }">
      <MaskedView :layout="{ flex: 1 }">
        <template #mask>
          <Text v-if="mode === 'text'" key="letters" :fontSize="54" fontWeight="bold" color="#ffffff">FIELD</Text>
          <View v-else-if="mode !== 'empty'" :key="mode" :layout="{ flex: 1 }" :style="{ background: mode === 'half' ? '#ffffff80' : '#ffffff00' }" />
        </template>
        <Pressable accessibilityLabel="Press through mask" :layout="{ flex: 1 }" :style="{ background: '#fb8f4c' }" @press="count++" />
      </MaskedView>
    </View>
    <View :layout="{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }">
      <Pressable v-for="item in (['text', 'half', 'clear', 'empty'] as const)" :key="item" :accessibilityLabel="'Use ' + item + ' mask'" @press="mode = item"><Text>{{ item }}</Text></Pressable>
    </View>
    <Pressable accessibilityLabel="Resize mask" @press="wide = !wide"><Text>Resize mask</Text></Pressable>
    <Pressable accessibilityLabel="Close masks" @press="emit('close')"><Text>Close masks</Text></Pressable>
  </View>
</template>
