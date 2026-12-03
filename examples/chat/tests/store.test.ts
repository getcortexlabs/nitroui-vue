import { expect, test } from 'bun:test'
import { computed, isReactive } from '@vue/runtime-core'
import { createInbox } from '../src/store'
import { conversations } from '../src/data'

test('reads and sends update the inbox while untouched rows keep their identity', () => {
  const inbox = createInbox()
  const [first, second] = conversations
  const unread = computed(() => inbox.chats.filter(chat => chat.unread > 0).length)
  const originalCount = unread.value
  expect(isReactive(inbox.chats[1])).toBe(false)
  inbox.markRead(second.id)
  expect(unread.value).toBe(originalCount - 1)
  const read = inbox.chats[1]
  inbox.markRead(second.id)
  expect(inbox.chats[1]).toBe(read)
  inbox.drafts.set(second.id, 'Hello')
  const message = inbox.send(second.id, 'Hello')
  expect(inbox.chats[0]).toEqual({ ...second, unread: 0, preview: 'You: Hello', time: message.time })
  expect(inbox.chats[1]).toBe(first)
  expect(inbox.chats.length).toBe(conversations.length)
  expect(inbox.drafts.has(second.id)).toBe(false)
  inbox.send(second.id, 'Again')
  expect(inbox.chats[0].preview).toBe('You: Again')
  expect(inbox.messages(second.id)).toHaveLength(2)
  expect(createInbox().chats[1].unread).toBeGreaterThan(0)
})
