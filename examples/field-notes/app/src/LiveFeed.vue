<script setup lang="ts">
import { onMounted, onScopeDispose, ref } from '@vue/runtime-core'
import { Text } from '@getcortexlabs/nitroui-vue'
import { WebSocket, type ListenerSubscription } from 'nitro-networking'
import Action from './Action.vue'

const origin = 'http://127.0.0.1:47831'
const result = ref('Loading observation')
const connection = ref('Connecting')
const update = ref('')
let request: AbortController | undefined
let socket: WebSocket | undefined
const listeners: ListenerSubscription[] = []

async function load(path = '/observation') {
  request?.abort()
  const current = new AbortController()
  request = current
  result.value = 'Loading observation'
  try {
    const response = await fetch(new URL(path, origin), { signal: current.signal })
    if (!response.ok) {
      await response.body?.cancel()
      throw new Error('HTTP ' + response.status)
    }
    const record: unknown = await response.json()
    if (!record || typeof record !== 'object' || !('title' in record) || typeof record.title !== 'string') {
      throw new Error('Invalid observation')
    }
    if (request === current) result.value = record.title
  } catch (error) {
    if (request === current) {
      const message = error instanceof Error ? error.message : String(error)
      result.value = current.signal.aborted ? 'Request cancelled' : 'Request failed: ' + message.split('\n')[0]
    }
  } finally {
    if (request === current) request = undefined
  }
}

onMounted(() => {
  void load()
  const url = new URL('/live', origin)
  url.protocol = 'ws:'
  const live = new WebSocket(url.href)
  socket = live
  let failed = false
  listeners.push(
    live.addOnOpenedListener(() => { if (socket === live) connection.value = 'Connected' }),
    live.addOnMessageReceivedListener(data => {
      if (socket === live && typeof data === 'string') update.value = data
    }),
    live.addOnErrorListener(error => {
      failed = true
      if (socket === live) connection.value = 'Socket error: ' + error.message.split('\n')[0]
    }),
    live.addOnClosedListener(() => {
      if (socket === live && !failed) connection.value = 'Disconnected'
    }),
  )
})

onScopeDispose(() => {
  const pending = request
  request = undefined
  pending?.abort()
  const live = socket
  socket = undefined
  for (const listener of listeners) listener.remove()
  live?.close()
})
</script>
<template>
  <Text>{{ result }}</Text>
  <Text>{{ connection }}</Text>
  <Text v-if="update">{{ update }}</Text>
  <Action label="Refresh observation" @press="load()" />
  <Action label="Slow request" @press="load('/slow')" />
  <Action label="Cancel request" @press="request?.abort()" />
  <Action label="Try HTTP error" @press="load('/unavailable')" />
</template>
