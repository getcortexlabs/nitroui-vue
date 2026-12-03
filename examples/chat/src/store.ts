import { inject, shallowReactive, type InjectionKey } from '@vue/runtime-core'
import { clock, conversations, type Message } from './data'

export function createInbox() {
  const chats = shallowReactive([...conversations])
  const sent = shallowReactive(new Map<string, readonly Message[]>())
  const drafts = new Map<string, string>()
  function messages(id: string): readonly Message[] { return sent.get(id) ?? [] }
  function markRead(id: string) {
    const index = chats.findIndex(chat => chat.id === id)
    if (index >= 0 && chats[index].unread) chats[index] = { ...chats[index], unread: 0 }
  }
  function send(id: string, text: string) {
    const oldIndex = chats.findIndex(chat => chat.id === id)
    const chat = chats[oldIndex]
    const now = new Date()
    const index = chat.count + messages(id).length
    const message: Message = { type: 'message', key: 'sent-' + index, index, body: text, time: clock(now.getHours() * 60 + now.getMinutes()), mine: true, author: 'You' }
    sent.set(id, [...messages(id), message])
    const updated = { ...chat, preview: 'You: ' + text, time: message.time }
    if (oldIndex === 0) chats[0] = updated
    else {
      chats.splice(oldIndex, 1)
      chats.unshift(updated)
    }
    drafts.delete(id)
    return message
  }
  return { chats, drafts, messages, markRead, send }
}
export const inboxKey: InjectionKey<ReturnType<typeof createInbox>> = Symbol('inbox')
export function useInbox() { return inject(inboxKey)! }
