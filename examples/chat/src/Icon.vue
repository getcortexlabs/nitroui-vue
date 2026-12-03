<script setup lang="ts">
import { Image } from '@getcortexlabs/nitroui-vue'
import chat from './assets/chat.svg'
import write from './assets/write.svg'
import search from './assets/search.svg'
import pin from './assets/pin.svg'
import arrow from './assets/arrow.svg'
import back from './assets/back.svg'
import send from './assets/send.svg'
import gauge from './assets/gauge.svg'
import checks from './assets/checks.svg'
import down from './assets/down.svg'
import up from './assets/up.svg'
import close from './assets/close.svg'
import dots from './assets/dots.svg'
import camera from './assets/camera.svg'
import plus from './assets/plus.svg'
import archive from './assets/archive.svg'
import phone from './assets/phone.svg'
import people from './assets/people.svg'
import status from './assets/status.svg'
import star from './assets/star.svg'
import photo from './assets/photo.svg'
const icons = { chat, write, search, pin, arrow, back, send, gauge, checks, down, up, close, dots, camera, plus, archive, phone, people, status, star, photo }
withDefaults(defineProps<{ name: keyof typeof icons; size?: number; color?: string }>(), { size: 22, color: '#1a362b' })
</script>
<template>
  <Image :image="icons[name]" resizeMode="contain" :style="{ tintColor: color }" :layout="{ width: size, height: size }" />
</template>
