import { inject, shallowReactive, shallowRef, type InjectionKey } from '@vue/runtime-core'
import { clock, conversations, type Conversation, type Message } from './data'

export function createInbox() {
  const chats = shallowRef<readonly Conversation[]>(conversations)
  const sent = shallowReactive(new Map<string, readonly Message[]>())
  const drafts = new Map<string, string>()
  function messages(id: string): readonly Message[] { return sent.get(id) ?? [] }
  function markRead(id: string) {
    const rows = chats.value
    const index = rows.findIndex(chat => chat.id === id)
    if (index < 0 || !rows[index].unread) return
    const next = rows.slice()
    next[index] = { ...rows[index], unread: 0 }
    chats.value = next
  }
  function send(id: string, text: string) {
    const rows = chats.value
    const oldIndex = rows.findIndex(chat => chat.id === id)
    const chat = rows[oldIndex]
    const now = new Date()
    const index = chat.count + messages(id).length
    const message: Message = { type: 'message', key: 'sent-' + index, index, body: text, time: clock(now.getHours() * 60 + now.getMinutes()), mine: true, author: 'You' }
    sent.set(id, [...messages(id), message])
    const updated = { ...chat, preview: 'You: ' + text, time: message.time }
    const next = rows.slice()
    next.splice(oldIndex, 1)
    next.unshift(updated)
    chats.value = next
    drafts.delete(id)
    return message
  }
  return { get chats() { return chats.value }, drafts, messages, markRead, send }
}
export const inboxKey: InjectionKey<ReturnType<typeof createInbox>> = Symbol('inbox')
export function useInbox() { return inject(inboxKey)! }
