import { computed, inject, shallowReactive, shallowRef, type InjectionKey } from '@vue/runtime-core'
import { clock, conversationAt, conversationCount, indexForId, isArchivedIndex, unreadAt, type Conversation, type Message } from './data'

export function createInbox() {
  const order = shallowRef(Array.from({ length: conversationCount }, (_, index) => index))
  const active = computed(() => order.value.filter(index => !isArchivedIndex(index)))
  const edited = shallowReactive(new Map<number, Conversation>())
  const unread = shallowRef(active.value.reduce((total, index) => total + Number(unreadAt(index) > 0), 0))
  const sent = shallowReactive(new Map<string, readonly Message[]>())
  const drafts = new Map<string, string>()
  function chatAt(index: number) { return edited.get(index) ?? conversationAt(index) }
  function messages(id: string): readonly Message[] { return sent.get(id) ?? [] }
  function markRead(id: string) {
    const index = indexForId(id)
    if (!Number.isInteger(index) || index < 0 || index >= conversationCount) return
    const chat = chatAt(index)
    if (chat.id !== id || !chat.unread) return
    edited.set(index, { ...chat, unread: 0 })
    if (!chat.archived) unread.value--
  }
  function send(id: string, text: string) {
    const position = indexForId(id)
    const chat = chatAt(position)
    const now = new Date()
    const index = chat.count + messages(id).length
    const message: Message = { type: 'message', key: 'sent-' + index, index, body: text, time: clock(now.getHours() * 60 + now.getMinutes()), mine: true, author: 'You' }
    sent.set(id, [...messages(id), message])
    edited.set(position, { ...chat, preview: 'You: ' + text, time: message.time })
    if (order.value[0] !== position) order.value = [position, ...order.value.filter(i => i !== position)]
    drafts.delete(id)
    return message
  }
  return { get order() { return order.value }, get active() { return active.value }, get unreadCount() { return unread.value }, chatAt, drafts, messages, markRead, send }
}
export const inboxKey: InjectionKey<ReturnType<typeof createInbox>> = Symbol('inbox')
export function useInbox() { return inject(inboxKey)! }
