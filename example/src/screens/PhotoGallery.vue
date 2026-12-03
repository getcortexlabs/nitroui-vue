<script setup lang="ts">
import { computed } from '@vue/runtime-core'
import { Image, ListView, Pressable, SharedElement, Text, View, useSafeAreaInsets, type ListAnchor } from '@getcortexlabs/nitroui-vue'
import type { Image as NativeImage, ImageLoader } from 'nitro-ui-renderer/hybrids'
const safe = useSafeAreaInsets()
const props = defineProps<{ photos: number[]; anchor?: ListAnchor; imageFor: (id: number) => NativeImage | ImageLoader }>()
const emit = defineEmits<{ open: [id: number] }>()
const rows = computed(() => props.photos.map(id => ({ id, key: 'photo-' + id })))
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top, paddingBottom: safe.bottom }">
    <ListView :items="rows" :anchorItem="anchor" :itemKey="row => row.key" :itemHeight="88" :layout="{ flex: 1 }">
      <template #default="{ item }">
        <Pressable :layout="{ height: 88, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }" @press="emit('open', item.id)">
          <SharedElement :id="item.key" :layout="{ width: 88, height: 64 }">
            <Image :image="imageFor(item.id)" :recyclingKey="item.key" :layout="{ width: 88, height: 64 }" />
          </SharedElement>
          <Text>Photograph {{ item.id }}</Text>
        </Pressable>
      </template>
    </ListView>
  </View>
</template>
