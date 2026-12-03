import { useCallback, useMemo, useState } from 'react'
import {
  dismissKeyboard,
  Image,
  Pressable,
  Rows,
  Text,
  TextInput,
  View,
  useSafeAreaInsets,
} from '../platform'
import { Icon } from './Icon'
import { photos } from './photos'
import { featuredId, formatCount } from './data'
import { ContactRow } from './ContactRow'
import { markRead, useChats } from './state'
import type { Navigation, Row } from './types'
const tabs = [
  { name: 'Updates', icon: 'status' },
  { name: 'Calls', icon: 'phone' },
  { name: 'Communities', icon: 'people' },
  { name: 'Chats', icon: 'chat' },
  { name: 'You', icon: 'star' },
] as const
const filters = ['All', 'Unread', 'Favorites', 'Groups']
const circle = { width: 43, height: 43, alignItems: 'center', justifyContent: 'center' } as const
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
export function Inbox({ navigation, route }: { navigation: Navigation; route: { name: string } }) {
  const chats = useChats(),
    safe = useSafeAreaInsets(),
    picker = route.name === 'Contacts'
  const [search, setSearch] = useState(''),
    [filter, setFilter] = useState('All'),
    [tab, setTab] = useState('Chats')
  const [menu, setMenu] = useState(false),
    [archived, setArchived] = useState(false),
    [media, setMedia] = useState(false)
  const archivedCount = useMemo(() => chats.filter((c) => c.archived).length, [chats])
  const unreadCount = useMemo(() => chats.filter((c) => !c.archived && c.unread).length, [chats])
  const list = useMemo(() => {
    const term = fold(search.trim())
    return chats
      .filter((c) => {
        if (
          !picker &&
          (!!c.archived !== archived ||
            ((tab === 'Communities' || filter === 'Groups') && !c.group) ||
            (filter === 'Unread' && !c.unread) ||
            (filter === 'Favorites' && !c.favorite))
        )
          return false
        return !term || fold(c.name).includes(term)
      })
      .map((chat) => ({ type: 'contact', key: chat.id, height: 74, chat } as const))
  }, [chats, search, picker, archived, tab, filter])
  const showsList = !media && (picker || tab === 'Chats' || tab === 'Communities')
  const title = picker ? 'New chat' : media ? 'Media' : archived ? 'Archived' : tab
  const open = useCallback(
    (id: string) => {
      dismissKeyboard()
      markRead(id)
      if (picker) navigation.replace('Chat', { id })
      else navigation.push('Chat', { id })
    },
    [navigation, picker]
  )
  const renderRow = useCallback(
    (row: Row) => row.type === 'contact' && <ContactRow chat={row.chat} picker={picker} onOpen={open} />,
    [open, picker]
  )
  function selectTab(name: string) {
    dismissKeyboard()
    setTab(name)
    setSearch('')
    setFilter('All')
    setMedia(false)
    setArchived(false)
    setMenu(false)
  }
  function showArchive() {
    selectTab('Chats')
    setArchived(true)
  }
  return (
    <View layout={{ flex: 1, paddingTop: safe.top + 4 }} style={{ background: '#0b0b0b' }}>
      <View layout={{ paddingHorizontal: 16, gap: 10 }}>
        <View
          layout={{ height: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          {(picker || archived || media) && (
            <Pressable
              accessibilityLabel="Back"
              layout={circle}
              style={{ background: '#252525', cornerRadius: 22 }}
              onPress={() => {
                picker ? navigation.goBack() : selectTab('Chats')
              }}
            >
              <Icon name="back" color="#ffffff" />
            </Pressable>
          )}
          {!picker && !archived && !media && (
            <Pressable
              accessibilityLabel="More options"
              layout={circle}
              style={{ background: '#252525', cornerRadius: 22 }}
              onPress={() => {
                setMenu(!menu)
              }}
            >
              <Icon name="dots" color="#ffffff" />
            </Pressable>
          )}
          {!picker && !archived && !media && (
            <View layout={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                accessibilityLabel="Chat media"
                layout={circle}
                style={{ background: '#252525', cornerRadius: 22 }}
                onPress={() => {
                  setMedia(true)
                  setMenu(false)
                }}
              >
                <Icon name="camera" color="#ffffff" />
              </Pressable>
              <Pressable
                accessibilityLabel="New chat"
                layout={circle}
                style={{ background: '#21c362', cornerRadius: 22 }}
                onPress={() => {
                  navigation.push('Contacts')
                }}
              >
                <Icon name="plus" color="#08130c" size={26} />
              </Pressable>
            </View>
          )}
        </View>
        {menu && (
          <View
            layout={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 16,
              paddingHorizontal: 12,
              height: 40,
            }}
            style={{ background: '#242424', cornerRadius: 12 }}
          >
            <Pressable accessibilityLabel="Show archived chats" onPress={showArchive}>
              <Text color="#ffffff" fontSize={14}>
                {'Archived'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="About this demo"
              onPress={() => {
                selectTab('You')
              }}
            >
              <Text color="#ffffff" fontSize={14}>
                {'About this demo'}
              </Text>
            </Pressable>
          </View>
        )}
        <Text fontSize={34} fontWeight="bold" color="#ffffff">
          {String(title)}
        </Text>
        {showsList && (
          <View
            layout={{ height: 40, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 6 }}
            style={{ background: '#222222', cornerRadius: 16 }}
          >
            <Icon name="search" size={19} color="#959595" />
            <TextInput
              value={search}
              onChange={setSearch}
              placeholder={picker ? 'Search contacts' : 'Search chats'}
              layout={{ flex: 1, height: 40 }}
            />
            {search.length > 0 && (
              <Pressable
                accessibilityLabel="Clear search"
                layout={{ width: 34, height: 38, justifyContent: 'center', alignItems: 'center' }}
                onPress={() => {
                  setSearch('')
                }}
              >
                <Icon name="close" color="#aaaaaa" size={16} />
              </Pressable>
            )}
          </View>
        )}
        {showsList && !picker && !archived && tab === 'Chats' && (
          <View layout={{ flexDirection: 'row', gap: 6, paddingVertical: 3 }}>
            {filters.map((f) => (
              <Pressable
                key={f}
                accessibilityLabel={f}
                layout={{
                  height: 33,
                  paddingHorizontal: 11,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                }}
                style={{
                  background: f === filter ? '#103429' : '#181818',
                  borderColor: f === filter ? '#28493c' : '#303030',
                  cornerRadius: 17,
                }}
                onPress={() => {
                  setFilter(f)
                }}
              >
                <Text fontSize={13} fontWeight="semibold" color={f === filter ? '#e1f9db' : '#aaa9a9'}>
                  {String(f) + String(f === 'Unread' && unreadCount > 99 ? ' 99+' : '')}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
      {showsList && !picker && !archived && tab === 'Chats' && filter === 'All' && !search && (
        <Pressable
          accessibilityLabel="Archived"
          layout={{ height: 55, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 14 }}
          onPress={showArchive}
        >
          <View layout={{ width: 54, alignItems: 'center' }}>
            <Icon name="archive" color="#a0a0a0" size={21} />
          </View>
          <Text layout={{ flex: 1 }} fontWeight="semibold" fontSize={16} color="#a0a0a0">
            {'Archived'}
          </Text>
          <Text fontSize={13} color="#999999">
            {String(archivedCount)}
          </Text>
        </Pressable>
      )}
      {showsList && list.length > 0 && (
        <Rows
          rows={list}
          renderRow={renderRow}
          padding={{ bottom: picker ? safe.bottom + 10 : safe.bottom + 86 }}
        />
      )}
      {showsList && !list.length && (
        <Text layout={{ padding: 20 }} color="#a9a9a9">
          {'No chats found.'}
        </Text>
      )}
      {!showsList && (media || tab === 'Updates') && (
        <View layout={{ padding: 16, gap: 10 }}>
          <Text fontSize={14} color="#aaa">
            {String(media ? 'Photos from chats' : 'Recent updates')}
          </Text>
          <Pressable
            accessibilityLabel="Open trail photo"
            layout={{ height: 200, overflow: 'hidden', justifyContent: 'flex-end' }}
            style={{ background: '#242424', cornerRadius: 18 }}
            onPress={() => {
              open(featuredId)
            }}
          >
            <Image
              image={photos[0]}
              layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}
            />
            <View layout={{ padding: 12 }} style={{ background: '#121212b8' }}>
              <Text fontWeight="bold" color="#fff">
                {'Saturday Hike'}
              </Text>
            </View>
          </Pressable>
        </View>
      )}
      {!showsList && !media && tab === 'You' && (
        <View layout={{ padding: 20, gap: 12 }}>
          <Image
            image={photos[11]}
            layout={{ width: 76, height: 76, overflow: 'hidden' }}
            style={{ cornerRadius: 38 }}
          />
          <Text fontSize={22} fontWeight="bold" color="#fff">
            {'Riley'}
          </Text>
          <Text fontSize={15} color="#a8a8a8">
            {String(formatCount(chats.length)) + ' local chats · 10,000 messages per chat'}
          </Text>
        </View>
      )}
      {!showsList && !media && tab === 'Calls' && (
        <View layout={{ padding: 20, gap: 10 }}>
          <Text fontSize={18} fontWeight="semibold" color="#efefef">
            {'No recent calls'}
          </Text>
        </View>
      )}
      {!picker && (
        <View
          layout={{
            position: 'absolute',
            left: 13,
            right: 13,
            bottom: Math.max(7, safe.bottom - 12),
            height: 62,
            flexDirection: 'row',
            padding: 4,
            borderWidth: 1,
          }}
          style={{ cornerRadius: 32, background: '#272727', borderColor: '#424242' }}
        >
          {tabs.map((t) => (
            <Pressable
              key={t.name}
              accessibilityLabel={'Tab ' + t.name}
              layout={{ flex: 1, gap: 2, alignItems: 'center', justifyContent: 'center' }}
              style={{ cornerRadius: 27, background: tab === t.name ? '#131313' : '#272727' }}
              onPress={() => {
                selectTab(t.name)
              }}
            >
              {t.name === 'You' && (
                <Image
                  image={photos[11]}
                  layout={{ width: 24, height: 24, overflow: 'hidden' }}
                  style={{ cornerRadius: 12 }}
                />
              )}
              {t.name !== 'You' && <Icon name={t.icon} color="#ffffff" size={23} />}
              {t.name === 'Chats' && unreadCount > 0 && (
                <View
                  layout={{ position: 'absolute', top: 0, right: 1, paddingHorizontal: 4 }}
                  style={{ background: '#21c362', cornerRadius: 9 }}
                >
                  <Text fontSize={10} fontWeight="bold" color="#06180d">
                    {String(unreadCount > 99 ? '99+' : unreadCount)}
                  </Text>
                </View>
              )}
              <Text fontSize={10} fontWeight="semibold" numberOfLines={1} color="#f4f4f4">
                {String(t.name)}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}
