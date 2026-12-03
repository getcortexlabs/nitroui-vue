import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import {
  createListDataSource,
  Keyboard,
  List,
  TapGestureRecognizer,
  TextInput as NativeInput,
  View,
  type ListItem,
  type TextInputRef,
} from 'nitro-ui-renderer'
import type { Row, RowsProps } from './generated/types'
export { Image, Text, View, useKeyboardInset, useSafeAreaInsets } from 'nitro-ui-renderer'
export const dismissKeyboard = () => Keyboard.dismiss()

type ButtonProps = ComponentProps<typeof View> & {
  onPress: () => void
  disabled?: boolean
  accessibilityLabel: string
}
export function Pressable({ onPress, disabled, accessibilityLabel: _, ...props }: ButtonProps) {
  const action = useRef(onPress)
  useLayoutEffect(() => {
    action.current = onPress
  }, [onPress])
  const gestures = useMemo(() => {
    const tap = new TapGestureRecognizer()
    tap.onTap = () => action.current()
    return [tap]
  }, [])
  return <View {...props} gestureRecognizers={disabled ? undefined : gestures} />
}
type InputProps = {
  value: string
  onChange: (value: string) => void
  placeholder: string
  layout: ComponentProps<typeof View>['layout']
}
export function TextInput({ value, onChange, ...props }: InputProps) {
  const ref = useRef<TextInputRef>(null)
  useLayoutEffect(() => {
    if (ref.current?.text !== value) ref.current?.setText(value)
  }, [value])
  return (
    <NativeInput {...props} ref={ref} defaultValue={value} onTextChanged={(event) => onChange(event.text)} />
  )
}
type Types = Record<Row['type'], Row>
function descriptor(row: Row): ListItem<Types> {
  return { type: row.type, key: row.key, data: row, height: row.type === 'message' ? undefined : row.height }
}
export function Rows({ rows, renderRow, padding, thread, anchor }: RowsProps) {
  const [source] = useState(() => {
    const s = createListDataSource<Types>()
    s.replaceData(rows.map(descriptor))
    return s
  })
  const previous = useRef(rows)
  useLayoutEffect(() => {
    if (previous.current === rows) return
    if (thread && rows.length > previous.current.length && rows[0] === previous.current[0]) {
      for (const row of rows.slice(previous.current.length))
        source.insertItem(source.itemCount, descriptor(row))
    } else source.replaceData(rows.map(descriptor))
    previous.current = rows
  }, [rows, source, thread])
  const renderers = useMemo(() => {
    const render = ({ item }: { item: ListItem<Types> }) => renderRow(item.data)
    return { contact: render, day: render, message: render }
  }, [renderRow])
  const row = anchor && rows[anchor.end ? rows.length - 1 : 0]
  const target = row && anchor ? { type: row.type, key: row.key, alignment: anchor.end ? 1 : 0 } : undefined
  // Re-arm even when a user scrolls away and taps the same endpoint again.
  const [revision, setRevision] = useState(anchor?.revision)
  useLayoutEffect(() => setRevision(anchor?.revision), [anchor?.revision])
  return (
    <List
      dataSource={source}
      renderers={renderers}
      anchorItem={revision === anchor?.revision ? target : undefined}
      contentPadding={padding}
      estimatedItemSize={thread ? 80 : 74}
      style={{ background: thread ? '#0c1411' : '#0b0b0b' }}
    />
  )
}
