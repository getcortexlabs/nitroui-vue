import { Linking } from 'nitro-links'
import { Platform } from 'nitro-ui-core'
import { expect, it, waitFor } from 'nitro-ui-harness'
import { computed, defineComponent, h, shallowRef } from '@vue/runtime-core'
import { Application, Image, NavigationContainer, ScrollView, Text, TextInput, View, createGesture, createRouteNavigation,
  useApplicationState, useSceneActivationState, useViewSize, useWindowScene,
  type ImageHandle, type ScrollViewHandle, type TextHandle, type TextInputHandle, type ViewHandle } from '@getcortexlabs/nitroui-vue'
import { renderVue } from '@getcortexlabs/nitroui-vue/testing'
import SymbolProbe from './SymbolProbe.vue'
import library from '../src/assets/navigation/library.png'

it('measures a view on its first layout and after its parent changes', async () => {
  const box = shallowRef<ViewHandle | null>(null)
  let size!: ReturnType<typeof useViewSize>
  const screen = await renderVue(defineComponent({
    props: { width: { type: Number, required: true } },
    setup(props) {
      size = useViewSize(box)
      return () => h(View, { layout: { width: props.width } }, () => h(View, { ref: box, layout: { height: 40 } }))
    },
  }), { width: 120 })
  try {
    // Android snaps frames to whole pixels.
    const matches = (width: number) => Math.abs(size.value!.width - width) < 1 && Math.abs(size.value!.height - 40) < 1
    await waitFor(() => expect(matches(120)).toBe(true))
    await screen.rerender({ width: 180 })
    await waitFor(() => expect(matches(180)).toBe(true))
  } finally { await screen.unmount() }
})

it('reads the lifecycle of the app and of the window that hosts the component', async () => {
  let application!: ReturnType<typeof useApplicationState>, activation!: ReturnType<typeof useSceneActivationState>
  let links: string[] | undefined
  const screen = await renderVue(defineComponent(() => {
    application = useApplicationState()
    activation = useSceneActivationState()
    links = useWindowScene().initialURLs
    return () => h(View)
  }))
  try {
    await waitFor(() => expect(application.value).toBe('active'))
    await waitFor(() => expect(activation.value).toBe('foreground-active'))
    expect(Application.state).toBe('active')
    expect(Array.isArray(links)).toBe(true)
  } finally { await screen.unmount() }
})

it('keeps the native image for an equal symbol and grows an input typed outside a Vue update', async () => {
  const image = shallowRef<ImageHandle | null>(null), input = shallowRef<TextInputHandle | null>(null)
  const screen = await renderVue(defineComponent({
    props: { bold: Boolean },
    setup: props => () => h(View, { layout: { width: 200 } }, () => [
      h(Image, { ref: image, layout: { width: 32, height: 32 },
        image: Platform.OS === 'ios' ? { sfSymbol: 'star.fill', weight: props.bold ? 'bold' : 'regular' } : library }),
      h(TextInput, { ref: input, multiline: true, defaultValue: 'One line' }),
    ]),
  }), { bold: false })
  try {
    const first = image.value!.native!.image!
    await screen.rerender({ bold: false })
    expect(image.value!.native!.image!.equals(first)).toBe(true)
    await screen.rerender({ bold: true })
    if (Platform.OS === 'ios') expect(image.value!.native!.image!.equals(first)).toBe(false)
    const field = input.value!.native!
    await waitFor(() => expect(field.getFrame().height > 0).toBe(true))
    const height = field.getFrame().height
    field.setText('One\nTwo\nThree\nFour')
    await waitFor(() => expect(field.getFrame().height > height).toBe(true))
  } finally { await screen.unmount() }
})

it('packages a Material Symbol written in a template', async () => {
  let image: ImageHandle | null = null
  const screen = await renderVue(SymbolProbe, { bind: (next: ImageHandle | null) => { image = next } })
  try { await waitFor(() => expect(Boolean(image?.native?.image)).toBe(true)) } finally { await screen.unmount() }
})

it('relates a content gesture to scrolling and enables touches on a label with gestures', async () => {
  const scroll = shallowRef<ScrollViewHandle | null>(null), label = shallowRef<TextHandle | null>(null)
  const pan = createGesture('pan', {
    shouldRecognizeSimultaneouslyWith: (_, other) => other === scroll.value?.native?.panGestureRecognizer,
  })
  const screen = await renderVue(defineComponent({
    props: { touchable: Boolean },
    setup: props => () => h(ScrollView, { ref: scroll }, () =>
      h(Text, { ref: label, text: 'Drag me', gestureRecognizers: props.touchable ? [pan] : undefined })),
  }), { touchable: true })
  try {
    const native = label.value!.native!
    const point = pan.location(native)
    expect(typeof point.x).toBe('number')
    expect(typeof scroll.value!.native!.panGestureRecognizer.isEnabled).toBe('boolean')
    expect(native.isUserInteractionEnabled).toBe(true)
    await screen.rerender({ touchable: false })
    expect(native.isUserInteractionEnabled).toBe(false)
  } finally {
    await screen.unmount()
    pan.dispose()
  }
})

it('applies tab colors from the focused route', async () => {
  const page = defineComponent(() => () => h(View))
  const navigation = createRouteNavigation<{ Notes: undefined; Archive: undefined }>({
    type: 'tabs', initialRoute: 'Notes', defaults: { headerShown: false, tabBarActiveTintColor: '#ff0000' },
    screens: { Notes: { component: page }, Archive: { component: page, tabBarActiveTintColor: '#0000ff', tabBarActiveIndicatorColor: '#ffffff' } },
  })
  const container = shallowRef<{ $el?: unknown } | null>(null)
  const active = computed(() => navigation.state.routes[navigation.state.index].name)
  const screen = await renderVue(defineComponent(() => () => h(NavigationContainer, { ref: container, navigation })))
  try {
    const host = (container.value!.$el as { native: { tabBarActiveTintColor?: number; tabBarActiveIndicatorColor?: number } }).native
    expect(host.tabBarActiveTintColor).toBe(0xff0000ff)
    navigation.navigate('Archive')
    await waitFor(() => expect(host.tabBarActiveTintColor).toBe(0x0000ffff))
    expect(active.value).toBe('Archive')
    expect(host.tabBarActiveIndicatorColor).toBe(0xffffffff)
    navigation.navigate('Notes')
    await waitFor(() => expect(host.tabBarActiveIndicatorColor).toBeUndefined())
  } finally { await screen.unmount() }
})

it('asks the system which links it can open', async () => {
  // Android 11 and later hide undeclared schemes, and the generated host declares none.
  expect(await Linking.canOpenURL('https://nitro-ui.com')).toBe(Platform.OS === 'ios')
  expect(await Linking.canOpenURL('nitroui-vue-missing-scheme://note')).toBe(false)
})
