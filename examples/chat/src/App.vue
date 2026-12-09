<script setup lang="ts">
import { provide } from '@vue/runtime-core'
import { NavigationContainer, createRouteNavigation, useViewController } from '@getcortexlabs/nitroui-vue'
import Inbox from './Inbox.vue'
import Thread from './Thread.vue'
import { createInbox, inboxKey } from './store'
import type { Routes } from './data'

useViewController().view.setBackgroundColor(0x0b0b0bff)
provide(inboxKey, createInbox())
const navigation = createRouteNavigation<Routes>({
  type: 'stack', initialRoute: 'Inbox', defaults: { headerShown: false },
  screens: { Inbox: { component: Inbox }, Contacts: { component: Inbox }, Chat: { component: Thread } },
})
</script>
<template><NavigationContainer :navigation="navigation" /></template>
