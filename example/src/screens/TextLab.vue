<script setup lang="ts">
import { computed, ref, useTemplateRef } from '@vue/runtime-core'
import {
  Pressable, ScrollView, Text, TextInput, View, type TextInputChange, type TextInputHandle,
} from '@getcortexlabs/nitroui-vue'
import face from '../assets/FiraSansCondensed-Bold.ttf'
import { acceptCode } from './codeRule'

const emit = defineEmits<{ close: [] }>()
const narrow = ref(true)
const styled = ref(true)
const code = ref('')
const selection = ref('No selection')
const composition = ref('No marked text')
const draft = useTemplateRef<TextInputHandle>('draft')
const title = 'Field notes from the coast and the islands beyond the harbor'
const typography = computed(() => styled.value ? {
  font: face, fontSize: 24, color: '#843a24', fontWeight: 'bold' as const, lineHeight: 30,
  textAlign: 'center' as const, numberOfLines: 2, ellipsizeMode: 'tail' as const,
} : {})
function observe(change: TextInputChange) {
  const range = change.selectedTextRange, marked = change.markedTextRange
  selection.value = range ? `Selection ${range.start}–${range.end}` : 'No selection'
  composition.value = marked ? `Composing ${marked.start}–${marked.end}` : 'No marked text'
}
</script>

<template>
  <ScrollView :layout="{ flex: 1 }">
    <View :layout="{ paddingHorizontal: 22, paddingTop: 68, paddingBottom: 32, gap: 10 }">
      <Pressable @press="emit('close')"><Text>Back to examples</Text></Pressable>
      <Text :text="title" v-bind="typography" :layout="{ width: narrow ? '58%' : '100%' }" />
      <View :layout="{ flexDirection: 'row', gap: 16 }">
        <Pressable @press="narrow = !narrow"><Text>{{ narrow ? 'Widen title' : 'Narrow title' }}</Text></Pressable>
        <Pressable @press="styled = !styled"><Text>{{ styled ? 'Use defaults' : 'Use bundled face' }}</Text></Pressable>
      </View>
      <Text>Multiline draft</Text>
      <TextInput ref="draft" multiline defaultValue="First line" placeholder="Draft"
        :layout="{ height: 86, borderWidth: 1 }" @textChanged="observe" @selectionChanged="observe" />
      <Pressable @press="draft?.native?.blur()"><Text>Finish draft</Text></Pressable>
      <Text>{{ selection }}</Text>
      <Text>{{ composition }}</Text>
      <Text>Six-character code</Text>
      <TextInput v-model="code" placeholder="Code" :onBeforeTextChange="acceptCode"
        :layout="{ height: 44, borderWidth: 1 }" />
      <Text>Accepted code: {{ code }}</Text>
    </View>
  </ScrollView>
</template>
