import { memo } from 'react'
import { Image, Pressable, Text, View } from '../platform'
import { Icon } from './Icon'
import { photos } from './photos'
import type { Conversation } from './data'
export const ContactRow = memo(function ContactRow({
  chat,
  picker,
  onOpen,
}: {
  chat: Conversation
  picker: boolean
  onOpen: (id: string) => void
}) {
  return (
    <Pressable
      accessibilityLabel={chat.name}
      layout={{ height: 74, flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 16 }}
      onPress={() => {
        onOpen(chat.id)
      }}
    >
      <Image
        image={photos[chat.photo]}
        recyclingKey={chat.id}
        layout={{ width: 54, height: 54, overflow: 'hidden' }}
        style={{ cornerRadius: 27 }}
      />
      <View layout={{ flex: 1, height: 74, justifyContent: 'center', gap: 4 }}>
        <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
          <Text layout={{ flex: 1 }} numberOfLines={1} fontSize={17} fontWeight="semibold" color="#f4f4f4">
            {String(chat.name)}
          </Text>
          {!picker && (
            <Text fontSize={12} color={chat.unread ? '#27c967' : '#939393'}>
              {String(chat.time)}
            </Text>
          )}
        </View>
        <View layout={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <Text layout={{ flex: 1 }} fontSize={14} numberOfLines={1} ellipsizeMode="tail" color="#969696">
            {String(picker ? (chat.group ? 'Group' : 'Contact') : chat.preview)}
          </Text>
          {!picker && chat.favorite && <Icon name="pin" size={13} color="#929292" />}
          {!picker && chat.unread > 0 && (
            <View
              layout={{
                minWidth: 21,
                height: 21,
                paddingHorizontal: 5,
                justifyContent: 'center',
                alignItems: 'center',
              }}
              style={{ background: '#21c263', cornerRadius: 11 }}
            >
              <Text fontSize={11} fontWeight="bold" color="#05140c">
                {String(chat.unread)}
              </Text>
            </View>
          )}
        </View>
        <View
          layout={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 0.6 }}
          style={{ background: '#242424' }}
        />
      </View>
    </Pressable>
  )
})
