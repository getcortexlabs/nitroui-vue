<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { apiLink, catalog } from '../catalog'

const filter = ref('')
const groups = computed(() => {
  const term = filter.value.trim().toLowerCase()
  return catalog.map(group => ({
    ...group,
    entries: group.entries.filter(entry =>
      [group.title, entry.name, entry.detail, entry.status].join(' ').toLowerCase().includes(term)),
  })).filter(group => group.entries.length)
})
const count = computed(() => groups.value.reduce((total, group) => total + group.entries.length, 0))
</script>
<template>
  <div class="api-catalog">
    <div class="catalog-filter">
      <input v-model="filter" type="search" aria-label="Filter APIs" placeholder="Filter by name, topic or status…" />
      <span aria-live="polite">{{ count }} {{ count === 1 ? 'entry' : 'entries' }}</span>
    </div>
    <section v-for="group in groups" :key="group.title">
      <h2>{{ group.title }}</h2>
      <ul><li v-for="entry in group.entries" :key="entry.slug">
        <a :href="withBase(apiLink(entry))">
          <span><strong>{{ entry.name }}</strong> <small v-if="entry.status" class="api-tag" :class="entry.status.toLowerCase()">{{ entry.status }}</small>
            <span class="api-detail">{{ entry.detail }}</span></span>
          <span class="api-arrow" aria-hidden="true">↗</span>
        </a>
      </li></ul>
    </section>
    <p v-if="!count">No matching APIs. <button type="button" @click="filter = ''">Clear filter</button></p>
  </div>
</template>
