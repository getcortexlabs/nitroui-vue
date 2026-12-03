<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { ScrollView, Text, useSafeAreaInsets } from '@getcortexlabs/nitroui-vue'
import Action from './Action.vue'
import Draft from './Draft.vue'
import LiveFeed from './LiveFeed.vue'
import NativeLabel from './NativeLabel.vue'

const screens = ['Live observations', 'Draft notebook', 'Native label'] as const
const page = ref<typeof screens[number] | 'Field notes'>('Field notes')
const safe = useSafeAreaInsets()
</script>

<template>
  <ScrollView contentInsetAdjustmentBehavior="never" :layout="{ flex: 1 }"
    :contentLayout="{ paddingHorizontal: 22, paddingTop: safe.top + 18, paddingBottom: safe.bottom + 22, gap: 12 }">
    <Action v-if="page !== 'Field notes'" label="Back to field notes" @press="page = 'Field notes'" />
    <Text :fontSize="28" fontWeight="bold">{{ page }}</Text>
    <template v-if="page === 'Field notes'">
      <Action v-for="screen in screens" :key="screen" :label="screen" @press="page = screen" />
    </template>
    <LiveFeed v-else-if="page === 'Live observations'" />
    <Draft v-else-if="page === 'Draft notebook'" />
    <NativeLabel v-else />
  </ScrollView>
</template>
