import { useCallback, useEffect, useRef, useState } from 'react'
import {
  dismissKeyboard,
  Image,
  Pressable,
  Rows,
  Text,
  TextInput,
  View,
  useKeyboardInset,
  useSafeAreaInsets,
} from '../platform'
import { Icon } from './Icon'
import { photos } from './photos'
import { formatCount, makeHistory, type HistoryRow } from './data'
import { conversations } from './conversations'
import { MessageBubble } from './MessageBubble'
import { drafts, sent, sendMessage } from './state'
import type { Navigation, Row } from './types'
export function Thread({ navigation, route }: { navigation: Navigation; route: { params: { id: string } } }) {
  const id = route.params.id,
    chat = conversations.find((c) => c.id === id)!
  const safe = useSafeAreaInsets(),
    keyboard = useKeyboardInset()
  const [rows, setRows] = useState(() => makeHistory(chat, sent.get(id) ?? []))
  const [draft, setDraft] = useState(() => drafts.get(id) ?? '')
  const [panel, setPanel] = useState(false),
    [measuring, setMeasuring] = useState(false),
    [summary, setSummary] = useState('')
  const [anchor, setAnchor] = useState({ end: true, revision: 0 })
  const count = chat.count + (sent.get(id)?.length ?? 0)
  const stats = useRef({ live: 0, peak: 0, mounts: 0, token: 0 })
  const track = useCallback((delta: number) => {
    const s = stats.current
    s.live += delta
    if (s.token) {
      s.peak = Math.max(s.live, s.peak)
      if (delta > 0) s.mounts++
    }
  }, [])
  const renderRow = useCallback(
    (row: Row) =>
      row.type === 'message' ? (
        <MessageBubble message={row} group={chat.group} track={track} />
      ) : (
        row.type === 'day' && (
          <View layout={{ height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <Text
              fontSize={12}
              fontWeight="semibold"
              color="#c1d2c5"
              style={{ background: '#232c28', cornerRadius: 10 }}
              layout={{ paddingHorizontal: 10, paddingVertical: 3 }}
            >
              {row.label}
            </Text>
          </View>
        )
      ),
    [chat.group, track]
  )
  function jump(end: boolean) {
    setAnchor((a) => ({ end, revision: a.revision + 1 }))
  }
  function saveDraft(value: string) {
    setDraft(value)
    drafts.set(id, value)
  }
  function send() {
    if (!draft.trim()) return
    const extra: HistoryRow[] = []
    if (chat.time === 'Yesterday' && !sent.get(id)?.length)
      extra.push({ type: 'day', key: 'day-0', label: 'Today', height: 36 })
    extra.push(sendMessage(id, draft.trim()))
    setRows((old) => [...old, ...extra])
    setDraft('')
    jump(true)
  }
  useEffect(() => () => cancelAnimationFrame(stats.current.token), [])
  function measure() {
    const s = stats.current
    if (s.token) return
    s.mounts = 0
    s.peak = s.live
    setSummary('')
    setMeasuring(true)
    const intervals: number[] = []
    let first: number | undefined, previous: number | undefined
    function tick(now: number) {
      first ??= now
      if (previous !== undefined) intervals.push(now - previous)
      previous = now
      if (now - first < 6000) {
        s.token = requestAnimationFrame(tick)
        return
      }
      intervals.sort((a, b) => a - b)
      const p95 = intervals[Math.ceil(intervals.length * 0.95) - 1]
      s.token = 0
      setMeasuring(false)
      setSummary(
        s.mounts
          ? 'p95 ' + p95.toFixed(1) + ' ms · peak ' + s.peak + ' bubbles · ' + s.mounts + ' mounts'
          : 'No new bubbles appeared. Try again and scroll.'
      )
    }
    s.token = requestAnimationFrame(tick)
  }
  return (
    <View layout={{ flex: 1, paddingTop: safe.top }} style={{ background: '#101111' }}>
      <View
        layout={{ minHeight: 64, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 6 }}
      >
        <Pressable
          accessibilityLabel="Back"
          layout={{ width: 36, height: 46, justifyContent: 'center', alignItems: 'center' }}
          onPress={() => {
            navigation.goBack()
          }}
        >
          <Icon name="back" color="#e9eee9" size={22} />
        </Pressable>
        <Image
          image={photos[chat.photo]}
          layout={{ width: 41, height: 41, marginRight: 4, overflow: 'hidden' }}
          style={{ cornerRadius: 21 }}
        />
        <View layout={{ flex: 1, gap: 2 }}>
          <Text fontSize={17} numberOfLines={1} fontWeight="bold" color="#f4f4f4">
            {String(chat.name)}
          </Text>
          <Text fontSize={12} color="#a6aaa7">
            {String(formatCount(count)) + ' messages'}
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Scroll performance"
          layout={{ width: 43, height: 43, justifyContent: 'center', alignItems: 'center' }}
          style={{ background: '#292b2a', cornerRadius: 22 }}
          onPress={() => {
            setPanel(!panel)
            dismissKeyboard()
          }}
        >
          <Icon name="gauge" color="#e9eee9" size={22} />
        </Pressable>
      </View>
      {panel && (
        <View
          layout={{ paddingHorizontal: 14, paddingVertical: 9, gap: 6 }}
          style={{ background: '#1e2923' }}
        >
          <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              accessibilityLabel="Measure scrolling"
              disabled={measuring}
              layout={{ height: 35, paddingHorizontal: 12, justifyContent: 'center' }}
              style={{ background: '#145636', cornerRadius: 15 }}
              onPress={measure}
            >
              <Text fontSize={13} fontWeight="semibold" color="#ffffff">
                {String(measuring ? 'Measuring…' : 'Measure scrolling')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Jump to first message"
              layout={{ height: 38, flexDirection: 'row', gap: 4, alignItems: 'center' }}
              onPress={() => {
                jump(false)
              }}
            >
              <Icon name="up" color="#c7d9cc" size={14} />
              <Text fontSize={13} color="#e2f2df">
                {'First'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Jump to latest message"
              layout={{ height: 38, flexDirection: 'row', gap: 4, alignItems: 'center' }}
              onPress={() => {
                jump(true)
              }}
            >
              <Icon name="down" color="#c7d9cc" size={14} />
              <Text fontSize={13} color="#e2f2df">
                {'Latest'}
              </Text>
            </Pressable>
          </View>
          <Text fontSize={12} color="#bfccbf">
            {String(
              measuring
                ? 'Scroll through the chat for six seconds.'
                : summary || 'Measure JavaScript frame intervals while you scroll.'
            )}
          </Text>
        </View>
      )}
      <Rows rows={rows} renderRow={renderRow} anchor={anchor} padding={{ top: 8, bottom: 8 }} thread />
      <View
        layout={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingHorizontal: 12,
          paddingTop: 8,
          paddingBottom: safe.bottom + keyboard + 8,
        }}
      >
        <View
          layout={{ flex: 1, minHeight: 45, justifyContent: 'center', paddingHorizontal: 12 }}
          style={{ background: '#262b28', cornerRadius: 23 }}
        >
          <TextInput value={draft} placeholder="Message" layout={{ height: 44 }} onChange={saveDraft} />
        </View>
        <Pressable
          accessibilityLabel="Send message"
          disabled={!draft.trim()}
          layout={{ width: 45, height: 45, alignItems: 'center', justifyContent: 'center' }}
          style={{ background: draft.trim() ? '#20c366' : '#283d32', cornerRadius: 23 }}
          onPress={send}
        >
          <Icon name="send" size={21} color={draft.trim() ? '#ffffff' : '#9baa9e'} />
        </Pressable>
      </View>
    </View>
  )
}
