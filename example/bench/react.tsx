import { useLayoutEffect, useRef, useState } from 'react'
import { registerApp, View, Text, TextInput } from 'nitro-ui-renderer'
import { burst, input, labels, page, startEdit, labelCommitted } from './probe'
function App() {
  const [name, setName] = useState('')
  const [tick, setTick] = useState(0)
  const started = useRef(false)
  useLayoutEffect(labelCommitted, [name])
  return <View layout={page}>
    <Text fontSize={28}>{'Renderer ' + (name || 'ready')}</Text>
    <TextInput placeholder="Type here" layout={input} onTextChanged={change => {
      startEdit()
      setName(change.text)
      if (!started.current) { started.current = true; burst(setTick) }
    }} />
    {labels.map(i => <Text key={i}>{i + ' · ' + tick}</Text>)}
  </View>
}
registerApp(App)
