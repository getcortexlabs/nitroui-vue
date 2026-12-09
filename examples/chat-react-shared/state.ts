import { useSyncExternalStore } from 'react'
import { clock, type Message } from './data'
import { conversations } from './conversations'

let chats = conversations.map((chat) => ({ ...chat }))
const listeners = new Set<() => void>()
export const drafts = new Map<string, string>()
export const sent = new Map<string, Message[]>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
function notify() {
  for (const listener of listeners) listener()
}
export function useChats() {
  return useSyncExternalStore(subscribe, () => chats)
}
export function markRead(id: string) {
  if (!chats.find((c) => c.id === id)?.unread) return
  chats = chats.map((c) => (c.id === id ? { ...c, unread: 0 } : c))
  notify()
}
export function sendMessage(id: string, body: string) {
  const chat = chats.find((c) => c.id === id)!
  const previous = sent.get(id) ?? []
  const index = chat.count + previous.length
  const now = new Date()
  const time = clock(now.getHours() * 60 + now.getMinutes())
  const message: Message = {
    type: 'message',
    key: 'sent-' + index,
    index,
    mine: true,
    author: 'You',
    body,
    time,
  }
  sent.set(id, [...previous, message])
  chats = [{ ...chat, preview: 'You: ' + body, time }, ...chats.filter((c) => c.id !== id)]
  drafts.delete(id)
  notify()
  return message
}
