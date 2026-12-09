<script setup lang="ts">
import { ref } from '@vue/runtime-core'
import { Pressable, ScrollView, Text, TextInput, View, useNavigation, useSafeAreaInsets } from '@getcortexlabs/nitroui-vue'
import Greeting from './Greeting.vue'
import Detail from './Detail.vue'
import Rows from './Rows.vue'
import Composer from './Composer.vue'
import StyleLab from './StyleLab.vue'
import Gallery from './Gallery.vue'
import MixedList from './MixedList.vue'
import ViewportLab from './ViewportLab.vue'
import MotionLab from './MotionLab.vue'
import MaskLab from './MaskLab.vue'
import GlassLab from './GlassLab.vue'
import PhotoTransitions from './PhotoTransitions.vue'
import RouteLab from './RouteLab.vue'
import Draft from '../../../examples/field-notes/app/src/Draft.vue'
import TextLab from './TextLab.vue'

const activeDemo = ref<'profile' | 'composer' | 'text' | 'gallery' | 'mixed' | 'viewport' | 'motion' | 'mask' | 'routes' | 'photos' | 'glass'>('profile')
const name = ref('')
const count = ref(0)
const extra = ref(false)
const navigation = useNavigation()
const safe = useSafeAreaInsets()
</script>

<template>
  <Composer v-if="activeDemo === 'composer'" @close="activeDemo = 'profile'" @openSheet="navigation.present(Composer, { sheet: true })" />
  <TextLab v-else-if="activeDemo === 'text'" @close="activeDemo = 'profile'" />
  <Gallery v-else-if="activeDemo === 'gallery'" @close="activeDemo = 'profile'" @openSheet="navigation.present(Gallery, { sheet: true })" />
  <MixedList v-else-if="activeDemo === 'mixed'" @close="activeDemo = 'profile'" />
  <ViewportLab v-else-if="activeDemo === 'viewport'" @close="activeDemo = 'profile'" />
  <MotionLab v-else-if="activeDemo === 'motion'" @close="activeDemo = 'profile'" />
  <GlassLab v-else-if="activeDemo === 'glass'" @close="activeDemo = 'profile'" />
  <MaskLab v-else-if="activeDemo === 'mask'" @close="activeDemo = 'profile'" />
  <PhotoTransitions v-else-if="activeDemo === 'photos'" @close="activeDemo = 'profile'" />
  <RouteLab v-else-if="activeDemo === 'routes'" @close="activeDemo = 'profile'" />
  <ScrollView v-else contentInsetAdjustmentBehavior="never" :layout="{ flexGrow: 1 }">
    <View :layout="{ padding: 28, paddingTop: safe.top + 28, gap: 16 }">
      <Pressable accessibilityLabel="Storage and drafts" @press="navigation.present(Draft)"><Text>Storage and drafts</Text></Pressable>
      <Pressable accessibilityLabel="Liquid Glass" @press="activeDemo = 'glass'"><Text>Liquid Glass</Text></Pressable>
      <Pressable accessibilityLabel="Masks and buttons" @press="activeDemo = 'mask'"><Text>Masks and buttons</Text></Pressable>
      <Pressable accessibilityLabel="Named routes" @press="activeDemo = 'routes'"><Text>Named routes</Text></Pressable>
      <Pressable accessibilityLabel="Photo transitions" @press="activeDemo = 'photos'"><Text>Photo transitions</Text></Pressable>
      <Greeting :name="name" @clear="name = ''" />
      <View :layout="{ flexDirection: 'row', alignItems: 'center', margin: 4, gap: 12 }">
        <Text>Name</Text>
        <TextInput v-model="name" placeholder="Your name" :layout="{ flexGrow: 1, height: 48 }" />
      </View>
      <View :layout="{ flexDirection: 'row', alignItems: 'center', gap: 12, margin: 4 }">
        <Pressable @press="count++"><Text>Increment</Text></Pressable>
        <Text>Count {{ count }}</Text>
        <Pressable disabled @press="count++"><Text>Disabled</Text></Pressable>
      </View>
      <Pressable @press="activeDemo = 'viewport'"><Text>List viewport</Text></Pressable>
      <Pressable @press="activeDemo = 'motion'"><Text>Gestures and motion</Text></Pressable>
      <Pressable @press="navigation.present(Detail, { name })"><Text>Open details</Text></Pressable>
      <Pressable @press="activeDemo = 'composer'"><Text>Screen and keyboard</Text></Pressable>
      <Pressable @press="activeDemo = 'text'"><Text>Typography and editing</Text></Pressable>
      <Pressable @press="activeDemo = 'gallery'"><Text>Images and scroll</Text></Pressable>
      <Pressable @press="activeDemo = 'mixed'"><Text>Mixed list</Text></Pressable>
      <Pressable @press="navigation.present(StyleLab)"><Text>Layout and paint</Text></Pressable>
      <Pressable @press="navigation.present(Rows)"><Text>Open 1,000 rows</Text></Pressable>
      <Pressable @press="extra = !extra"><Text>{{ extra ? 'Hide fields' : 'Show fields' }}</Text></Pressable>
      <View v-if="extra" :layout="{ gap: 12 }">
        <Text v-for="i in 30" :key="i">Field {{ i }}</Text>
        <TextInput placeholder="Last field" :layout="{ height: 48 }" />
      </View>
    </View>
  </ScrollView>
</template>
