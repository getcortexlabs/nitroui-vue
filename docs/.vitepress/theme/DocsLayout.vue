<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'
import { useRoute } from 'vitepress'
import ReadingProgress from './ReadingProgress.vue'
const route = useRoute()
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before><ReadingProgress :key="route.path" /></template>
  </DefaultTheme.Layout>
</template>
