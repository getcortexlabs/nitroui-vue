<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Text, TextInput } from '@getcortexlabs/nitroui-vue'
import { FieldLabel } from 'app-fieldlabel'
import Action from './Action.vue'

const formatter = new FieldLabel()
const title = ref('North ridge')
const caption = ref('')
</script>
<template>
  <TextInput v-model="title" placeholder="Observation title" :layout="{ height: 48 }" />
  <Action label="Make native label" @press="caption = formatter.caption(title)" />
  <Text v-if="caption">{{ caption }}</Text>
</template>
