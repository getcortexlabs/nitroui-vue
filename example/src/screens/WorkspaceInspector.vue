<script setup lang="ts">
import { Pressable, ScrollView, Text, useCurrentRoute, useSplitView } from '@getcortexlabs/nitroui-vue'
const split = useSplitView()
const route = useCurrentRoute()
</script>
<template>
  <ScrollView :layout="{ flex: 1 }" :contentLayout="{ padding: 16, gap: 12 }">
    <Text>Inspecting {{ route.params?.title }}</Text>
    <Pressable @press="split.hideInspector()"><Text>Close inspector</Text></Pressable>
  </ScrollView>
</template>
