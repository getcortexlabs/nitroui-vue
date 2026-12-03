<script setup lang="ts">
import { defineComponent, h, onMounted, ref, shallowRef } from '@vue/runtime-core'
import { NavigationContainer, Pressable, Text, View, createRouteNavigation, useSafeAreaInsets,
  defaultBackTransition, zoomBackTransition, type AndroidBackTransition, type ListAnchor } from '@getcortexlabs/nitroui-vue'
import type { Image as NativeImage, ImageLoader } from 'nitro-ui-renderer/hybrids'
import earth from '../assets/gallery/earthrise.jpg'
import ridge from '../assets/gallery/ridge.png'
import PhotoGallery from './PhotoGallery.vue'
import PhotoDetail from './PhotoDetail.vue'

const emit = defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const modes = ['Shared', 'Default', 'Zoom', 'Custom'] as const
const mode = ref<typeof modes[number]>('Shared')
const intercepted = ref(false), handled = ref(0)
const photos = ref(Array.from({ length: 60 }, (_, i) => i + 1))
// Resolve the two assets once so the destination already has pixels on its first transition frame.
const images = shallowRef<readonly (NativeImage | ImageLoader)[]>([earth, ridge])
onMounted(async () => {
  images.value = await Promise.all([earth, ridge].map(asset => asset.loadImage().catch(() => asset)))
})
const imageFor = (id: number) => images.value[(id - 1) % 2]
const anchor = ref<ListAnchor>()
const custom: AndroidBackTransition = ({ progress, completion, width }) => ({
  outgoing: { translateX: width * progress * 0.45, opacity: 1 - completion },
  incoming: { opacity: 0.6 + progress * 0.4 },
})
const handleBack = () => { handled.value++ }
const Gallery = defineComponent(() => () => h(PhotoGallery, {
  photos: photos.value, imageFor, anchor: anchor.value, onOpen: (id: number) => nav.push('Photo', { id, shared: mode.value === 'Shared' }),
}))
const Detail = defineComponent({
  inheritAttrs: false,
  props: { id: { type: Number, required: true } },
  setup: props => () => h(PhotoDetail, { id: props.id, image: imageFor(props.id), onBack: () => nav.back(),
    onAdvance: () => { anchor.value = { key: 'photo-' + photos.value[photos.value.length - 1], alignment: 1 } },
    onRemove: () => { photos.value = photos.value.filter(id => id !== props.id) } }),
})
const nav = createRouteNavigation<{ Gallery: undefined; Photo: { id: number; shared: boolean } }>({
  type: 'stack', initialRoute: 'Gallery', screens: {
    Gallery: { component: Gallery, title: 'Contact sheet', onAndroidBackPress: handleBack },
    Photo: { component: Detail, title: 'Photograph', sharedElementId: params => params.shared ? 'photo-' + params.id : undefined,
      get onAndroidBackPress() { return intercepted.value ? handleBack : undefined },
      get androidBackTransition() { return mode.value === 'Custom' ? custom : mode.value === 'Zoom' ? zoomBackTransition : defaultBackTransition } },
  },
})
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 6 }" :style="{ background: '#fff8ec' }">
    <View :layout="{ paddingHorizontal: 16, gap: 8, paddingBottom: 8 }">
      <View :layout="{ flexDirection: 'row', gap: 16 }">
        <Pressable @press="emit('close')"><Text>Close gallery</Text></Pressable>
        <Pressable @press="intercepted = !intercepted"><Text>{{ intercepted ? 'Use system Back' : 'Handle Back' }}</Text></Pressable>
      </View>
      <View :layout="{ flexDirection: 'row', gap: 16 }">
        <Pressable v-for="choice in modes" :key="choice" @press="mode = choice"><Text>{{ choice }}</Text></Pressable>
      </View>
      <Text>{{ mode }} · Depth {{ nav.state.routes.length }} · Handled {{ handled }}</Text>
    </View>
    <NavigationContainer :navigation="nav" />
  </View>
</template>
