<script setup lang="ts">
import { ref, useTemplateRef } from '@vue/runtime-core'
import { Image, Pressable, ScrollView, Text, TextInput, View, useNavigation, useSafeAreaInsets, type ResizeMode, type ScrollViewHandle } from '@getcortexlabs/nitroui-vue'
import earth from '../assets/gallery/earthrise.jpg'
import ridge from '../assets/gallery/ridge.png'
import orbit from '../assets/gallery/orbit.svg'

const props = defineProps<{ sheet?: boolean }>()
const emit = defineEmits<{ close: []; openSheet: [] }>()
const navigation = useNavigation()
const safe = useSafeAreaInsets()
const modes: ResizeMode[] = ['cover', 'contain', 'center', 'stretch']
const mode = ref<ResizeMode>('cover')
const compact = ref(false), extra = ref(false), effects = ref(false), visible = ref(true)
const scroller = useTemplateRef<ScrollViewHandle>('scroller')
const size = ref('')
const shadows = [{ dropShadow: { offsetX: 3, offsetY: 2, standardDeviation: 2, color: '#884d2e' } },
  { dropShadow: { offsetX: -2, offsetY: 1, color: '#376576' } }]
function measure() {
  const host = scroller.value
  if (host?.native && host.content) size.value = `Viewport ${Math.round(host.native.getFrame().height)} · Content ${Math.round(host.content.getFrame().height)}`
}
function close() { if (props.sheet) navigation.dismiss(); else emit('close') }
</script>

<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 6 }" :style="{ background: '#fff9ef' }">
    <View :layout="{ paddingHorizontal: 16, gap: 4 }">
      <Text :fontSize="20">{{ sheet ? 'Gallery sheet' : 'Image gallery' }}</Text>
      <View :layout="{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }">
        <Pressable @press="close"><Text>Close gallery</Text></Pressable>
        <Pressable v-if="!sheet" @press="emit('openSheet')"><Text>Gallery sheet</Text></Pressable>
        <Pressable @press="compact = !compact"><Text>Resize viewport</Text></Pressable>
        <Pressable @press="extra = !extra"><Text>Change fields</Text></Pressable>
        <Pressable @press="measure"><Text>Measure scroll</Text></Pressable>
      </View>
      <Text v-if="size" :fontSize="13">{{ size }}</Text>
    </View>
    <ScrollView ref="scroller" :layout="compact ? { height: 270, flexGrow: 0 } : { flex: 1 }"
      :contentLayout="{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: safe.bottom + 16, gap: 10 }"
      :contentStyle="{ background: '#f4ead7' }" contentInsetAdjustmentBehavior="never" isNestedScrollingEnabled
      :showsVerticalScrollIndicator="!compact" :showsHorizontalScrollIndicator="false">
      <Text>Earthrise · Apollo 8 / NASA</Text>
      <Image :image="visible ? earth : undefined" recyclingKey="earth" :resizeMode="mode" decodeSize="view"
        :layout="{ width: '100%', height: 132 }" :style="{ background: '#d5c6b8' }" />
      <View :layout="{ flexDirection: 'row', gap: 12 }">
        <Pressable v-for="m in modes" :key="m" @press="mode = m"><Text>{{ m }}</Text></Pressable>
      </View>
      <Pressable @press="visible = !visible"><Text>{{ visible ? 'Clear photo' : 'Restore photo' }}</Text></Pressable>
      <View :layout="{ flexDirection: 'row', alignItems: 'center', gap: 16 }">
        <Image :image="ridge" resizeMode="contain" :layout="{ width: 96, height: 64 }" />
        <Image :image="orbit" resizeMode="contain" decodeSize="original" :layout="{ width: 52, height: 52 }"
          :style="effects ? { tintColor: '#44756f', filter: shadows } : {}" />
        <Pressable @press="effects = !effects"><Text>{{ effects ? 'Clear effects' : 'Tint and shadow' }}</Text></Pressable>
      </View>
      <Text v-for="n in extra ? 26 : 15" :key="n">Observation {{ n }}</Text>
      <TextInput placeholder="Final observation" :layout="{ height: 46 }" />
    </ScrollView>
  </View>
</template>
