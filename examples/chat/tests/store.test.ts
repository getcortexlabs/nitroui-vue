import { expect, test } from 'bun:test'
import { computed, isReactive } from '@vue/runtime-core'
import { createInbox } from '../src/store'
import { conversations } from '../src/conversations'

test('reads and sends update the inbox while untouched rows keep their identity', () => {
  const inbox = createInbox()
  const [first, second] = conversations
  const unread = computed(() => inbox.unreadCount)
  const originalCount = unread.value
  expect(isReactive(inbox.chatAt(inbox.order[1]))).toBe(false)
  inbox.markRead(second.id)
  expect(unread.value).toBe(originalCount - 1)
  const read = inbox.chatAt(inbox.order[1])
  inbox.markRead(second.id)
  expect(inbox.chatAt(inbox.order[1])).toBe(read)
  inbox.drafts.set(second.id, 'Hello')
  const message = inbox.send(second.id, 'Hello')
  expect(inbox.chatAt(inbox.order[0])).toEqual({ ...second, unread: 0, preview: 'You: Hello', time: message.time })
  expect(inbox.chatAt(inbox.order[1])).toBe(first)
  expect(inbox.order.length).toBe(conversations.length)
  expect(inbox.drafts.has(second.id)).toBe(false)
  inbox.send(second.id, 'Again')
  expect(inbox.chatAt(inbox.order[0]).preview).toBe('You: Again')
  expect(inbox.messages(second.id)).toHaveLength(2)
  expect(createInbox().chatAt(1).unread).toBeGreaterThan(0)
})

test('every indexed conversation remains reachable and archived reads leave the badge alone', () => {
  const inbox = createInbox()
  const visible = conversations.filter(chat => !chat.archived)
  expect(inbox.active.map(inbox.chatAt)).toEqual(visible)
  expect(inbox.order.map(inbox.chatAt)).toEqual(conversations)
  const count = inbox.unreadCount
  const archived = conversations.find(chat => chat.archived && chat.unread)!
  inbox.markRead(archived.id)
  inbox.markRead('chat-')
  expect(inbox.unreadCount).toBe(count)
  const last = conversations.at(-1)!
  inbox.send(last.id, 'Hello from the last chat')
  expect(inbox.chatAt(inbox.active[0]).id).toBe(last.id)
  expect(inbox.active).toHaveLength(1_994)
})
