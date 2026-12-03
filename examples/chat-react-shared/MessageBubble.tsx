import { memo, useLayoutEffect } from 'react'
import { Image, Text, View } from '../platform'
import { Icon } from './Icon'
import { photos } from './photos'
import type { Message } from './data'
export const MessageBubble = memo(function MessageBubble({
  message,
  group,
  track,
}: {
  message: Message
  group: boolean
  track: (delta: number) => void
}) {
  useLayoutEffect(() => {
    track(1)
    return () => track(-1)
  }, [message.key, track])
  return (
    <View
      layout={{
        paddingHorizontal: 13,
        paddingVertical: 3,
        alignItems: message.mine ? 'flex-end' : 'flex-start',
      }}
    >
      <View
        layout={{ maxWidth: '83%', paddingHorizontal: 11, paddingVertical: 7, gap: 3 }}
        style={{ background: message.mine ? '#124c3a' : '#242a27', cornerRadius: 13 }}
      >
        {group && !message.mine && (
          <Text fontSize={12} fontWeight="bold" color={message.author === 'Bea' ? '#efa65f' : '#79d6bc'}>
            {String(message.author)}
          </Text>
        )}
        {message.photo && (
          <Image
            image={photos[0]}
            recyclingKey={message.key}
            layout={{ width: 205, height: 103, overflow: 'hidden' }}
            style={{ cornerRadius: 8 }}
          />
        )}
        <Text fontSize={16} color="#f3f5f3">
          {String(message.body)}
        </Text>
        <View layout={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
          <Text fontSize={10} color="#acbdb3">
            {String(message.time)}
          </Text>
          {message.mine && <Icon name="checks" size={14} color="#7dcced" />}
        </View>
      </View>
    </View>
  )
})
