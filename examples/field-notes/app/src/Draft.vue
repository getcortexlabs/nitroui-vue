<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Text, TextInput, type TextInputHandle } from '@getcortexlabs/nitroui-vue'
import Action from './Action.vue'
import { drafts } from './drafts'

const key = 'observation'
const saved = drafts.getString(key)
const text = ref(saved ?? '')
const status = ref(saved === undefined ? 'No saved draft' : 'Restored draft')
const field = ref<TextInputHandle>()
function save() {
  drafts.set(key, text.value)
  status.value = 'Draft saved'
  field.value?.native?.blur()
}
function discard() {
  drafts.remove(key)
  text.value = ''
  status.value = 'No saved draft'
  field.value?.native?.blur()
}
</script>
<template>
  <Text>{{ status }}</Text>
  <TextInput ref="field" v-model="text" placeholder="Observation draft" :layout="{ height: 48 }" />
  <Action label="Save draft" @press="save" />
  <Action label="Discard draft" @press="discard" />
</template>
