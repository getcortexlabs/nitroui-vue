<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from '@vue/runtime-core'
import { AnimationCurve, GestureRecognizerState as State, Pressable, ScrollView, Text, View,
  useGesture, useSafeAreaInsets, useViewAnimation, type ViewHandle } from '@getcortexlabs/nitroui-vue'

const emit = defineEmits<{ close: [] }>()
const safe = useSafeAreaInsets()
const card = useTemplateRef<ViewHandle>('card')
const animation = useViewAnimation(card)
const visible = ref(true), styleScale = ref(1), stars = ref(0)
const status = ref('Ready'), drag = ref('Drag horizontally')
const abortHold = ref(false)
let cancelTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => clearTimeout(cancelTimer))
const doubleTap = useGesture('tap', { numberOfTapsRequired: 2, onTap: () => stars.value++ })
let origin = 0
const pan = useGesture('pan', {
  gestureRecognizerShouldBegin(g, view) {
    const { x, y } = g.translation(view.parent ?? view)
    return Math.abs(x) > Math.abs(y)
  },
  onPan(g, view) {
    const parent = view.parent ?? view
    if (g.state === State.Began) origin = view.translation.x
    const x = Math.min(90, Math.max(-90, origin + g.translation(parent).x))
    view.setTranslation(x, 0, 0)
    drag.value = 'Drag ' + Math.round(x) + ' · Velocity ' + Math.round(g.velocity(parent).x)
  },
})
const hold = useGesture('longPress', {
  minimumPressDuration: 0.12,
  onLongPress(g) {
    if (g.state === State.Began) {
      status.value = 'Pressed'
      animation.timing(0.14, AnimationCurve.EaseOut, v => v.setScale(0.88, 0.88, 1))
      if (abortHold.value) cancelTimer = setTimeout(() => { g.isEnabled = false }, 220)
    } else if (g.state === State.Ended || g.state === State.Cancelled) {
      clearTimeout(cancelTimer)
      status.value = g.state === State.Cancelled ? 'Cancelled' : 'Released'
      abortHold.value = false
      g.isEnabled = true
      animation.spring(0.45, 0.76, v => v.setScale(1, 1, 1))
    }
  },
})
function run(delayed: boolean) {
  status.value = delayed ? 'Waiting' : 'Running'
  animation.timing(2, AnimationCurve.EaseInOut, view => {
    view.setScale(0.7, 0.7, 1)
  }, delayed ? 1 : undefined)
}
function reset() {
  animation.stop()
  styleScale.value = styleScale.value === 1 ? 0.95 : 1
  status.value = 'Style ' + styleScale.value
}
function toggleCard() {
  clearTimeout(cancelTimer)
  abortHold.value = false
  hold.isEnabled = true
  visible.value = !visible.value
  status.value = visible.value ? 'Ready' : 'Removed'
}
</script>
<template>
  <View :layout="{ flex: 1, paddingTop: safe.top + 8, paddingBottom: safe.bottom }" :style="{ background: '#fff8eb' }">
    <View :layout="{ gap: 5, paddingHorizontal: 16, paddingBottom: 8 }">
      <Text :fontSize="23">Gesture studio</Text>
      <View :layout="{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }">
        <Pressable @press="emit('close')"><Text>Close studio</Text></Pressable>
        <Pressable @press="run(false)"><Text>Start</Text></Pressable>
        <Pressable @press="run(true)"><Text>Delay</Text></Pressable>
        <Pressable @press="animation.pause(); status = 'Paused'"><Text>Pause</Text></Pressable>
        <Pressable @press="animation.resume(); status = 'Resumed'"><Text>Resume</Text></Pressable>
        <Pressable @press="animation.stop(); status = 'Stopped'"><Text>Stop</Text></Pressable>
        <Pressable @press="reset"><Text>Apply style</Text></Pressable>
        <Pressable @press="toggleCard"><Text>{{ visible ? 'Remove card' : 'Restore card' }}</Text></Pressable>
        <Pressable @press="abortHold = true; status = 'Hold to cancel'"><Text>Cancel next hold</Text></Pressable>
      </View>
      <Text>Motion · {{ status }}</Text>
    </View>
    <ScrollView :layout="{ flex: 1 }" :contentLayout="{ padding: 18, gap: 14 }" contentInsetAdjustmentBehavior="never">
      <View v-if="visible" ref="card" :gestureRecognizers="[hold]" :style="{ scale: styleScale, background: '#f6b88d', cornerRadius: 12 }"
        :layout="{ height: 92, justifyContent: 'center', alignItems: 'center' }"><Text>Hold to preview</Text></View>
      <View :gestureRecognizers="[pan]" :layout="{ width: 182, height: 72, alignSelf: 'center', justifyContent: 'center', alignItems: 'center' }"
        :style="{ background: '#d2e1d5', cornerRadius: 9 }"><Text>Drag card</Text></View>
      <Text>{{ drag }}</Text>
      <View :gestureRecognizers="[doubleTap]" :layout="{ padding: 14 }" :style="{ background: '#ebe0cc' }"><Text>Double tap · {{ stars }}</Text></View>
      <Text v-for="i in 30" :key="i">Studio note {{ i }}</Text>
    </ScrollView>
  </View>
</template>
