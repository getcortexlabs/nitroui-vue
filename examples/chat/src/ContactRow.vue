<script setup lang="ts">
import { Image, Pressable, Text, View } from '@getcortexlabs/nitroui-vue'
import type { Conversation } from './data'
import Icon from './Icon.vue'
import { photos } from './photos'
const props = defineProps<{ chat: Conversation; picker: boolean }>()
const emit = defineEmits<{ open: [id: string] }>()
</script>
<template>
  <Pressable :accessibilityLabel="chat.name" :layout="{ height: 74, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16 }" @press="emit('open', props.chat.id)">
    <Image androidEnableHardwareBitmap :image="photos[chat.photo]" :recyclingKey="chat.id" :layout="{ width: 54, height: 54, overflow: 'hidden' }" :style="{ cornerRadius: 27 }" />
    <View :layout="{ flex: 1, height: 74, justifyContent: 'center', gap: 4 }">
      <View :layout="{ flexDirection: 'row', alignItems: 'center', gap: 7 }">
        <Text :layout="{ flex: 1 }" iosRenderer="core-text" :numberOfLines="1" :fontSize="17" fontWeight="semibold" color="#f4f4f4">{{ chat.name }}</Text>
        <Text iosRenderer="core-text" :numberOfLines="1" v-if="!picker" :fontSize="12" :color="chat.unread ? '#27c967' : '#939393'">{{ chat.time }}</Text>
      </View>
      <View :layout="{ flexDirection: 'row', gap: 6, alignItems: 'center' }">
        <Text :layout="{ flex: 1 }" :fontSize="14" iosRenderer="core-text" :numberOfLines="1" ellipsizeMode="tail" color="#969696">{{ picker ? (chat.group ? 'Group' : 'Contact') : chat.preview }}</Text>
        <Icon v-if="!picker && chat.favorite" name="pin" :size="13" color="#929292" />
        <View v-if="!picker && chat.unread" :layout="{ minWidth: 21, height: 21, paddingHorizontal: 5, justifyContent: 'center', alignItems: 'center' }" :style="{ background: '#21c263', cornerRadius: 11 }">
          <Text iosRenderer="core-text" :numberOfLines="1" :fontSize="11" fontWeight="bold" color="#05140c">{{ chat.unread }}</Text>
        </View>
      </View>
      <View :layout="{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 0.6 }" :style="{ background: '#242424' }" />
    </View>
  </Pressable>
</template>
