import { expect, mock, test } from 'bun:test'
import { Fragment, defineComponent, h, nextTick, reactive, ref } from '@vue/runtime-core'

class NativeView {
  children: NativeView[] = []
  // The test uses the layout object itself as the opaque native handle.
  layoutNodePtr = { children: [] as NativeView['layoutNodePtr'][] }
  appendChild(child: NativeView) { this.children.push(child) }
  insertBefore(child: NativeView, anchor: NativeView) {
    this.children.splice(this.children.indexOf(anchor), 0, child)
  }
  removeChild(child: NativeView) {
    expect(this.children).toContain(child)
    this.children.splice(this.children.indexOf(child), 1)
  }
  scroll?: import('../src/scroll').ScrollHandler
  setOnScroll(callback: NativeView['scroll']) { this.scroll = callback }
  afterUpdate() {}
  getFrame() { return { width: 320, height: 640 } }
}

class Label extends NativeView {
  constructor(readonly iosRenderer = 'label') { super() }
  updates = 0
  afterUpdate() { this.updates++ }
  text = ''
}

class Photo extends NativeView {
  androidEnableHardwareBitmap = false
  image?: object
  recyclingKey?: string
  decodeSize?: string
  resizeMode?: string
  commits: unknown[][] = []
  tint?: number
  shadows: unknown[][] = []
  afterUpdate() { this.commits.push([this.recyclingKey, this.image, this.decodeSize, this.resizeMode]) }
  setTintColor(color?: number) { this.tint = color }
  setDropShadows(values: unknown[]) { this.shadows.push(values) }
}

class Input extends NativeView {
  constructor(readonly multiline = false) { super() }
  decide?: import('../src/components').BeforeTextChange
  onSelection?: (change: import('../src/components').TextInputChange) => void
  setOnBeforeTextChange(callback: Input['decide']) { this.decide = callback }
  addOnSelectionChangedListener(callback: Input['onSelection']) {
    this.onSelection = callback
    return { remove: () => { this.onSelection = undefined } }
  }
  text = ''
  onEdit?: (change: { text: string }) => void
  setText(text: string) { this.text = text }
  addOnTextChangedListener(handler: Input['onEdit']) {
    this.onEdit = handler
    return { remove: () => { this.onEdit = undefined } }
  }
}

const symbolImages = new Map<string, object>()
mock.module('nitro-ui-renderer/symbols', () => ({
  loadSymbolImage(source: { sfSymbol: string; weight?: string }) {
    const key = source.sfSymbol + ':' + (source.weight ?? '')
    if (!symbolImages.has(key)) symbolImages.set(key, { symbol: key })
    return symbolImages.get(key)
  },
  throwUnbundledMaterialSymbol(source: { materialSymbol: string }) { throw new Error('Unbundled ' + source.materialSymbol) },
}))
const applicationListeners = new Set<(state: string) => void>()
let registeredRoot!: (scene: object) => unknown
mock.module('nitro-ui-renderer/hybrids', () => ({
  Application: {
    createView: () => new NativeView(), createTextInput: (multiline: boolean) => new Input(multiline), state: 'active',
    addOnStateChangedListener(listener: (state: string) => void) {
      applicationListeners.add(listener)
      return { remove: () => applicationListeners.delete(listener) }
    },
    registerRoot(create: typeof registeredRoot) { registeredRoot = create },
  },
  ViewController: class { view = new NativeView(); addOnSizeChangedListener() { return { remove() {} } } },
  Window: class {
    closed?: () => void
    constructor(readonly scene: object, readonly controller: object) {}
    addOnClosedListener(listener: () => void) { this.closed = listener; return { remove() {} } }
  },
  WindowScene: class {},
  Label,
  ImageView: Photo,
  MaskedView: NativeView,
  ScrollView: NativeView,
  ScrollViewContent: NativeView,
}))

type Node = NativeView['layoutNodePtr']
const widths = new WeakMap<Node, number>()
Object.assign(globalThis, {
  nitroLayout: {
    NLNodeFromHandle: (node: Node) => node,
    NLSetWidth: (node: Node, width: number) => widths.set(node, width),
    NLSetFlexGrow() {},
    NLAppendChild: (parent: Node, child: Node) => parent.children.push(child),
    NLInsertBefore: (parent: Node, child: Node, anchor: Node) =>
      parent.children.splice(parent.children.indexOf(anchor), 0, child),
    NLRemoveChild(parent: Node, child: Node) {
      expect(parent.children).toContain(child)
      parent.children.splice(parent.children.indexOf(child), 1)
    },
    NLSolve() {},
    NLApplyLayout() {},
  },
})

mock.module('nitro-core', () => ({ NitroModules: { getHybridClass() { throw new Error('Missing test hybrid') } } }))
const { Text, TextInput, View } = await import('../src/components')
const { mount } = await import('../src/renderer')

function makeController() {
  return { view: new NativeView(), addOnSizeChangedListener: () => ({ remove() {} }) }
}

test('native edits update Vue text and unmount releases the input listener', async () => {
  const name = ref('Ada')
  const controller = makeController()
  const component = defineComponent(() => () => h(View, null, () => [
    h(Text, null, () => ['Hello, ', name.value]),
    h(TextInput, { modelValue: name.value, 'onUpdate:modelValue': (text: string) => { name.value = text } }),
  ]))
  const app = mount(component, controller as unknown as Parameters<typeof mount>[1])
  const [label, input] = controller.view.children[0].children as [Label, Input]
  expect(input.text).toBe('Ada')
  input.onEdit!({ text: 'Lin' })
  await nextTick()
  expect(label.text).toBe('Hello, Lin')
  expect(input.text).toBe('Lin')
  app.unmount()
  expect(input.onEdit).toBeUndefined()
  expect(controller.view.children).toEqual([])
})

test('keyed fragments move the same views in both native and layout order', async () => {
  const items = ref(['a', 'b', 'c'])
  const controller = makeController()
  const app = mount(defineComponent(() => () =>
    h(Fragment, null, items.value.map(id => h(Text, { key: id }, () => id))),
  ), controller as unknown as Parameters<typeof mount>[1])
  const root = controller.view
  const [a, , c] = root.children
  items.value = ['c', 'a']
  await nextTick()
  expect(root.children).toHaveLength(2)
  expect(root.children[0]).toBe(c)
  expect(root.children[1]).toBe(a)
  expect(root.layoutNodePtr.children).toHaveLength(2)
  expect(root.layoutNodePtr.children[0]).toBe(c.layoutNodePtr)
  expect(root.layoutNodePtr.children[1]).toBe(a.layoutNodePtr)
  app.unmount()
})

test('mutating and removing a reactive width updates the existing layout node', async () => {
  const layout = reactive<{ width?: number }>({ width: 80 })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(View, { layout })),
    controller as unknown as Parameters<typeof mount>[1])
  const node = controller.view.children[0].layoutNodePtr
  expect(widths.get(node)).toBe(80)
  layout.width = 120
  await nextTick()
  expect(widths.get(node)).toBe(120)
  delete layout.width
  await nextTick()
  expect(widths.get(node)).toBeNaN()
  app.unmount()
})

test('identical styles skip native work while pending layout cancels on unmount', async () => {
  const value = ref({ width: 20 })
  const frames: number[][] = []
  const oldSolve = nitroLayout.NLSolve
  let resize = () => {}
  let removed = false
  const controller = { view: new NativeView(), addOnSizeChangedListener(fn: () => void) {
    resize = fn
    return { remove() { removed = true } }
  } }
  nitroLayout.NLSolve = (_, w, h) => { frames.push([w, h]) }
  try {
    const app = mount(defineComponent(() => () => h(View, { layout: value.value })), controller as any)
    await nextTick()
    expect(frames).toEqual([[320, 640]])
    value.value = { width: 20 }
    await nextTick()
    expect(frames).toHaveLength(1)
    controller.view.getFrame = () => ({ width: 640, height: 320 })
    resize(); resize()
    await Promise.resolve()
    expect(frames.at(-1)).toEqual([640, 320])
    resize()
    app.unmount()
    await Promise.resolve()
    expect(frames).toHaveLength(2)
    expect(removed).toBe(true)
  } finally { nitroLayout.NLSolve = oldSolve }
})

test('reactive row, alignment and four margins reset on the existing native view', async () => {
  const calls: unknown[][] = []
  Object.assign(nitroLayout, {
    NLRow: 2, NLColumn: 1, NLAlignCenter: 3, NLAlignStretch: 4, NLPoint: 0,
    NLLeft: 1, NLRight: 2, NLTop: 3, NLBottom: 4,
    NLSetFlexDirection: (_: unknown, value: number) => calls.push(['direction', value]),
    NLSetAlignItems: (_: unknown, value: number) => calls.push(['align', value]),
    NLSetMargin: (_: unknown, edge: number, value: number) => calls.push(['margin', edge, value]),
  })
  const style = reactive<import('../src/layout').Layout>({})
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(View, { layout: style })), controller as any)
  const view = controller.view.children[0]
  Object.assign(style, { flexDirection: 'row', alignItems: 'center', margin: 7 })
  await nextTick()
  expect(calls).toContainEqual(['direction', 2])
  expect(calls).toContainEqual(['align', 3])
  for (const edge of [1, 2, 3, 4]) expect(calls).toContainEqual(['margin', edge, 7])
  delete style.flexDirection; delete style.alignItems; delete style.margin
  await nextTick()
  expect(calls).toContainEqual(['direction', 1])
  expect(calls).toContainEqual(['align', 4])
  for (const edge of [1, 2, 3, 4]) expect(calls).toContainEqual(['margin', edge, 0])
  expect(controller.view.children[0]).toBe(view)
  app.unmount()
})

test('reordered keyed inputs keep their native instance and edit the correct record', async () => {
  const keys = ref(['one', 'two', 'three'])
  const changes: string[] = []
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Fragment, null, keys.value.map(key =>
    h(Fragment, { key }, [h(TextInput, { 'onUpdate:modelValue': (text: string) => changes.push(key + '=' + text) })])))), controller as any)
  const original = controller.view.children.slice()
  keys.value.reverse()
  await nextTick()
  expect(controller.view.children).toEqual([...original].reverse())
  expect(controller.view.layoutNodePtr.children).toEqual([...original].reverse().map(v => v.layoutNodePtr))
  ;(controller.view.children[0] as Input).onEdit!({ text: 'new' })
  expect(changes).toEqual(['three=new'])
  app.unmount()
})

test('tap replacements, disabled state and unmount release the native callback', async () => {
  class Tap {
    static recent: Tap
    isEnabled = true
    onTap?: () => void
    disposed = false
    constructor() { Tap.recent = this }
    dispose() { this.disposed = true }
  }
  let assistivePress: (() => void) | undefined
  let accessible = false
  class Semantics {
    attach(_view: NativeView, _label: string, enabled: boolean, callback: () => void) {
      assistivePress = callback
      accessible = enabled
    }
    clear() { assistivePress = undefined }
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: (name: string) => name === 'vue.ButtonAccessibility' ? Semantics : Tap } }))
  const { Pressable } = await import('../src/pressable')
  const events: number[] = []
  const version = ref(1)
  const disabled = ref(false)
  const listeners: Tap[][] = []
  Object.assign(NativeView.prototype, { setGestureRecognizers(gestures: Tap[]) { listeners.push(gestures) } })
  const app = mount(defineComponent(() => () => {
    const current = version.value
    return h(Pressable, { accessibilityLabel: 'Save', disabled: disabled.value, onPress: () => events.push(current) })
  }), makeController() as any)
  const tap = Tap.recent
  expect(accessible).toBe(true)
  assistivePress!()
  tap.onTap!()
  version.value = 2
  await nextTick()
  tap.onTap!()
  disabled.value = true
  await nextTick()
  expect(tap.isEnabled).toBe(false)
  tap.onTap!()
  assistivePress!()
  expect(accessible).toBe(false)
  expect(events).toEqual([1, 1, 2])
  app.unmount()
  expect(assistivePress).toBeUndefined()
  expect(listeners.at(-1)).toEqual([])
  expect(tap.onTap).toBeUndefined()
  expect(tap.disposed).toBe(true)
})

test('a recycled cell retains its row instance, updates its props and ignores callbacks after teardown', async () => {
  type Item = { id: string }
  type Bind = (cell: number, view: NativeView, id: string, index: number) => void
  class NativeList extends NativeView {
    static recent: NativeList
    bind!: Bind
    applied!: () => void
    keys: string[] = []
    disconnected = false
    constructor() { super(); NativeList.recent = this }
    setEstimatedItemSize() {}
    setHorizontal() {}
    applySnapshot(items: Item[], _animated: boolean, bind: Bind, done: () => void) {
      this.keys = items.map(item => item.id)
      this.bind = bind
      this.applied = done
    }
    clearDataSource() { this.disconnected = true }
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => NativeList } }))
  const { ListView } = await import('../src/list')
  const { inject, provide, onUnmounted } = await import('@vue/runtime-core')
  const keyed = ref(false)
  const items = ref([{ id: 'a' }, { id: 'b' }])
  const removed: string[] = []
  let mounts = 0
  const Row = defineComponent({
    props: { id: { type: String, required: true } },
    setup(props) {
      mounts++
      const prefix = inject('row-prefix')
      onUnmounted(() => removed.push(props.id))
      return () => h(Text, null, () => prefix + props.id)
    },
  })
  const app = mount(defineComponent(() => {
    provide('row-prefix', 'item ')
    return () => h(ListView, { items: items.value, itemKey: item => item.id }, {
      default: ({ item }: { item: Item }) => h(Row, { id: item.id, key: keyed.value ? item.id : undefined }),
    })
  }), makeController() as any)
  await nextTick()
  const native = NativeList.recent
  const container = Object.assign(new NativeView(), { equals(other: unknown) { return other === this } })
  native.bind(0, container, 'a', 0)
  expect((container.children[0] as Label).text).toBe('item a')
  native.bind(0, container, 'b', 1)
  expect((container.children[0] as Label).text).toBe('item b')
  expect(mounts).toBe(1)
  expect(removed).toEqual([])
  items.value = [{ id: 'c' }]
  await nextTick()
  expect(native.keys).toEqual(['a', 'b'])
  native.applied()
  expect(native.keys).toEqual(['c'])
  native.applied()
  expect(removed).toEqual(['b'])
  expect(container.children).toHaveLength(0)
  keyed.value = true
  native.bind(0, container, 'c', 0)
  items.value = [{ id: 'c' }, { id: 'd' }]
  await nextTick()
  native.bind(0, container, 'd', 1)
  expect(mounts).toBe(3)
  expect(removed).toEqual(['b', 'c'])
  app.unmount()
  expect(native.disconnected).toBe(true)
  native.bind(0, container, 'c', 0)
  expect(container.children).toHaveLength(0)
})

test('edge and gap overrides restore the shorthand on the same native view', async () => {
  const calls: unknown[][] = []
  Object.assign(nitroLayout, {
    NLPoint: 0, NLPercent: 1, NLLeft: 1, NLTop: 2, NLRight: 3, NLBottom: 4,
    NLSetPadding: (_: Node, ...args: number[]) => calls.push(['padding', ...args]),
    NLSetColumnGap: (_: Node, ...args: number[]) => calls.push(['column', ...args]),
    NLSetRowGap: (_: Node, ...args: number[]) => calls.push(['row', ...args]),
  })
  const layout = reactive<import('../src/layout').Layout>({ padding: 3, paddingHorizontal: 5, paddingLeft: '10%', gap: 4, columnGap: 8 })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(View, { layout })), controller as any)
  const view = controller.view.children[0]
  expect(calls).toContainEqual(['padding', 1, 10, 1])
  calls.length = 0
  delete layout.columnGap
  delete layout.paddingLeft
  await nextTick()
  expect(calls).toEqual([['column', 4, 0], ['padding', 1, 5, 0]])
  calls.length = 0
  delete layout.paddingHorizontal
  await nextTick()
  expect(calls).toEqual([['padding', 1, 3, 0], ['padding', 3, 3, 0]])
  expect(controller.view.children[0]).toBe(view)
  app.unmount()
})

test('in-place gradient and shadow edits repaint, clear and keep native identity', async () => {
  const events: unknown[] = []
  Object.assign(NativeView.prototype, {
    setBackgroundGradient(gradient: { colors: number[] }) { events.push(gradient.colors) },
    setBoxShadows(shadows: Array<{ color: number }>, effect: boolean) { events.push([effect, shadows.map(s => s.color)]) },
    setBackgroundColor(color?: number) { events.push(color) },
    setScale(x: number, y: number, z: number) { events.push([x, y, z]) },
  })
  const { Application } = await import('nitro-ui-renderer/hybrids')
  Object.assign(Application, { supportsShadows: true })
  const style = reactive<import('../src/style').Style>({
    background: { type: 'linear-gradient', colors: ['red', '#00ff00'] }, scale: 2, scaleX: 3,
    boxShadow: [{ offsetX: 0, offsetY: 2, color: 'black' }],
  })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(View, { style })), controller as any)
  const view = controller.view.children[0]
  expect(events).toContainEqual([0xff0000ff, 0x00ff00ff])
  expect(events).toContainEqual([3, 2, 1])
  if (typeof style.background === 'object') style.background.colors[1] = 'blue'
  style.boxShadow![0].color = '#ffff00'
  delete style.scaleX
  await nextTick()
  expect(events).toContainEqual([0xff0000ff, 0x0000ffff])
  expect(events).toContainEqual([false, [0xffff00ff]])
  style.androidBoxShadowRenderer = 'renderEffect'
  await nextTick()
  expect(events.at(-1)).toEqual([true, [0xffff00ff]])
  delete style.androidBoxShadowRenderer
  await nextTick()
  expect(events.at(-1)).toEqual([false, [0xffff00ff]])
  expect(events).toContainEqual([2, 2, 1])
  style.background = 'rgb(255, 0, 0)'
  delete style.boxShadow
  await nextTick()
  expect(events).toContain(0xff0000ff)
  expect(events).toContainEqual([false, []])
  delete style.background
  await nextTick()
  expect(events.at(-1)).toBeUndefined()
  expect(controller.view.children[0]).toBe(view)
  app.unmount()
})

test('template handles survive keyed moves and clear both levels on removal', async () => {
  const { shallowRef } = await import('@vue/runtime-core')
  type Handle = import('../src/handles').TextInputHandle
  const handle = shallowRef<Handle | null>(null)
  const ids = ref(['a', 'b'])
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Fragment, null, ids.value.map(key =>
    h(TextInput, { key, ref: key === 'a' ? handle : undefined })))), controller as any)
  await nextTick()
  const first = handle.value!
  expect(first.native as unknown).toBe(controller.view.children[0])
  ids.value.reverse()
  await nextTick()
  expect(handle.value).toBe(first)
  expect(first.native as unknown).toBe(controller.view.children[1])
  ids.value = ['b']
  await nextTick()
  expect(handle.value).toBeNull()
  expect(first.native).toBeNull()
  ids.value.push('a')
  await nextTick()
  const replacement = handle.value!
  expect(replacement).not.toBe(first)
  expect(replacement.native).toBeTruthy()
  app.unmount()
  expect(handle.value).toBeNull()
  expect(replacement.native).toBeNull()
})

test('nested controller observations start from native state and release with their Vue scope', async () => {
  const { provideViewController, useViewController, useKeyboardInset, useSafeAreaInsets, useViewControllerSize } = await import('../src/controller')
  function signal<T>(initial: T) {
    let value = initial
    const live = new Set<(next: T) => void>()
    const pending = new Set<(next: T) => void>()
    return {
      read: () => value, live,
      subscribe(fn: (next: T) => void) { live.add(fn); pending.add(fn); return { remove() { live.delete(fn) } } },
      emit(next: T) { value = next; for (const listener of pending) listener(next) },
    }
  }
  function screen(height: number) {
    const size = signal({ width: 320, height })
    const safe = signal({ top: 12, bottom: 8, left: 0, right: 0 })
    const keyboard = signal(0)
    const controller = {
      view: Object.assign(new NativeView(), { getFrame: size.read }),
      addOnSizeChangedListener: size.subscribe,
      addOnSafeAreaInsetsChangedListener: safe.subscribe,
      addOnKeyboardInsetChangedListener: keyboard.subscribe,
      get keyboardInset() { return keyboard.read() },
    }
    Object.defineProperty(controller.view, 'safeAreaInsets', { get: safe.read })
    return { size, safe, keyboard, controller }
  }
  const root = screen(640), sheet = screen(480)
  const show = ref(true)
  function observe() {
    return { controller: useViewController(), size: useViewControllerSize(), safe: useSafeAreaInsets(), keyboard: useKeyboardInset() }
  }
  const states: ReturnType<typeof observe>[] = []
  const Reader = defineComponent(() => { states.push(observe()); return () => h(Text) })
  const Sheet = defineComponent(() => {
    provideViewController(sheet.controller as any)
    return () => h(Reader)
  })
  const app = mount(defineComponent(() => () => h(Fragment, null, [h(Reader), show.value && h(Sheet)])), root.controller as any)
  expect(states.map(s => s.controller as unknown)).toEqual([root.controller, sheet.controller])
  expect(states.map(s => [s.size.value.height, s.safe.value.top, s.keyboard.value])).toEqual([[640, 12, 0], [480, 12, 0]])
  sheet.size.emit({ width: 640, height: 320 })
  sheet.safe.emit({ top: 0, bottom: 20, left: 0, right: 0 })
  sheet.keyboard.emit(160)
  expect(states[1].size.value.width).toBe(640)
  expect(states[1].safe.value.bottom).toBe(20)
  expect(states[1].keyboard.value).toBe(160)
  expect(states[0].keyboard.value).toBe(0)
  show.value = false
  await nextTick()
  expect([sheet.size.live.size, sheet.safe.live.size, sheet.keyboard.live.size]).toEqual([0, 0, 0])
  sheet.keyboard.emit(70)
  expect(states[1].keyboard.value).toBe(160)
  app.unmount()
  expect([root.size.live.size, root.safe.live.size, root.keyboard.live.size]).toEqual([0, 0, 0])
})

test('appearance subscriptions and keyboard options use native services without React', async () => {
  const { effectScope } = await import('@vue/runtime-core')
  const schemes: string[] = []
  const requests: unknown[] = []
  const listeners = new Set<(scheme: 'dark' | 'light') => void>()
  class Appearance {
    getColorScheme() { return 'dark' }
    setColorScheme(scheme: string) { schemes.push(scheme) }
    addOnColorSchemeChangedListener(fn: (scheme: 'dark' | 'light') => void) {
      listeners.add(fn)
      return { remove: () => listeners.delete(fn) }
    }
  }
  class Keyboard {
    static dismiss(options?: unknown) { requests.push(options); return Promise.resolve() }
  }
  let dialogAvailable = false
  class DialogKeyboard {
    static dismiss(animated: boolean, keepFocus: boolean) { requests.push([animated, keepFocus]); return Promise.resolve() }
  }
  mock.module('nitro-core', () => ({ NitroModules: {
    hasHybridClass: (name: string) => dialogAvailable && name === 'vue.DialogKeyboard',
    getHybridClass: (name: string) => ({ 'renderer.Appearance': Appearance, 'renderer.Keyboard': Keyboard, 'vue.DialogKeyboard': DialogKeyboard })[name],
  } }))
  const { useColorScheme, setColorScheme, dismissKeyboard } = await import('../src/environment')
  const scope = effectScope()
  const color = scope.run(useColorScheme)!
  expect(color.value).toBe('dark')
  for (const listener of listeners) listener('light')
  expect(color.value).toBe('light')
  setColorScheme('auto')
  expect(schemes).toEqual(['auto'])
  await dismissKeyboard({ animated: false, keepFocus: true })
  await dismissKeyboard()
  dialogAvailable = true
  await dismissKeyboard()
  await dismissKeyboard({ animated: false, keepFocus: true })
  expect(requests).toEqual([{ animated: false, keepFocus: true }, undefined, [true, false], [false, true]])
  scope.stop()
  expect(listeners.size).toBe(0)
})

test('label text, typography and native defaults update on the same view', async () => {
  const custom = ref(true), direct = ref<string>()
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Text, {
    text: direct.value, ...(custom.value ? {
      font: 'bundled-face', color: '#234567', fontSize: 28, fontWeight: 'bold',
      textAlign: 'center', lineHeight: 32, numberOfLines: 2, ellipsizeMode: 'clip',
    } : {}),
  }, () => 'slot title')), controller as any)
  const label = controller.view.children[0]
  expect(label).toMatchObject({ text: 'slot title', font: 'bundled-face', color: 0x234567ff,
    fontSize: 28, fontWeight: 'bold', textAlign: 'center', lineHeight: 32, numberOfLines: 2, ellipsizeMode: 'clip' })
  direct.value = ''
  custom.value = false
  await nextTick()
  expect(controller.view.children[0]).toBe(label)
  expect(label).toMatchObject({ text: '', font: undefined, color: 0x000000ff, fontSize: 17,
    fontWeight: 'regular', textAlign: undefined, lineHeight: undefined, numberOfLines: 0, ellipsizeMode: 'tail' })
  direct.value = undefined
  await nextTick()
  expect((label as Label).text).toBe('slot title')
  app.unmount()
})

test('native input snapshots, decisions and creation-only props follow each field lifetime', async () => {
  const controller = makeController()
  const seed = ref('initial'), multiline = ref(false), model = ref<string>()
  const changes: unknown[] = [], selections: unknown[] = []
  const handler = ref<(change: any) => void>(change => selections.push(change))
  const decide = ref<import('../src/components').BeforeTextChange | undefined>(edit => edit.proposedText.toUpperCase())
  const app = mount(defineComponent(() => () => h(TextInput, {
    defaultValue: seed.value, multiline: multiline.value, modelValue: model.value,
    onTextChanged: change => changes.push(change), onSelectionChanged: handler.value,
    onBeforeTextChange: decide.value, 'onUpdate:modelValue': text => { model.value = text },
  })), controller as any)
  const input = controller.view.children[0] as Input
  expect(input.text).toBe('initial')
  seed.value = 'later'
  await nextTick()
  expect(input.text).toBe('initial')
  const marked = { text: 'ni', selectedTextRange: { start: 2, end: 2 }, markedTextRange: { start: 0, end: 2 } }
  input.onEdit!(marked)
  await nextTick()
  expect(model.value).toBe('ni')
  expect(changes).toEqual([marked])
  expect(input.decide!({ text: 'a', proposedText: 'ab' })).toBe('AB')
  const lateSelection = input.onSelection!
  lateSelection(marked)
  handler.value = change => selections.push(change.selectedTextRange.start)
  decide.value = edit => edit.text
  await nextTick()
  lateSelection(marked)
  input.onSelection!({ text: 'ni', selectedTextRange: { start: 0, end: 0 } })
  expect(selections).toEqual([marked, 0])
  expect(input.decide!({ text: 'a', proposedText: 'ab' })).toBe('a')
  const lateEdit = input.onEdit!
  model.value = 'programmatic'
  await nextTick()
  expect(input.text).toBe('programmatic')
  expect(changes).toHaveLength(1)
  multiline.value = true
  await nextTick()
  const replacement = controller.view.children[0] as Input
  expect(replacement).not.toBe(input)
  expect(replacement.multiline).toBe(true)
  expect(replacement.text).toBe('programmatic')
  lateEdit({ text: 'obsolete' })
  expect(changes).toHaveLength(1)
  expect(input.onSelection).toBeUndefined()
  expect(input.decide).toBeUndefined()
  const removed = replacement.onSelection!
  app.unmount()
  removed(marked)
  expect(selections).toHaveLength(2)
})

test('scroll props and handles target a single persistent viewport and content host', async () => {
  const { ScrollView } = await import('../src/components')
  const { shallowRef } = await import('@vue/runtime-core')
  const handle = shallowRef<import('../src/handles').ScrollViewHandle | null>(null)
  Object.assign(nitroLayout, { NLSetOverflow() {} })
  const custom = ref(true)
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(ScrollView, {
    ref: handle, layout: { width: 200 },
    ...(custom.value ? { contentLayout: { width: 100 }, contentStyle: { opacity: 0.5 },
      showsHorizontalScrollIndicator: false, showsVerticalScrollIndicator: false,
      contentInsetAdjustmentBehavior: 'never' as const, isNestedScrollingEnabled: true } : {}),
  }, () => h(Text, { text: 'A field' }))), controller as any)
  await nextTick()
  const saved = handle.value!
  const [viewport] = controller.view.children
  const [content] = viewport.children
  expect(saved.native as unknown).toBe(viewport)
  expect(saved.content as unknown).toBe(content)
  expect(widths.get(viewport.layoutNodePtr)).toBe(200)
  expect(widths.get(content.layoutNodePtr)).toBe(100)
  expect(content).toMatchObject({ opacity: 0.5, children: [{ text: 'A field' }] })
  expect(viewport).toMatchObject({ showsHorizontalScrollIndicator: false, showsVerticalScrollIndicator: false,
    contentInsetAdjustmentBehavior: 'never', isNestedScrollingEnabled: true })
  custom.value = false
  await nextTick()
  expect(viewport.children).toHaveLength(1)
  expect(viewport.children[0]).toBe(content)
  expect(content).toMatchObject({ opacity: 1 })
  expect(widths.get(content.layoutNodePtr)).toBeNaN()
  expect(viewport).toMatchObject({ showsHorizontalScrollIndicator: true, showsVerticalScrollIndicator: true,
    contentInsetAdjustmentBehavior: 'automatic', isNestedScrollingEnabled: false })
  app.unmount()
  expect(handle.value).toBeNull()
  expect(saved.content).toBeNull()
  expect(saved.native).toBeNull()
})

test('images commit the new identity with the source and restore tint, filters and defaults', async () => {
  const { Application } = await import('nitro-ui-renderer/hybrids')
  Object.assign(Application, { supportsShadows: true })
  const { Image } = await import('../src/image')
  const { shallowRef } = await import('@vue/runtime-core')
  const first = {}, second = {}
  const source = shallowRef<object | undefined>(first)
  const key = ref('first'), options = ref(true)
  const a = { offsetX: 1, offsetY: 2, color: 'red' }, b = { ...a, offsetX: 3 }
  const paint = reactive({ tintColor: 'blue', filter: [{ dropShadow: a }, { dropShadow: b }] })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Image, {
    image: source.value as any, recyclingKey: key.value,
    ...(options.value ? { resizeMode: 'center' as const, decodeSize: 'original' as const, androidEnableHardwareBitmap: true, style: paint } : {}),
  })), controller as any)
  const view = controller.view.children[0] as Photo
  expect(view.commits.at(-1)).toEqual(['first', first, 'original', 'center'])
  expect(view.androidEnableHardwareBitmap).toBe(true)
  expect(view.tint).toBe(0x0000ffff)
  expect(view.shadows.at(-1)).toMatchObject([{ offsetX: 1 }, { offsetX: 3 }])
  key.value = 'second'
  source.value = second
  paint.filter.reverse()
  paint.filter[0].dropShadow.color = 'blue'
  await nextTick()
  expect(view.image).toBe(second)
  expect(view.commits.at(-1)).toEqual(['second', second, 'original', 'center'])
  expect(view.shadows.at(-1)).toMatchObject([{ offsetX: 3, color: 0x0000ffff }, { offsetX: 1 }])
  options.value = false
  source.value = undefined
  await nextTick()
  expect(view.commits.at(-1)).toEqual(['second', undefined, 'view', 'cover'])
  expect(view.androidEnableHardwareBitmap).toBe(false)
  expect(view.tint).toBeUndefined()
  expect(view.shadows.at(-1)).toEqual([])
  source.value = first
  await nextTick()
  app.unmount()
  expect(view.image).toBeUndefined()
})

test('a mixed list serializes snapshots, keeps departing rows during animation and releases the old source', async () => {
  type Descriptor = { id: string; type: string; version: number }
  type Bind = (cell: number, container: NativeView, id: string, index: number) => void
  class NativeList extends NativeView {
    commits: { rows: Descriptor[]; animated: boolean; bind: Bind; done: () => void }[] = []
    released = false
    setHorizontal() {}
    setEstimatedItemSize() {}
    applySnapshot(rows: Descriptor[], animated: boolean, bind: Bind, done: () => void) {
      this.commits.push({ rows, animated, bind, done })
    }
    clearDataSource() { this.released = true }
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => NativeList } }))
  const { shallowRef } = await import('@vue/runtime-core')
  const { ListView } = await import('../src/list')
  const { createListDataSource } = await import('../src/list-data')
  const header = { key: 'same', type: 'header', title: 'Header' }
  const note = { key: 'same', type: 'note', title: 'Note' }
  const original = createListDataSource([header, note])
  const source = shallowRef(original)
  const handle = shallowRef<import('../src/handles').ListViewHandle | null>(null)
  const renderers = { header: ({ item }: { item: typeof header }) => h(Text, { text: item.title }) }
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(ListView, { ref: handle, dataSource: source.value, renderers }, {
    note: ({ item }: { item: typeof note }) => h(Text, { text: item.title }),
  })), controller as any)
  await nextTick()
  const list = controller.view.children[0] as NativeList
  expect(handle.value?.native as unknown).toBe(list)
  const cell = Object.assign(new NativeView(), { equals(other: unknown) { return this === other } })
  const initial = list.commits[0]
  const [headerId, noteId] = initial.rows.map(row => row.id)
  initial.bind(1, cell, headerId, 0)
  expect((cell.children[0] as Label).text).toBe('Header')
  initial.bind(1, cell, noteId, 1)
  expect((cell.children[0] as Label).text).toBe('Note')
  initial.done()
  original.removeItem(1)
  await nextTick()
  const removal = list.commits[1]
  expect(removal.animated).toBe(true)
  expect(removal.rows).toEqual([initial.rows[0]])
  removal.bind(1, cell, noteId, 1)
  expect((cell.children[0] as Label).text).toBe('Note')
  original.updateItem(0, { ...header, title: 'First edit' })
  await nextTick()
  original.updateItem(0, { ...header, title: 'Final edit' }, false)
  await nextTick()
  expect(list.commits).toHaveLength(2)
  removal.done()
  expect(cell.children).toHaveLength(0)
  const edit = list.commits[2]
  expect(edit.animated).toBe(false)
  edit.bind(1, cell, headerId, 0)
  expect((cell.children[0] as Label).text).toBe('Final edit')
  source.value = createListDataSource([note])
  await nextTick()
  expect(list.released).toBe(true)
  expect(cell.children).toHaveLength(0)
  const replacement = controller.view.children[0] as NativeList
  expect(handle.value?.native as unknown).toBe(replacement)
  edit.bind(1, cell, headerId, 0)
  edit.done()
  original.removeItem(0)
  await nextTick()
  expect(cell.children).toHaveLength(0)
  expect(replacement.commits).toHaveLength(1)
  const last = replacement.commits[0]
  last.bind(1, cell, noteId, 0)
  expect((cell.children[0] as Label).text).toBe('Note')
  app.unmount()
  last.bind(1, cell, noteId, 0)
  last.done()
  expect(cell.children).toHaveLength(0)
  expect(handle.value).toBeNull()
})

test('list viewport changes preserve a released anchor and replace cells when the axis changes', async () => {
  type Insets = { top: number; bottom: number; left: number; right: number }
  class List extends NativeView {
    anchors: unknown[][] = []
    padding?: Insets
    rows: { id: string; version: number; width?: number; height?: number }[] = []
    horizontal = false
    estimate?: number
    refresh?: { run: () => void; busy: boolean; offset: number; tint?: number }
    disconnected = false
    setEstimatedItemSize(value?: number) { this.estimate = value }
    setHorizontal(value: boolean) { this.horizontal = value }
    setRefreshControl(run: () => void, busy: boolean, offset: number, tint?: number) { this.refresh = { run, busy, offset, tint } }
    clearRefreshControl() { this.refresh = undefined }
    setAnchorItemId(id?: string, alignment?: number) { this.anchors.push([id, alignment]) }
    setContentPadding(value: Insets) { this.padding = value }
    applySnapshot(rows: List['rows'], _: boolean, _bind: unknown, done: () => void) { this.rows = rows; done() }
    clearDataSource() { this.disconnected = true }
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => List } }))
  const { ListView } = await import('../src/list')
  const { createListDataSource } = await import('../src/list-data')
  const source = createListDataSource([{ type: 'photo', key: 'a', width: 90 }])
  const anchor = ref({ type: 'photo', key: 'b', alignment: 0.5 })
  const horizontal = ref(false), enabled = ref(true), height = ref<number>(), padding = reactive({ top: 5, left: 12 })
  let pulls = 0
  const refreshing = ref(false)
  const onRefresh = () => { pulls++; refreshing.value = true }
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(ListView, {
    dataSource: source, horizontal: horizontal.value, itemHeight: height.value, estimatedItemSize: 45,
    contentPadding: enabled.value ? padding : undefined, anchorItem: enabled.value ? anchor.value : undefined,
    showsVerticalScrollIndicator: enabled.value ? false : undefined, showsHorizontalScrollIndicator: enabled.value ? false : undefined,
    refreshControl: enabled.value ? { refreshing: refreshing.value, onRefresh, tintColor: 'red', progressViewOffset: 4 } : undefined,
  })), controller as any)
  await nextTick()
  const list = controller.view.children[0] as List
  expect(list.anchors).toEqual([[JSON.stringify(['photo', 'b']), 0.5]])
  expect(list.rows[0]).toMatchObject({ width: 90, height: undefined })
  const initialVersion = list.rows[0].version
  height.value = 72
  await nextTick()
  expect(list.rows[0]).toMatchObject({ height: 72 })
  expect(list.rows[0].version).toBeGreaterThan(initialVersion)
  expect(list.padding).toEqual({ top: 5, left: 12, bottom: 0, right: 0 })
  expect(list.estimate).toBe(45)
  expect(list.refresh).toMatchObject({ busy: false, offset: 4, tint: 0xff0000ff })
  const oldPull = list.refresh!.run
  oldPull()
  await nextTick()
  expect(list.refresh?.busy).toBe(true)
  oldPull()
  expect(pulls).toBe(1)
  anchor.value = { ...anchor.value }
  source.insertItem(1, { type: 'photo', key: 'b', width: 120 })
  padding.left = 20
  await nextTick()
  expect(list.rows[1].id).toBe(list.anchors[0][0])
  expect(list.anchors).toHaveLength(1)
  expect(list.padding?.left).toBe(20)
  enabled.value = false
  await nextTick()
  expect(list.anchors.at(-1)).toEqual([undefined, 0])
  expect(list.refresh).toBeUndefined()
  expect(list.padding).toEqual({ top: 0, left: 0, right: 0, bottom: 0 })
  expect(list).toMatchObject({ showsVerticalScrollIndicator: true, showsHorizontalScrollIndicator: true })
  enabled.value = true
  await nextTick()
  const late = list.refresh!.run
  horizontal.value = true
  await nextTick()
  const replacement = controller.view.children[0] as List
  expect(list.disconnected).toBe(true)
  expect(list.refresh).toBeUndefined()
  expect(replacement.horizontal).toBe(true)
  expect(replacement.refresh).toBeUndefined()
  expect(replacement.rows).toEqual(list.rows.map(row => ({ ...row, version: expect.any(Number) })))
  late()
  expect(pulls).toBe(1)
  app.unmount()
})

test('borrowed recognizers survive replacement and scoped recognizers release their callbacks', async () => {
  class Gesture {
    disposed = false
    onTap?: () => void
    onPan?: () => void
    dispose() { this.disposed = true; this.onTap = this.onPan = undefined }
  }
  const classes: string[] = []
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass(name: string) { classes.push(name); return Gesture } } }))
  const { createGesture, useGesture } = await import('../src/gestures')
  const calls: unknown[][] = []
  Object.assign(NativeView.prototype, { setGestureRecognizers(next: unknown[]) { calls.push(next) } })
  const tap = createGesture('tap', { numberOfTapsRequired: 2, onTap() {} })
  const enabled = ref(true), renderCounter = ref(1)
  let owned!: ReturnType<typeof useGesture<'pan'>>
  const controller = makeController()
  const app = mount(defineComponent(() => {
    owned = useGesture('pan', { gestureRecognizerShouldBegin: (g, view) => g.velocity(view).x > 0, onPan() {} })
    return () => h(View, { gestureRecognizers: enabled.value ? [tap, owned] : [owned],
      isUserInteractionEnabled: enabled.value, layout: { width: renderCounter.value } })
  }), controller as any)
  expect(classes).toEqual(['renderer.TapGestureRecognizer', 'renderer.PanGestureRecognizer'])
  expect(tap.numberOfTapsRequired).toBe(2)
  expect(calls.at(-1)).toEqual([tap, owned])
  renderCounter.value++
  await nextTick()
  expect(calls).toHaveLength(1)
  enabled.value = false
  await nextTick()
  expect(calls.at(-1)).toEqual([owned])
  expect(controller.view.children[0]).toMatchObject({ isUserInteractionEnabled: false })
  expect(tap.onTap).toBeFunction()
  enabled.value = true
  await nextTick()
  expect(calls.at(-1)).toEqual([tap, owned])
  app.unmount()
  expect(calls.at(-1)).toEqual([])
  expect(owned.onPan).toBeUndefined()
  expect(tap.onTap).toBeFunction()
  tap.dispose()
  expect(tap.onTap).toBeUndefined()
})

test('native animations cancel delayed work on replacement, template ref removal and scope disposal', async () => {
  const { effectScope, shallowRef } = await import('@vue/runtime-core')
  const { AnimationCurve, useViewAnimation } = await import('../src/animation')
  const events: unknown[] = []
  function capture(...args: unknown[]) {
    events.push(args)
    return { startAnimation(delay?: number) { events.push(['start', delay]) }, pauseAnimation() { events.push('pause') },
      stopAnimation(withoutFinishing: boolean) { events.push(['stop', withoutFinishing]) } }
  }
  const view = { animate: capture, animateSpring: capture }
  const target = shallowRef<any>({ native: view })
  const scope = effectScope()
  const motion = scope.run(() => useViewAnimation(target))!
  const changes = (v: unknown) => expect(v).toBe(view)
  motion.timing(0.2, AnimationCurve.EaseIn, changes, 0.5)
  const callback = (events[0] as any[])[2]
  callback()
  expect(events[1]).toEqual(['start', 0.5])
  expect(() => motion.spring(1, -1, changes)).toThrow()
  expect(() => motion.timing(1, AnimationCurve.Linear, changes, Infinity)).toThrow()
  motion.spring(0.6, 0.8, changes)
  motion.pause()
  motion.resume()
  target.value = null
  expect(events.slice(2)).toEqual([['stop', true], [0.6, 0.8, expect.any(Function)], ['start', undefined], 'pause', ['start', undefined], ['stop', true]])
  const count = events.length
  motion.timing(1, AnimationCurve.Linear, changes)
  expect(events).toHaveLength(count)
  target.value = { native: view }
  motion.timing(1, AnimationCurve.Linear, changes, 3)
  scope.stop()
  expect(events.at(-1)).toEqual(['stop', true])
  motion.resume()
  expect(events.at(-1)).toEqual(['stop', true])
})


test('an empty or replaced mask keeps content behind the same first native child', async () => {
  Object.assign(nitroLayout, { NLSetPositionType() {}, NLSetInset() {} })
  const { MaskedView } = await import('../src/mask')
  const mode = ref('first')
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(MaskedView, null, {
    mask: () => mode.value ? h(Text, { key: mode.value, text: mode.value }) : [],
    content: () => h(Text, { text: 'content' }),
  })), controller as any)
  const host = controller.view.children[0]
  const [mask, content] = host.children
  const first = mask.children[0]
  mode.value = 'second'
  await nextTick()
  expect(mask.children).toHaveLength(1)
  expect(mask.children[0]).not.toBe(first)
  mode.value = ''
  await nextTick()
  expect(host.children).toEqual([mask, content])
  expect(mask.children).toEqual([])
  app.unmount()
})

test('tabs keep native items and component instances while listening only for the lifetime of their host', async () => {
  const { createRouteNavigation } = await import('../src/routes')
  const { NavigationContainer } = await import('../src/route-container')
  let selected!: (index: number) => void
  let removals = 0
  class Tabs extends NativeView {
    selectedIndex = 0
    tabBarActiveTintColor?: number
    tabBarBackgroundColor?: number
    commits: (number | undefined)[][] = []
    afterUpdate() { this.commits.push([this.tabBarActiveTintColor, this.tabBarBackgroundColor]) }
    attachTo() {}
    removeFromParent() {}
    addOnTabSelectedListener(listener: typeof selected) {
      selected = listener
      return { remove() { removals++ } }
    }
  }
  class Screen extends NativeView {
    viewController = makeController()
    tabBarBadge?: string
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: (name: string) => name.endsWith('Tabs') ? Tabs : Screen } }))
  Object.assign(nitroLayout, { NLSetPositionType() {}, NLSetInset() {}, NLSetFlexBasis() {}, NLSetFlexShrink() {}, NLSetHeight() {} })
  const badge = ref<number>(), tint = ref('red'), mounts: string[] = [], resolutions: string[] = [], presses: string[] = []
  const page = (name: string) => defineComponent(() => { mounts.push(name); return () => h(Text, { text: name }) })
  let layoutContext!: Parameters<NonNullable<import('../src/routes').RouteTree<any>['layout']>>[0]
  const nav = createRouteNavigation<{ Notes: undefined; Archive: undefined; Settings: undefined }>({
    layout(context) { layoutContext = context; return context.children },
    type: 'tabs', initialRoute: 'Notes', groups: { eager: { lazy: false } }, defaults: () => ({ tabBarActiveTintColor: tint.value }),
    screenListeners: { tabPress: route => presses.push(route.name) }, screens: {
      Notes: { component: page('Notes') }, Archive: { getComponent: () => { resolutions.push('Archive'); return page('Archive') }, options: ({ route }) => ({ tabBarBadge: route.name === 'Archive' ? badge.value : undefined, tabBarBackgroundColor: 'white' }) },
      Settings: { group: 'eager', component: page('Settings') },
    },
  })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(NavigationContainer, { navigation: nav })), controller as any)
  const host = controller.view.children[0] as Tabs
  expect(host.children).toHaveLength(3)
  expect(mounts).toEqual(['Notes', 'Settings'])
  expect(host.commits).toContainEqual([0xff0000ff, undefined])
  tint.value = 'blue'
  await nextTick()
  expect(host.commits.at(-1)).toEqual([0x0000ffff, undefined])
  badge.value = 3
  await nextTick()
  expect((host.children[1] as Screen).tabBarBadge).toBe('3')
  const archive = nav.state.routes[1]
  const descriptor = layoutContext.descriptors[archive.key]
  expect(descriptor.options.tabBarBadge).toBe(3)
  expect(descriptor.route.key).toBe(archive.key)
  expect(descriptor.navigation).toBe(nav)
  expect(typeof descriptor.render).toBe('function')
  const order: string[] = []
  const stopEvents = nav.subscribe(event => { if (event.type === 'tabPress' || event.type === 'focus') order.push(event.type) })
  selected(1)
  await nextTick()
  expect(order).toEqual(['tabPress', 'focus'])
  expect(host.commits.at(-1)).toEqual([0x0000ffff, 0xffffffff])
  nav.navigate('Notes')
  await nextTick()
  expect(host.commits.at(-1)).toEqual([0x0000ffff, undefined])
  expect(presses).toEqual(['Archive'])
  selected(1)
  await nextTick()
  selected(1)
  await nextTick()
  expect(presses).toEqual(['Archive', 'Archive', 'Archive'])
  stopEvents()
  expect(mounts).toEqual(['Notes', 'Settings', 'Archive'])
  expect(resolutions).toEqual(['Archive'])
  badge.value = undefined
  await nextTick()
  expect((host.children[1] as Screen).tabBarBadge).toBeUndefined()
  app.unmount()
  expect(removals).toBe(1)
  selected(0)
  expect(nav.state.index).toBe(1)
})

test('a split mirrors native layout and inspector dismissals and ignores callbacks after unmount', async () => {
  const { createRouteNavigation } = await import('../src/routes')
  const { NavigationContainer } = await import('../src/route-container')
  const { useSplitView } = await import('../src/split-view')
  let collapsed!: (value: boolean) => void
  let displayMode!: (mode: string) => void
  let inspectorHidden!: () => void
  let removals = 0
  const subscription = () => ({ remove() { removals++ } })
  class Split extends NativeView {
    isCollapsed = true
    displayMode = 'sidebarBesideDetail'
    inspectorVisible = false
    showSidebar() {}
    hideSidebar() {}
    attachTo() {}
    removeFromParent() {}
    addOnCollapsedChangedListener(fn: typeof collapsed) { collapsed = fn; return subscription() }
    addOnDisplayModeChangedListener(fn: typeof displayMode) { displayMode = fn; return subscription() }
    addOnInspectorHiddenListener(fn: typeof inspectorHidden) { inspectorHidden = fn; return subscription() }
    addOnPopListener() { return subscription() }
  }
  class Screen extends NativeView { viewController = makeController() }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: (name: string) => name.endsWith('Split') ? Split : Screen } }))
  Object.assign(nitroLayout, { NLSetPositionType() {}, NLSetInset() {}, NLSetFlexBasis() {}, NLSetFlexShrink() {}, NLSetHeight() {} })
  let context!: ReturnType<typeof useSplitView>
  const page = defineComponent(() => {
    context = useSplitView()
    return () => h(Text, { text: 'Folder' })
  })
  const modes: string[] = []
  const nav = createRouteNavigation<{ Folder: undefined; Entry: undefined }>({
    type: 'split', initialRoute: 'Folder', split: { onDisplayModeChange: mode => modes.push(mode) }, screens: { Folder: { component: page }, Entry: { component: page, inspector: page } },
  })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(NavigationContainer, { navigation: nav })), controller as any)
  const host = controller.view.children[0] as Split
  context.showInspector()
  expect(context.isInspectorVisible).toBe(false)
  nav.showDetail('Entry')
  await nextTick()
  context.showInspector()
  await nextTick()
  expect(host.inspectorVisible).toBe(true)
  collapsed(false)
  displayMode('detailOnly')
  expect(context.isCollapsed).toBe(false)
  expect(context.displayMode).toBe('detailOnly')
  expect(modes).toEqual(['detailOnly'])
  inspectorHidden()
  await nextTick()
  expect(context.isInspectorVisible).toBe(false)
  app.unmount()
  expect(removals).toBe(4)
  collapsed(true)
  context.showInspector()
  expect(context.isCollapsed).toBe(false)
  expect(context.isInspectorVisible).toBe(false)
})

test('named sheets apply group defaults and clear reactive native overrides without resetting detents', async () => {
  const { createRouteNavigation } = await import('../src/routes')
  const { NavigationContainer } = await import('../src/route-container')
  class Stack extends NativeView {
    attachTo() {}
    removeFromParent() {}
    addOnPopListener() { return { remove() {} } }
  }
  class Screen extends NativeView {
    viewController = makeController()
    title?: string
    presentation?: string
    headerTintColor?: number
    sheetAllowedDetents?: number[]
    sheetInitialDetentIndex?: number
    sheetCornerRadius?: number
    sheetGrabberVisible?: boolean
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: (name: string) => name.endsWith('Stack') ? Stack : Screen } }))
  Object.assign(nitroLayout, { NLSetPositionType() {}, NLSetInset() {}, NLSetFlexBasis() {}, NLSetFlexShrink() {}, NLSetHeight() {} })
  const page = defineComponent(() => () => h(Text, { text: 'Notes' }))
  const radius = ref<number | undefined>(16)
  const nav = createRouteNavigation<{ Home: undefined; Tools: undefined }>({
    type: 'stack', initialRoute: 'Home', defaults: { headerTintColor: '#ff5500' },
    groups: { sheets: { presentation: 'modal', sheetAllowedDetents: [0.4, 1], sheetGrabberVisible: true } },
    screens: { Home: { component: page }, Tools: { component: page, group: 'sheets', title: 'Edit note',
      sheetInitialDetentIndex: 'last', get sheetCornerRadius() { return radius.value } } },
  })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(NavigationContainer, { navigation: nav })), controller as any)
  nav.push('Tools')
  await nextTick()
  const sheet = controller.view.children[0].children[1] as Screen
  expect(sheet).toMatchObject({ title: 'Edit note', presentation: 'modal', headerTintColor: 0xff5500ff,
    sheetAllowedDetents: [0.4, 1], sheetInitialDetentIndex: -1, sheetCornerRadius: 16, sheetGrabberVisible: true })
  const detents = sheet.sheetAllowedDetents
  radius.value = undefined
  await nextTick()
  expect(sheet.sheetCornerRadius).toBeUndefined()
  expect(sheet.sheetAllowedDetents).toBe(detents)
  app.unmount()
})

test('stack focus owns Back callbacks and shared IDs follow route params and reused markers', async () => {
  const { createRouteNavigation } = await import('../src/routes')
  const { NavigationContainer } = await import('../src/route-container')
  const { SharedElement } = await import('../src/shared-element')
  const { defaultBackTransition, zoomBackTransition } = await import('../src/android-back')
  class Stack extends NativeView {
    attachTo() {}
    removeFromParent() {}
    addOnPopListener() { return { remove() {} } }
  }
  class Screen extends NativeView {
    viewController = makeController()
    sharedElementId?: string
    onAndroidBackPress?: () => void
    androidBackTransition?: typeof defaultBackTransition
  }
  class Marker extends NativeView { sharedElementId?: string }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: (name: string) =>
    name.endsWith('SharedElement') ? Marker : name.endsWith('Stack') ? Stack : Screen } }))
  Object.assign(nitroLayout, { NLSetPositionType() {}, NLSetInset() {}, NLSetFlexBasis() {}, NLSetFlexShrink() {}, NLSetHeight() {} })
  const rootHandler = () => {}, detailHandler = () => {}
  const first = defineComponent(() => () => h(Text, { text: 'Gallery' }))
  const detail = defineComponent({
    props: { id: Number },
    setup: props => () => h(SharedElement, { id: 'photo-' + props.id }, () => h(Text, { text: 'Photo' })),
  })
  const nav = createRouteNavigation<{ Gallery: undefined; Photo: { id: number } }>({ type: 'stack', initialRoute: 'Gallery',
    screens: { Gallery: { component: first, onAndroidBackPress: rootHandler }, Photo: { component: detail,
      sharedElementId: p => 'photo-' + p.id, androidBackTransition: zoomBackTransition, onAndroidBackPress: detailHandler } } })
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(NavigationContainer, { navigation: nav })), controller as any)
  const stack = controller.view.children[0]
  const root = stack.children[0] as Screen
  expect(root.onAndroidBackPress).toBe(rootHandler)
  expect(root.androidBackTransition).toBe(defaultBackTransition)
  nav.push('Photo', { id: 2 })
  await nextTick()
  const screen = stack.children[1] as Screen
  const marker = screen.children[0] as Marker
  expect(root.onAndroidBackPress).toBeUndefined()
  expect(screen.onAndroidBackPress).toBe(detailHandler)
  expect(screen.androidBackTransition).toBe(zoomBackTransition)
  expect([marker.sharedElementId, screen.sharedElementId]).toEqual(['photo-2', 'photo-2'])
  nav.setParams('Photo', { id: 4 })
  await nextTick()
  expect(screen.children[0]).toBe(marker)
  expect([marker.sharedElementId, screen.sharedElementId]).toEqual(['photo-4', 'photo-4'])
  nav.replace('Photo', { id: 7 })
  await nextTick()
  expect(stack.children[1]).toBe(screen)
  expect(screen.children[0]).not.toBe(marker)
  expect(screen.sharedElementId).toBe('photo-7')
  nav.back()
  await nextTick()
  expect(root.onAndroidBackPress).toBe(rootHandler)
  expect(screen.onAndroidBackPress).toBeUndefined()
  expect(screen.androidBackTransition).toBeUndefined()
  app.unmount()
  expect(root.onAndroidBackPress).toBeUndefined()
})

test('native view definitions isolate instances, reset removed props and preserve keyed children', async () => {
  const { defineNativeView } = await import('../src/native-view')
  class Counter extends NativeView {
    writes: number[] = []
  }
  const made: Counter[] = []
  const CounterView = defineNativeView({
    name: 'CounterView',
    create() { const native = new Counter(); made.push(native); return native as any },
    props: { value: { type: Number, default: 5 } },
    setters: { value: (view: Counter, value: number) => { view.writes.push(value) } },
  })
  const value = ref<number>(), reversed = ref(false), caption = ref('one')
  const controller = makeController()
  const app = mount(defineComponent(() => () => (reversed.value ? ['b', 'a'] : ['a', 'b']).map(key =>
    h(CounterView, { key, value: key === 'a' ? value.value : 2 }, () => h(Text, { text: caption.value })),
  )), controller as any)
  const [a, b] = made
  expect(a.writes).toEqual([5])
  expect(b.writes).toEqual([2])
  value.value = 7
  reversed.value = true
  caption.value = 'two'
  await nextTick()
  expect(controller.view.children).toEqual([b, a])
  expect((a.children[0] as Label).text).toBe('two')
  expect(b.writes).toEqual([2])
  value.value = undefined
  await nextTick()
  expect(a.writes).toEqual([5, 7, 5])
  app.unmount()
  expect(controller.view.children).toEqual([])
})

test('explicit scroll content holds one native viewport child and forwards shared prop extensions', async () => {
  const { ScrollView, ScrollViewContent } = await import('../src/components')
  const { shallowRef } = await import('@vue/runtime-core')
  const { viewPropsSetters } = await import('../src/view-props')
  const changes: unknown[] = []
  const setters = viewPropsSetters as Record<string, Function>
  setters.testTag = (view: unknown, value: unknown, old: unknown) => changes.push([view, value, old])
  const handle = shallowRef<import('../src/handles').ScrollViewHandle | null>(null)
  const contentRef = shallowRef<import('../src/handles').NativeHandle | null>(null)
  const tag = ref<string | undefined>('first')
  const controller = makeController()
  try {
    const app = mount(defineComponent(() => () => h(ScrollView, { ref: handle }, () =>
      h(ScrollViewContent, { ref: contentRef, testTag: tag.value }, () => h(Text, { text: 'Hello' })))), controller as any)
    const [viewport] = controller.view.children
    const [content] = viewport.children
    expect(viewport.children).toHaveLength(1)
    expect(content.children[0]).toMatchObject({ text: 'Hello' })
    expect(contentRef.value!.native).toBe(handle.value!.content)
    expect(contentRef.value!.native as unknown).toBe(content)
    tag.value = undefined
    await nextTick()
    expect(changes).toEqual([[content, 'first', undefined], [content, undefined, 'first']])
    app.unmount()
    expect(contentRef.value).toBeNull()
  } finally { delete setters.testTag }
})

test('Core Text keeps its renderer for the life of the label and batches a multi-prop update', async () => {
  const phase = ref(0), controller = makeController()
  const app = mount(defineComponent(() => () => h(Text, {
    key: phase.value < 2 ? 'compact' : 'wrapping',
    ...(phase.value < 2 ? { iosRenderer: 'core-text' as const, numberOfLines: 1 as const } : {}),
    text: phase.value ? 'Updated' : 'Inbox', fontSize: phase.value ? 18 : 16, color: phase.value ? 'red' : 'blue',
  })), controller as any)
  const label = controller.view.children[0] as Label
  expect(label.iosRenderer).toBe('core-text')
  const before = label.updates
  phase.value++
  await nextTick()
  expect(controller.view.children[0]).toBe(label)
  expect(label.text).toBe('Updated')
  expect(label.updates - before).toBe(1)
  phase.value++
  await nextTick()
  expect((controller.view.children[0] as Label).iosRenderer).toBe('label')
  expect(controller.view.children[0]).not.toBe(label)
  app.unmount()
})

test('both native viewports replace and remove their scroll listeners, including late events', async () => {
  const { ScrollView } = await import('../src/components')
  const { ListView } = await import('../src/list')
  class List extends NativeView {
    setEstimatedItemSize() {}
    setHorizontal() {}
    clearDataSource() {}
    applySnapshot(_rows: unknown, _animate: boolean, _bind: unknown, done: () => void) { done() }
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => List } }))
  Object.assign(nitroLayout, { NLSetOverflow() {} })
  const event = { contentOffset: { x: -2, y: 47 } }
  for (const list of [false, true]) {
    const controller = makeController(), calls: string[] = []
    const handler = ref<NativeView['scroll']>(e => calls.push('first ' + e.contentOffset.y))
    const app = mount(defineComponent(() => () => list
      ? h(ListView, { items: [], itemKey: String, onScroll: handler.value })
      : h(ScrollView, { onScroll: handler.value })), controller as any)
    await nextTick()
    const viewport = controller.view.children[0], old = viewport.scroll!
    old(event)
    handler.value = e => calls.push('second ' + e.contentOffset.x)
    await nextTick()
    old(event)
    viewport.scroll!(event)
    handler.value = undefined
    await nextTick()
    expect(viewport.scroll).toBeUndefined()
    handler.value = () => calls.push('late')
    await nextTick()
    const late = viewport.scroll!
    app.unmount()
    late(event)
    expect(viewport.scroll).toBeUndefined()
    expect(calls).toEqual(['first 47', 'second -2'])
  }
})

test('the original SDK source skips equivalent native snapshots and rebinds the newest payload', async () => {
  // The public SDK barrel initializes Hermes. Load the same data-only implementation for Bun.
  const { ListDataSource } = await import(new URL('src/components/List/ListDataSource.ts', import.meta.resolve('nitro-ui-renderer/package.json')).href)
  const { ListView } = await import('../src/list')
  type Bind = (cell: number, container: NativeView, id: string, index: number) => void
  class List extends NativeView {
    commits: { rows: { id: string }[]; bind: Bind; done: () => void }[] = []
    setEstimatedItemSize() {}
    setHorizontal() {}
    clearDataSource() {}
    applySnapshot(rows: { id: string }[], _animated: boolean, bind: Bind, done: () => void) { this.commits.push({ rows, bind, done }) }
  }
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => List } }))
  const source = new ListDataSource({ isContentEqualByType: { note: (a: any, b: any) => a.data.revision === b.data.revision } })
  const set = (revision: number, title: string) => source.replaceData([{ type: 'note', key: 'row', data: { revision, title } }])
  set(1, 'Old')
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(ListView, { dataSource: source }, {
    note: ({ item }: any) => h(Text, { text: item.data.title }),
  })), controller as any)
  await nextTick()
  const list = controller.view.children[0] as List
  const cell = Object.assign(new NativeView(), { equals(other: unknown) { return this === other } })
  const initial = list.commits[0]
  const id = initial.rows[0].id
  set(1, 'Latest')
  await nextTick()
  initial.bind(1, cell, id, 0)
  expect((cell.children[0] as Label).text).toBe('Latest')
  initial.done()
  expect(list.commits).toHaveLength(1)
  set(2, 'Changed')
  await nextTick()
  expect(list.commits).toHaveLength(2)
  list.commits[1].done()
  source.removeItem(0)
  await nextTick()
  expect(list.commits[2].rows).toEqual([])
  app.unmount()
  set(3, 'Detached')
  await nextTick()
  expect(list.commits).toHaveLength(3)
})

test('equal symbol literals keep one native image and an unbundled symbol reaches the host error reporter', async () => {
  const { Image } = await import('../src/image')
  const weight = ref<'bold' | undefined>(), name = ref('star.fill'), renders = ref(0), material = ref(false)
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Image, {
    key: Math.min(renders.value, 0),
    image: (material.value ? { materialSymbol: 'star' } : { sfSymbol: name.value, weight: weight.value }) as any,
  })), controller as any)
  const view = controller.view.children[0] as Photo
  const star = view.image, commits = view.commits.length
  expect(star).toEqual({ symbol: 'star.fill:' })
  renders.value++
  await nextTick()
  expect(view.commits).toHaveLength(commits)
  weight.value = 'bold'
  await nextTick()
  expect(view.image).toEqual({ symbol: 'star.fill:bold' })
  weight.value = undefined
  await nextTick()
  expect(view.image).toBe(star)
  const reported: unknown[] = [], reportError = globalThis.reportError, log = console.error
  globalThis.reportError = error => { reported.push(error) }
  console.error = () => {}
  try {
    material.value = true
    await nextTick()
  } finally {
    globalThis.reportError = reportError
    console.error = log
  }
  expect(reported.map(String)).toEqual(['Error: Unbundled star'])
  app.unmount()
})

test('text accepts touches while it has gestures unless the interaction prop decides', async () => {
  Object.assign(NativeView.prototype, { setGestureRecognizers() {} })
  const gesture = {} as any
  const gestures = ref<any[] | undefined>(), interactive = ref<boolean>()
  const controller = makeController()
  const app = mount(defineComponent(() => () => h(Text, {
    text: 'Open', gestureRecognizers: gestures.value, isUserInteractionEnabled: interactive.value,
  })), controller as any)
  const label = controller.view.children[0] as Label & { isUserInteractionEnabled?: boolean }
  expect(label.isUserInteractionEnabled).toBe(false)
  gestures.value = [gesture]
  await nextTick()
  expect(label.isUserInteractionEnabled).toBe(true)
  interactive.value = false
  await nextTick()
  expect(label.isUserInteractionEnabled).toBe(false)
  gestures.value = []
  interactive.value = undefined
  await nextTick()
  expect(label.isUserInteractionEnabled).toBe(false)
  interactive.value = true
  await nextTick()
  expect(label.isUserInteractionEnabled).toBe(true)
  app.unmount()
})

test('a registered app observes its scene and unmounts when the native window closes', async () => {
  const lifecycle = await import('../src/lifecycle')
  const { Application, ViewController, Window } = await import('nitro-ui-renderer/hybrids')
  const states = new Set<(state: string) => void>(), links = new Set<(url: string) => void>()
  const scene = {
    initialURLs: ['app://launch'], activationState: 'foreground-inactive',
    addOnActivationStateChangedListener(listener: (state: string) => void) { states.add(listener); return { remove: () => states.delete(listener) } },
    addOnOpenURLListener(listener: (url: string) => void) { links.add(listener); return { remove: () => links.delete(listener) } },
  }
  const opened: string[] = []
  const Status = defineComponent(() => {
    const application = lifecycle.useApplicationState(), activation = lifecycle.useSceneActivationState()
    opened.push(...lifecycle.useWindowScene().initialURLs)
    lifecycle.useOpenURL(url => opened.push(url))
    return () => h(Text, { text: application.value + ' ' + activation.value })
  })
  const controller = new (ViewController as any)()
  const window = new (Window as any)(scene, controller)
  const app = mount(Status, controller, scene as any)
  window.addOnClosedListener(() => app.unmount())
  const label = controller.view.children[0] as Label
  expect(label.text).toBe('active foreground-inactive')
  const [link] = links
  for (const notify of applicationListeners) notify('background')
  for (const notify of states) notify('background')
  link('app://note/1')
  link('app://note/1')
  await nextTick()
  expect(label.text).toBe('background background')
  expect(opened).toEqual(['app://launch', 'app://note/1', 'app://note/1'])
  window.closed()
  expect(controller.view.children).toEqual([])
  expect([applicationListeners.size, states.size, links.size]).toEqual([0, 0, 0])
  link('app://late')
  expect(opened).toHaveLength(3)
  expect(Application.state).toBe('active')
})

test('view size appears after the first layout, follows native resizes and keeps its value while detached', async () => {
  const { useViewSize } = await import('../src/lifecycle')
  const { shallowRef } = await import('@vue/runtime-core')
  const observers = new Map<NativeView, (size: { width: number; height: number }) => void>()
  mock.module('nitro-core', () => ({ NitroModules: { getHybridClass: () => ({
    subscribe(view: NativeView, listener: (size: { width: number; height: number }) => void) {
      observers.set(view, listener)
      return { remove: () => observers.delete(view) }
    },
  }) } }))
  const shown = ref(true), box = shallowRef<import('../src/handles').ViewHandle | null>(null)
  let size!: ReturnType<typeof useViewSize>
  const controller = makeController()
  const app = mount(defineComponent(() => {
    size = useViewSize(box)
    return () => shown.value ? h(View, { ref: box }) : null
  }), controller as any)
  expect(size.value).toBeUndefined()
  await nextTick()
  expect(size.value).toEqual({ width: 320, height: 640 })
  const [[view, resize]] = observers
  expect(view).toBe(controller.view.children[0])
  const measured = size.value
  resize({ width: 320, height: 640 })
  expect(size.value).toBe(measured)
  resize({ width: 640, height: 320 })
  expect(size.value).toEqual({ width: 640, height: 320 })
  shown.value = false
  await nextTick()
  expect(observers.size).toBe(0)
  resize({ width: 1, height: 1 })
  expect(size.value).toEqual({ width: 640, height: 320 })
  shown.value = true
  await nextTick()
  await nextTick()
  expect(observers.size).toBe(1)
  app.unmount()
  expect(observers.size).toBe(0)
})
